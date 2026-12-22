import { motion, AnimatePresence } from 'framer-motion'
import { useState, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '../store'
import { playPop, playChampion, playSpinStart } from '../utils/sounds'
import { fireConfetti, fireChampionConfetti } from '../utils/confetti'
import { exportWithOffscreenContainer, formatExportTimestamp } from '../utils/exportImage'

// ─── Layout Constants ──────────────────────────────────────────────────────
const CARD_H = 58    // height of each matchup card (px)
const CARD_GAP = 8   // gap between cards in same round (px)
const CARD_W = 176   // width of matchup card (px)
const CONN_W = 34    // width of SVG connector between rounds (px)

// ─── Utilities ─────────────────────────────────────────────────────────────
function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function nextPow2(n) {
  let p = 1
  while (p < n) p *= 2
  return p
}

/**
 * Standard tournament bracket seed order (the same recursive scheme
 * Challonge / NCAA-style brackets use): for a bracket of `size`,
 * returns the seed number that belongs in each slot, in slot order.
 * e.g. size=8 → [1,8,4,5,2,7,3,6] → Round 1 pairs are (1v8),(4v5),(2v7),(3v6).
 *
 * The key property: the weakest seeds (which become BYEs when there
 * are fewer real players than bracketSize) end up spread one-per-match
 * instead of clumped together — so real players get single BYEs and
 * you basically never end up with a dead "BYE vs BYE" match, unlike
 * naive sequential padding.
 */
function seedOrder(size) {
  let seeds = [1]
  while (seeds.length < size) {
    const n = seeds.length * 2
    const next = []
    seeds.forEach(s => {
      next.push(s)
      next.push(n + 1 - s)
    })
    seeds = next
  }
  return seeds
}

/**
 * Returns the top Y position (px) of matchup card [r, i] within the bracket.
 * All rounds share the same total bracket height.
 */
function getMatchupY(r, i, numRounds) {
  const r0Count = Math.pow(2, numRounds - 1)
  const totalH = r0Count * (CARD_H + CARD_GAP) - CARD_GAP
  const matchCount = Math.pow(2, numRounds - 1 - r)
  const slotH = totalH / matchCount
  return i * slotH + (slotH - CARD_H) / 2
}

// ─── Bracket Builder ────────────────────────────────────────────────────────
function buildBracket(names, tournamentName) {
  const shuffled = shuffle(names)
  const bracketSize = nextPow2(shuffled.length)
  const numRounds = Math.log2(bracketSize)

  // Place shuffled players into slots using standard bracket seeding
  // (see seedOrder above) instead of "real players packed at the front,
  // BYEs padded at the back". Sequential padding clumps all the BYEs
  // into dead double-BYE ("ghost") matches at the bottom of the bracket.
  // Seeded placement spreads BYEs one-per-match whenever mathematically
  // possible (which is always true unless the player count is itself a
  // power of 2, in which case there are no BYEs at all).
  const order = seedOrder(bracketSize)
  const slots = order.map(seed =>
    seed <= shuffled.length ? shuffled[seed - 1] : null
  )

  // Build Round 0
  const r0 = []
  for (let i = 0; i < bracketSize; i += 2) {
    const a = slots[i]
    const b = slots[i + 1]
    // A "ghost" slot is one that will NEVER have real players (both padding).
    // A "bye" slot has exactly one real player who auto-advances.
    // These must be tracked as an explicit flag — not re-derived later from
    // a/b being null, because an undecided real match also looks like
    // "a === null && b === null" until its feeders are actually played.
    const isGhost = a === null && b === null
    const isBye = !isGhost && (a === null || b === null)
    const winner = isBye ? (a ?? b) : null
    r0.push({ a, b, winner, isBye, isGhost, scoreA: null, scoreB: null })
  }

  // Pre-build all future rounds, propagating ghost status structurally
  // (this is knowable purely from bracket shape, before anything is played).
  const rounds = [r0]
  for (let r = 1; r < numRounds; r++) {
    const prev = rounds[r - 1]
    const count = Math.max(1, prev.length / 2)
    const round = []
    for (let ni = 0; ni < count; ni++) {
      const f1 = prev[ni * 2]
      const f2 = prev[ni * 2 + 1]
      const isGhost = (f1 ? f1.isGhost : true) && (f2 ? f2.isGhost : true)
      round.push({ a: null, b: null, winner: null, isBye: false, isGhost, scoreA: null, scoreB: null })
    }
    rounds.push(round)
  }

  let tournament = {
    name: tournamentName || 'Tournament',
    bracketSize,
    numRounds,
    rounds,
    currentRound: 0,
    champion: null,
  }

  // Cascade-propagate BYEs through ALL rounds (not just R0)
  // so players who get multiple BYEs flow through to the correct spot
  for (let r = 0; r < numRounds - 1; r++) {
    tournament = propagateWinners(tournament, r)
  }

  return tournament
}

/**
 * After matchups in round `roundIndex` are resolved, propagate winners into
 * the next round's slots (a or b depending on index parity).
 *
 * KEY FIX: A feeder matchup only counts as "done" when it has an actual
 * winner, OR when it is a structural ghost (guaranteed-empty slot, flagged
 * at build time). We deliberately do NOT infer "done" from a/b being null,
 * because an undecided real match also has a === null / b === null in the
 * NEXT round's shell until someone picks a winner — treating that as
 * "ghost" caused later rounds (e.g. the Final) to auto-resolve as a BYE
 * before earlier real matches had even been played.
 */
function propagateWinners(tournament, roundIndex) {
  if (roundIndex >= tournament.rounds.length - 1) return tournament

  const cur = tournament.rounds[roundIndex]
  const next = tournament.rounds[roundIndex + 1].map(m => ({ ...m }))

  // Fill winner slots into the next round
  cur.forEach((matchup, i) => {
    if (matchup.winner === null) return  // skip unresolved real matchups
    const ni = Math.floor(i / 2)
    const slot = i % 2 === 0 ? 'a' : 'b'
    if (ni < next.length) next[ni] = { ...next[ni], [slot]: matchup.winner }
  })

  const isFeederDone = (m) => !m || m.winner !== null || m.isGhost

  // Auto-resolve BYE ONLY when BOTH feeder matchups for this slot are fully done.
  const resolved = next.map((m, ni) => {
    const f1 = cur[ni * 2]
    const f2 = cur[ni * 2 + 1]
    if (!isFeederDone(f1) || !isFeederDone(f2)) return m  // wait for both feeders
    if (m.a !== null && m.b === null) return { ...m, winner: m.a, isBye: true }
    if (m.a === null && m.b !== null) return { ...m, winner: m.b, isBye: true }
    return m
  })

  const newRounds = tournament.rounds.map((r, ri) =>
    ri === roundIndex + 1 ? resolved : r
  )
  return { ...tournament, rounds: newRounds }
}

// ─── SVG Connectors ─────────────────────────────────────────────────────────
function ConnectorSVG({ fromYs, toYs, totalH, color = 'rgba(27, 79, 255, 0.45)' }) {
  const MIDX = CONN_W / 2

  return (
    <svg width={CONN_W} height={totalH} className="flex-shrink-0" style={{ overflow: 'visible' }}>
      {toYs.map((toY, i) => {
        const topY = fromYs[i * 2] + CARD_H / 2
        const botY = fromYs[i * 2 + 1] !== undefined
          ? fromYs[i * 2 + 1] + CARD_H / 2
          : topY
        const midY = toY + CARD_H / 2

        return (
          <g key={i}>
            <line x1={0} y1={topY} x2={MIDX} y2={topY} stroke={color} strokeWidth={1.75} />
            {fromYs[i * 2 + 1] !== undefined && (
              <>
                <line x1={0} y1={botY} x2={MIDX} y2={botY} stroke={color} strokeWidth={1.75} />
                <line x1={MIDX} y1={topY} x2={MIDX} y2={botY} stroke={color} strokeWidth={1.75} />
              </>
            )}
            <line x1={MIDX} y1={midY} x2={CONN_W} y2={midY} stroke={color} strokeWidth={1.75} />
          </g>
        )
      })}
    </svg>
  )
}

// ─── Matchup Card ────────────────────────────────────────────────────────────
function MatchupCard({ matchup, r, i, numRounds, isActive, canInteract, onPick, onUndo, onScoreChange }) {
  const y = getMatchupY(r, i, numRounds)
  const hasWinner = matchup.winner !== null
  const isGhost = matchup.isGhost

  if (isGhost) {
    return (
      <div
        className="absolute rounded-xl border border-indigo-200/60 bg-white/40 flex items-center justify-center opacity-50"
        style={{ top: y, width: CARD_W, height: CARD_H }}
      >
        <span className="font-mono text-[10px] text-slate-400 uppercase tracking-widest">bye</span>
      </div>
    )
  }

  if (matchup.isBye) {
    return (
      <div
        className="absolute rounded-xl border border-amber-300 bg-amber-50/90 flex items-center gap-2 px-2.5 shadow-sm"
        style={{ top: y, width: CARD_W, height: CARD_H }}
      >
        <span className="text-amber-500 text-xs flex-shrink-0">⚡</span>
        <div className="min-w-0">
          <p className="font-mono text-[9px] text-amber-700 font-bold uppercase leading-tight">auto bye</p>
          <p className="font-bold text-xs text-slate-900 truncate">{matchup.winner}</p>
        </div>
      </div>
    )
  }

  if (matchup.a === null || matchup.b === null) {
    return (
      <div
        className="absolute rounded-xl border border-indigo-200/80 bg-white/60 flex flex-col divide-y divide-indigo-100"
        style={{ top: y, width: CARD_W, height: CARD_H }}
      >
        {[matchup.a, matchup.b].map((p, j) => (
          <div key={j} className="flex-1 flex items-center px-2.5 gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-200 flex-shrink-0" />
            <span className={`font-sans text-[11px] truncate ${p ? 'text-slate-800 font-semibold' : 'text-slate-400'}`}>
              {p ?? 'TBD'}
            </span>
          </div>
        ))}
      </div>
    )
  }

  const isTie = matchup.scoreA !== null && matchup.scoreB !== null && matchup.scoreA === matchup.scoreB

  return (
    <div
      className={`absolute rounded-xl border-2 flex flex-col divide-y overflow-hidden transition-all ${hasWinner
        ? 'border-slate-900 divide-slate-900/15 bg-white shadow-[3px_3px_0px_#FFE600]'
        : isActive
          ? 'border-slate-900 divide-slate-900/15 bg-white shadow-[3px_3px_0px_#1B4FFF]'
          : 'border-slate-900/50 divide-slate-900/10 bg-white/80'
        }`}
      style={{ top: y, width: CARD_W, height: CARD_H }}
    >
      {canInteract && hasWinner && (
        <button
          onClick={() => onUndo(r, i)}
          title="Batalkan pilihan pemenang"
          className="absolute right-1 top-1/2 -translate-y-1/2 z-10 w-5 h-5 rounded-full flex items-center justify-center bg-white border border-indigo-200 text-slate-500 hover:text-indigo-700 hover:border-indigo-400 text-[10px] font-mono shadow-sm transition-colors"
        >
          ↺
        </button>
      )}
      {[matchup.a, matchup.b].map((player, j) => {
        const scoreKey = j === 0 ? 'scoreA' : 'scoreB'
        const scoreVal = matchup[scoreKey]
        const showScoreInput = canInteract && !hasWinner
        const showResolvedScore = hasWinner && scoreVal !== null

        return (
          <div
            key={j}
            className={`flex-1 flex items-center gap-1 pl-2.5 pr-1.5 min-w-0 transition-all group ${matchup.winner === player ? 'bg-amber-50/90' : ''
              }`}
          >
            <button
              onClick={() => canInteract && player && !hasWinner && onPick(r, i, player)}
              disabled={!canInteract || hasWinner}
              className={`flex items-center gap-1.5 flex-1 min-w-0 text-left ${canInteract && !hasWinner ? 'hover:bg-indigo-50 cursor-pointer rounded' : ''
                }`}
            >
              {matchup.winner === player
                ? <span className="text-amber-500 text-xs leading-none flex-shrink-0">★</span>
                : isActive && !hasWinner
                  ? <span className="w-2.5 h-2.5 rounded-full border border-indigo-300 flex-shrink-0 group-hover:border-indigo-600 transition-colors" />
                  : <span className="w-2.5 flex-shrink-0" />
              }
              <span className={`font-bold text-xs truncate transition-all ${hasWinner && matchup.winner !== player
                ? 'text-slate-400 line-through decoration-slate-300'
                : 'text-slate-900'
                }`}>
                {player}
              </span>
            </button>

            {showScoreInput && (
              <input
                type="number"
                inputMode="numeric"
                value={scoreVal ?? ''}
                onClick={e => e.stopPropagation()}
                onChange={e => onScoreChange(r, i, scoreKey, e.target.value)}
                className={`w-9 flex-shrink-0 bg-indigo-50/70 border rounded-md text-slate-900 text-[11px] font-mono text-center py-0.5 outline-none transition-colors ${isTie ? 'border-rose-400' : 'border-indigo-200 focus:border-indigo-500'
                  }`}
                placeholder="0"
              />
            )}

            {showResolvedScore && (
              <span className={`font-mono text-[11px] font-bold px-1.5 flex-shrink-0 ${canInteract ? 'mr-5' : ''} ${matchup.winner === player ? 'text-amber-600' : 'text-slate-400'}`}>
                {scoreVal}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ─── Round Label ─────────────────────────────────────────────────────────────
function roundLabel(r, totalRounds) {
  if (r === totalRounds - 1) return 'FINAL'
  if (totalRounds > 2 && r === totalRounds - 2) return 'SEMI'
  if (totalRounds > 3 && r === totalRounds - 3) return 'QF'
  return `R${r + 1}`
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function truncateLabel(str, max = 22) {
  const s = String(str ?? '')
  return s.length > max ? `${s.slice(0, max - 1)}…` : s
}

const ONIGIRI_EXPORT_SVG = `<svg width="28" height="28" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:block;">
  <path d="M32 6C26 6 20 14 14 26C8 38 6 47 10 53C14 58 24 58 32 58C40 58 50 58 54 53C58 47 56 38 50 26C44 14 38 6 32 6Z" fill="#FFFFFF" stroke="#0F172A" stroke-width="4" stroke-linejoin="round"/>
  <path d="M19 42C19 40.3 20.3 39 22 39H42C43.7 39 45 40.3 45 42V56.5C41 57.5 36.5 58 32 58C27.5 58 23 57.5 19 56.5V42Z" fill="#0F172A"/>
  <rect x="17" y="24" width="13" height="8" rx="2.5" fill="#1B4FFF" stroke="#0F172A" stroke-width="2.5"/>
  <rect x="34" y="24" width="13" height="8" rx="2.5" fill="#1B4FFF" stroke="#0F172A" stroke-width="2.5"/>
  <line x1="30" y1="27" x2="34" y2="27" stroke="#0F172A" stroke-width="2.5"/>
  <path d="M28.5 34.5C29.7 36.5 34.3 36.5 35.5 34.5" stroke="#0F172A" stroke-width="2.5" stroke-linecap="round"/>
</svg>`

// ─── Offscreen High-Contrast Export Builders (Blue x Yellow + Onigiri) ───────
function buildBracketExportNode(tournament) {
  const EXPORT_CARD_W = 224
  const EXPORT_CARD_H = 76
  const EXPORT_CARD_GAP = 16
  const EXPORT_CONN_W = 44
  const HEADER_OFFSET = 38 // 28px label + 10px gap
  const CHAMP_CONN_W = 28
  const CHAMP_BOX_W = 186

  const numRounds = tournament.numRounds
  const r0Count = Math.pow(2, numRounds - 1)
  const exportTotalH = Math.max(EXPORT_CARD_H, r0Count * (EXPORT_CARD_H + EXPORT_CARD_GAP) - EXPORT_CARD_GAP)

  const getExportY = (r, i) => {
    const matchCount = Math.pow(2, numRounds - 1 - r)
    const slotH = exportTotalH / matchCount
    return i * slotH + (slotH - EXPORT_CARD_H) / 2
  }

  const exportYPositions = tournament.rounds.map((round, r) =>
    round.map((_, i) => getExportY(r, i))
  )

  const bracketContentW =
    numRounds * EXPORT_CARD_W +
    Math.max(0, numRounds - 1) * EXPORT_CONN_W +
    CHAMP_CONN_W +
    CHAMP_BOX_W
  const rootWidth = Math.max(760, bracketContentW + 72)

  const outer = document.createElement('div')
  outer.style.width = `${rootWidth + 56}px`
  outer.style.background = 'linear-gradient(135deg, #EAF0FF 0%, #DBEAFE 52%, #FEF9C3 100%)'
  outer.style.padding = '28px'
  outer.style.boxSizing = 'border-box'
  outer.style.fontFamily = "'Space Grotesk', sans-serif"

  const root = document.createElement('div')
  root.style.background = 'rgba(255, 255, 255, 0.94)'
  root.style.color = '#0F172A'
  root.style.padding = '30px 36px 36px'
  root.style.width = `${rootWidth}px`
  root.style.boxSizing = 'border-box'
  root.style.borderRadius = '24px'
  root.style.border = '3px solid #0F172A'
  root.style.boxShadow = '8px 8px 0px #1B4FFF'
  root.style.position = 'relative'
  root.style.overflow = 'hidden'

  const stripe = document.createElement('div')
  stripe.style.position = 'absolute'
  stripe.style.top = '0'
  stripe.style.left = '0'
  stripe.style.right = '0'
  stripe.style.height = '6px'
  stripe.style.background = 'linear-gradient(90deg, #1B4FFF 0%, #00C2FF 50%, #FFE600 100%)'
  root.appendChild(stripe)

  // Header
  const header = document.createElement('div')
  header.style.display = 'flex'
  header.style.justifyContent = 'space-between'
  header.style.alignItems = 'center'
  header.style.gap = '24px'
  header.style.paddingTop = '6px'
  header.style.paddingBottom = '18px'
  header.style.marginBottom = '24px'
  header.style.borderBottom = '2px solid rgba(15, 23, 42, 0.12)'
  header.innerHTML = `
    <div style="display:flex;align-items:center;gap:14px;">
      <div style="width:48px;height:48px;border-radius:14px;background:#FFE600;border:2px solid #0F172A;box-shadow:3px 3px 0px #1B4FFF;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
        ${ONIGIRI_EXPORT_SVG}
      </div>
      <div>
        <div style="font-family:'Space Mono',monospace;font-size:11px;color:#1B4FFF;letter-spacing:0.1em;text-transform:uppercase;font-weight:700;margin-bottom:4px;line-height:1.3;">
          RANDOMIZEN · BRACKET TURNAMEN
        </div>
        <div style="font-family:'Syne',sans-serif;font-size:24px;font-weight:800;color:#0F172A;line-height:1.25;">
          ${escapeHtml(tournament.name)}
        </div>
      </div>
    </div>
    <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;font-family:'Space Mono',monospace;flex-shrink:0;">
      <div style="display:inline-block;height:28px;line-height:24px;box-sizing:border-box;background:#1B4FFF;color:#FFFFFF;border:2px solid #0F172A;border-radius:999px;padding:0 14px;font-size:11px;font-weight:700;text-align:center;">
        Bracket ${tournament.bracketSize} · ${tournament.numRounds} Ronde
      </div>
      <div style="font-size:11px;color:#475569;line-height:1.2;">
        ${formatExportTimestamp()}
      </div>
    </div>
  `
  root.appendChild(header)

  // Bracket row
  const row = document.createElement('div')
  row.style.display = 'flex'
  row.style.alignItems = 'flex-start'

  tournament.rounds.forEach((round, r) => {
    const colWrap = document.createElement('div')
    colWrap.style.display = 'flex'
    colWrap.style.flexDirection = 'column'
    colWrap.style.flexShrink = '0'

    // Round header with exact 38px total height
    const rHeader = document.createElement('div')
    rHeader.style.width = `${EXPORT_CARD_W}px`
    rHeader.style.height = '28px'
    rHeader.style.lineHeight = '28px'
    rHeader.style.marginBottom = '10px'
    rHeader.style.textAlign = 'center'
    rHeader.style.fontFamily = "'Space Mono', monospace"
    rHeader.style.fontSize = '12px'
    rHeader.style.fontWeight = '700'
    rHeader.style.letterSpacing = '0.14em'
    rHeader.style.color = r === tournament.currentRound ? '#1B4FFF' : r < tournament.currentRound ? '#B45309' : '#64748B'
    rHeader.textContent = roundLabel(r, tournament.numRounds)
    colWrap.appendChild(rHeader)

    const col = document.createElement('div')
    col.style.width = `${EXPORT_CARD_W}px`
    col.style.height = `${exportTotalH}px`
    col.style.position = 'relative'

    round.forEach((m, i) => {
      const y = exportYPositions[r][i]
      const card = document.createElement('div')
      card.style.position = 'absolute'
      card.style.top = `${y}px`
      card.style.left = '0'
      card.style.width = `${EXPORT_CARD_W}px`
      card.style.height = `${EXPORT_CARD_H}px`
      card.style.boxSizing = 'border-box'
      card.style.borderRadius = '14px'
      card.style.overflow = 'hidden'

      if (m.isGhost) {
        card.style.border = '1.5px solid rgba(15, 23, 42, 0.2)'
        card.style.background = '#F8FAFC'
        card.style.display = 'flex'
        card.style.alignItems = 'center'
        card.style.justifyContent = 'center'
        card.innerHTML = `<span style="font-family:'Space Mono',monospace;font-size:11px;color:#94A3B8;text-transform:uppercase;line-height:1.3;">BYE</span>`
      } else if (m.isBye) {
        card.style.border = '2px solid #0F172A'
        card.style.background = '#FEF9C3'
        card.style.boxShadow = '3px 3px 0px #FFE600'
        card.style.display = 'flex'
        card.style.alignItems = 'center'
        card.style.gap = '10px'
        card.style.padding = '0 12px'
        card.innerHTML = `
          <span style="color:#D97706;font-size:15px;line-height:1;">⚡</span>
          <div style="flex:1;">
            <div style="font-family:'Space Mono',monospace;font-size:9px;font-weight:700;color:#92400E;text-transform:uppercase;line-height:1.3;margin-bottom:2px;">AUTO BYE</div>
            <div style="font-weight:700;font-size:13px;color:#0F172A;line-height:1.3;">${escapeHtml(truncateLabel(m.winner, 20))}</div>
          </div>
        `
      } else {
        const hasWinner = m.winner !== null
        card.style.border = '2px solid #0F172A'
        card.style.background = '#FFFFFF'
        card.style.boxShadow = hasWinner ? '3px 3px 0px #FFE600' : '3px 3px 0px #1B4FFF'

        ;[m.a, m.b].forEach((p, idx) => {
          const isWin = hasWinner && m.winner === p
          const isLose = hasWinner && m.winner !== p
          const score = idx === 0 ? m.scoreA : m.scoreB
          const rowHeight = Math.floor((EXPORT_CARD_H - 4) / 2)

          const line = document.createElement('div')
          line.style.height = `${rowHeight}px`
          line.style.display = 'flex'
          line.style.alignItems = 'center'
          line.style.justifyContent = 'space-between'
          line.style.padding = '0 12px'
          line.style.boxSizing = 'border-box'
          if (idx === 0) line.style.borderBottom = '1.5px solid rgba(15, 23, 42, 0.14)'
          if (isWin) line.style.background = 'rgba(255, 230, 0, 0.35)'

          const labelText = p ? truncateLabel(p, 20) : 'TBD'
          const textColor = p ? (isLose ? '#94A3B8' : '#0F172A') : '#94A3B8'

          line.innerHTML = `
            <span style="font-size:13px;font-weight:700;line-height:1.35;color:${textColor};text-decoration:${isLose ? 'line-through' : 'none'};">
              ${isWin ? '<span style="color:#D97706;margin-right:5px;">★</span>' : ''}${escapeHtml(labelText)}
            </span>
            ${score !== null && score !== undefined
              ? `<span style="font-family:'Space Mono',monospace;font-size:12px;font-weight:700;line-height:1.35;color:${isWin ? '#1B4FFF' : '#64748B'};margin-left:8px;">${score}</span>`
              : ''}
          `
          card.appendChild(line)
        })
      }

      col.appendChild(card)
    })

    colWrap.appendChild(col)
    row.appendChild(colWrap)

    // Connector SVG — aligned exactly at HEADER_OFFSET (38px)
    if (r < tournament.rounds.length - 1) {
      const svgWrap = document.createElement('div')
      svgWrap.style.marginTop = `${HEADER_OFFSET}px`
      svgWrap.style.flexShrink = '0'
      const MIDX = EXPORT_CONN_W / 2
      const lines = exportYPositions[r + 1]
        .map((toY, i) => {
          const topY = exportYPositions[r][i * 2] + EXPORT_CARD_H / 2
          const botY = exportYPositions[r][i * 2 + 1] !== undefined
            ? exportYPositions[r][i * 2 + 1] + EXPORT_CARD_H / 2
            : topY
          const midY = toY + EXPORT_CARD_H / 2
          return `
            <line x1="0" y1="${topY}" x2="${MIDX}" y2="${topY}" stroke="#1B4FFF" stroke-width="2" />
            ${exportYPositions[r][i * 2 + 1] !== undefined ? `
              <line x1="0" y1="${botY}" x2="${MIDX}" y2="${botY}" stroke="#1B4FFF" stroke-width="2" />
              <line x1="${MIDX}" y1="${topY}" x2="${MIDX}" y2="${botY}" stroke="#1B4FFF" stroke-width="2" />
            ` : ''}
            <line x1="${MIDX}" y1="${midY}" x2="${EXPORT_CONN_W}" y2="${midY}" stroke="#1B4FFF" stroke-width="2" />
          `
        })
        .join('')
      svgWrap.innerHTML = `<svg width="${EXPORT_CONN_W}" height="${exportTotalH}" style="display:block;">${lines}</svg>`
      row.appendChild(svgWrap)
    }
  })

  // Champion Box — aligned exactly at HEADER_OFFSET (38px)
  const champWrap = document.createElement('div')
  champWrap.style.display = 'flex'
  champWrap.style.alignItems = 'center'
  champWrap.style.marginTop = `${HEADER_OFFSET}px`
  champWrap.style.height = `${exportTotalH}px`
  champWrap.style.flexShrink = '0'
  champWrap.innerHTML = `
    <svg width="${CHAMP_CONN_W}" height="${exportTotalH}" style="display:block;flex-shrink:0;">
      <line x1="0" y1="${exportTotalH / 2}" x2="${CHAMP_CONN_W}" y2="${exportTotalH / 2}" stroke="#1B4FFF" stroke-width="2" />
    </svg>
    <div style="border:2.5px solid #0F172A;border-radius:16px;background:${tournament.champion ? '#FFE600' : '#F8FAFC'};box-shadow:4px 4px 0px #1B4FFF;padding:14px 16px;width:${CHAMP_BOX_W}px;box-sizing:border-box;">
      <div style="font-family:'Space Mono',monospace;font-size:10px;font-weight:700;color:#0F172A;text-transform:uppercase;margin-bottom:6px;line-height:1.3;">🏆 JUARA</div>
      <div style="font-family:'Syne',sans-serif;font-weight:800;font-size:16px;color:${tournament.champion ? '#0F172A' : '#94A3B8'};line-height:1.3;word-break:break-word;">
        ${escapeHtml(tournament.champion ?? '???')}
      </div>
    </div>
  `
  row.appendChild(champWrap)

  root.appendChild(row)
  outer.appendChild(root)
  return outer
}

function buildChampionExportNode(tournament) {
  const outer = document.createElement('div')
  outer.style.width = '800px'
  outer.style.background = 'linear-gradient(135deg, #EAF0FF 0%, #DBEAFE 52%, #FEF9C3 100%)'
  outer.style.padding = '28px'
  outer.style.boxSizing = 'border-box'
  outer.style.fontFamily = "'Space Grotesk', sans-serif"

  const root = document.createElement('div')
  root.style.background = 'rgba(255, 255, 255, 0.95)'
  root.style.color = '#0F172A'
  root.style.padding = '36px'
  root.style.borderRadius = '24px'
  root.style.border = '3px solid #0F172A'
  root.style.boxShadow = '8px 8px 0px #1B4FFF'
  root.style.boxSizing = 'border-box'
  root.style.position = 'relative'
  root.style.overflow = 'hidden'

  const summaryRows = tournament.rounds
    .map((round, ri) => {
      const realMatches = round.filter((m) => m.winner && !m.isBye)
      if (realMatches.length === 0) return ''
      const pills = realMatches
        .map((m) => {
          const score = m.scoreA !== null && m.scoreB !== null ? ` (${m.scoreA}-${m.scoreB})` : ''
          const isAWin = m.winner === m.a
          return `
            <div style="background:#FFFFFF;border:1.5px solid #0F172A;border-radius:10px;padding:6px 10px;font-size:12px;line-height:1.35;">
              <span style="color:${isAWin ? '#1B4FFF' : '#64748B'};font-weight:${isAWin ? '800' : '500'};">${isAWin ? '★ ' : ''}${escapeHtml(m.a)}</span>
              <span style="color:#94A3B8;margin:0 4px;font-size:10px;">vs</span>
              <span style="color:${!isAWin ? '#1B4FFF' : '#64748B'};font-weight:${!isAWin ? '800' : '500'};">${!isAWin ? '★ ' : ''}${escapeHtml(m.b)}</span>
              ${score ? `<span style="font-family:'Space Mono',monospace;font-size:11px;color:#0F172A;font-weight:700;margin-left:4px;">${score}</span>` : ''}
            </div>
          `
        })
        .join('')
      return `
        <div style="padding:10px 0;border-bottom:1.5px dashed rgba(15,23,42,0.12);">
          <div style="font-family:'Space Mono',monospace;font-size:11px;font-weight:700;color:#1B4FFF;margin-bottom:6px;">${roundLabel(ri, tournament.numRounds)} (${realMatches.length} Match)</div>
          <div style="display:grid;grid-template-columns:repeat(2, 1fr);gap:8px;">
            ${pills}
          </div>
        </div>
      `
    })
    .join('')

  root.innerHTML = `
    <div style="position:absolute;top:0;left:0;right:0;height:6px;background:linear-gradient(90deg,#1B4FFF 0%,#00C2FF 50%,#FFE600 100%);"></div>
    <div style="text-align:center;padding-bottom:24px;border-bottom:2px solid rgba(15,23,42,0.12);margin-bottom:20px;">
      <div style="font-size:52px;margin-bottom:8px;">🏆 🍙</div>
      <div style="font-family:'Space Mono',monospace;font-size:12px;color:#1B4FFF;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;margin-bottom:10px;">
        ${escapeHtml(tournament.name)} · ${formatExportTimestamp()}
      </div>
      <div style="display:inline-block;background:#FFE600;border:2.5px solid #0F172A;border-radius:18px;box-shadow:5px 5px 0px #1B4FFF;padding:12px 28px;font-family:'Syne',sans-serif;font-size:38px;font-weight:800;color:#0F172A;line-height:1.2;word-break:break-word;">
        ${escapeHtml(tournament.champion)}
      </div>
      <div style="font-family:'Space Mono',monospace;font-size:13px;color:#475569;font-weight:600;margin-top:12px;">
        🎉 Selamat kepada Sang Juara!
      </div>
    </div>
    <div style="background:#EFF6FF;border:2px solid #0F172A;border-radius:16px;box-shadow:4px 4px 0px #FFE600;padding:16px 20px;">
      <div style="font-family:'Space Mono',monospace;font-size:11px;color:#1B4FFF;text-transform:uppercase;letter-spacing:0.12em;font-weight:700;margin-bottom:8px;">
        Ringkasan Pertandingan
      </div>
      ${summaryRows || '<div style="color:#64748B;font-size:13px;">Tidak ada data pertandingan.</div>'}
    </div>
  `
  outer.appendChild(root)
  return outer
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function TournamentMode({ names }) {
  const { tournament, setTournament, showToast } = useStore()
  const [isAnimating, setIsAnimating] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [draftName, setDraftName] = useState('Turnamen 2026')
  const jsonInputRef = useRef(null)

  // ── Derived state ──
  const curRound = tournament?.currentRound ?? 0
  const numRounds = tournament?.numRounds ?? 0
  const r0Count = numRounds > 0 ? Math.pow(2, numRounds - 1) : 1
  const totalH = Math.max(52, r0Count * (CARD_H + CARD_GAP) - CARD_GAP)
  const isFinalRound = tournament ? curRound === tournament.rounds.length - 1 : false

  // A matchup is "complete" if it has a winner OR is a structural ghost slot.
  const isMatchupComplete = (m) => m.winner !== null || m.isGhost
  const allComplete = tournament
    ? tournament.rounds[curRound].every(isMatchupComplete)
    : false
  const pendingCount = tournament
    ? tournament.rounds[curRound].filter(m => !isMatchupComplete(m)).length
    : 0

  const roundYPositions = tournament
    ? tournament.rounds.map((round, r) =>
      round.map((_, i) => getMatchupY(r, i, tournament.numRounds))
    )
    : []

  // ── Handlers ──
  const startTournament = () => {
    if (names.length < 2) return
    playSpinStart()
    setTournament(buildBracket(names, draftName))
  }

  const resetTournament = () => setTournament(null)

  const pickWinner = useCallback((r, i, winner) => {
    if (!tournament || isAnimating) return
    playPop()
    fireConfetti()
    const newRounds = tournament.rounds.map((round, ri) =>
      ri !== r ? round : round.map((m, mi) => mi !== i ? m : { ...m, winner })
    )
    let updated = propagateWinners({ ...tournament, rounds: newRounds }, r)
    setTournament(updated)
  }, [tournament, isAnimating, setTournament])

  const undoWinner = useCallback((r, i) => {
    if (!tournament || isAnimating) return
    const newRounds = tournament.rounds.map((round, ri) => {
      if (ri === r) {
        return round.map((m, mi) => mi !== i ? m : { ...m, winner: null, scoreA: null, scoreB: null })
      }
      if (ri === r + 1) {
        const ni = Math.floor(i / 2)
        const slot = i % 2 === 0 ? 'a' : 'b'
        return round.map((m, mi) => mi !== ni ? m : { ...m, [slot]: null, winner: null, isBye: false })
      }
      return round
    })
    setTournament({ ...tournament, rounds: newRounds })
  }, [tournament, isAnimating, setTournament])

  // Update a matchup's score. Once both scores are in and they differ, the
  // higher score automatically becomes the winner and propagates forward —
  // same downstream logic as clicking a name (pickWinner), just triggered
  // by score entry instead of a click.
  const updateScore = useCallback((r, i, key, rawValue) => {
    if (!tournament || isAnimating) return
    const value = rawValue === '' ? null : Math.max(0, parseInt(rawValue, 10) || 0)

    const newRounds = tournament.rounds.map((round, ri) =>
      ri !== r ? round : round.map((m, mi) => mi !== i ? m : { ...m, [key]: value })
    )
    const m = newRounds[r][i]

    if (m.scoreA !== null && m.scoreB !== null && m.scoreA !== m.scoreB && m.winner === null) {
      const winner = m.scoreA > m.scoreB ? m.a : m.b
      playPop()
      fireConfetti()
      const wonRounds = newRounds.map((round, ri) =>
        ri !== r ? round : round.map((mm, mi) => mi !== i ? mm : { ...mm, winner })
      )
      setTournament(propagateWinners({ ...tournament, rounds: wonRounds }, r))
    } else {
      setTournament({ ...tournament, rounds: newRounds })
    }
  }, [tournament, isAnimating, setTournament])

  const randomizeRound = async () => {
    if (!tournament || isAnimating) return
    setIsAnimating(true)
    playSpinStart()

    let t = { ...tournament, rounds: tournament.rounds.map(r => [...r.map(m => ({ ...m }))]) }

    for (let i = 0; i < t.rounds[curRound].length; i++) {
      const m = t.rounds[curRound][i]
      if (m.winner !== null || !m.a || !m.b) continue
      await new Promise(res => setTimeout(res, 280))
      const winner = Math.random() < 0.5 ? m.a : m.b
      playPop()
      const newRounds = t.rounds.map((round, ri) =>
        ri !== curRound ? round : round.map((mm, mi) => mi !== i ? mm : { ...mm, winner })
      )
      t = propagateWinners({ ...t, rounds: newRounds }, curRound)
      setTournament({ ...t })
    }

    setIsAnimating(false)
  }

  const advanceRound = () => {
    if (!tournament || !allComplete) return
    if (isFinalRound) {
      const champion = tournament.rounds[curRound][0].winner
      playChampion()
      fireChampionConfetti()
      setTournament({ ...tournament, champion })
    } else {
      fireConfetti()
      playSpinStart()
      setTournament({ ...tournament, currentRound: curRound + 1 })
    }
  }

  const exportBracketImage = async () => {
    if (!tournament || isExporting) return
    setIsExporting(true)
    const ok = await exportWithOffscreenContainer(
      () => buildBracketExportNode(tournament),
      `${tournament.name.replace(/\s+/g, '_')}_bracket.png`,
      { scale: 3, backgroundColor: '#EAF0FF' }
    )
    setIsExporting(false)
    showToast(
      ok ? '📸 Bracket PNG HD berhasil disimpan!' : 'Gagal export bracket PNG',
      ok ? 'success' : 'error'
    )
  }

  const exportChampionImage = async () => {
    if (!tournament || isExporting) return
    setIsExporting(true)
    const ok = await exportWithOffscreenContainer(
      () => buildChampionExportNode(tournament),
      `${tournament.name.replace(/\s+/g, '_')}_juara.png`,
      { scale: 3, backgroundColor: '#EAF0FF' }
    )
    setIsExporting(false)
    showToast(
      ok ? '🏆 Poster Juara PNG HD berhasil disimpan!' : 'Gagal export gambar juara',
      ok ? 'success' : 'error'
    )
  }

  const reshuffleBracket = () => {
    if (names.length < 2 || isAnimating) return
    playSpinStart()
    setTournament(buildBracket(names, tournament?.name || draftName))
    showToast('🔀 Seeding bracket diacak ulang!', 'info')
  }

  const exportTournamentJson = () => {
    if (!tournament) return
    const blob = new Blob([JSON.stringify(tournament, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${tournament.name.replace(/\s+/g, '_')}_progress.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    showToast('💾 File progress turnamen (.JSON) disimpan!', 'success')
  }

  const importTournamentJson = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '{}'))
        if (!parsed || !Array.isArray(parsed.rounds) || typeof parsed.numRounds !== 'number') {
          showToast('Format file JSON turnamen tidak valid', 'error')
          return
        }
        setTournament(parsed)
        showToast(`📂 Turnamen "${parsed.name || 'Loaded'}" berhasil dimuat!`, 'success')
      } catch {
        showToast('Gagal membaca file JSON', 'error')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  // ─────────────────────────────────────────────────────────────────────────
  // CHAMPION SCREEN
  // ─────────────────────────────────────────────────────────────────────────
  if (tournament?.champion) {
    // Trace the champion's path through each round
    const championPath = tournament.rounds
      .map((round, ri) => {
        const match = round.find((m) => m.winner === tournament.champion && !m.isBye)
        if (!match) return null
        const opponent = match.a === tournament.champion ? match.b : match.a
        const score = match.scoreA !== null && match.scoreB !== null ? `${match.scoreA}-${match.scoreB}` : null
        return { round: roundLabel(ri, tournament.numRounds), opponent, score }
      })
      .filter(Boolean)

    return (
      <div className="flex flex-col items-center gap-5 py-4">
        {/* Champion Hero Card */}
        <div className="w-full max-w-3xl bg-gradient-to-br from-blue-50 via-white to-yellow-50 border-2 border-slate-900 rounded-3xl p-6 sm:p-8 text-center shadow-[6px_6px_0px_#1B4FFF]">
          <motion.div
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 10 }}
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#FFE600] border-2 border-slate-900 shadow-[3px_3px_0px_#0F172A] text-4xl mb-3"
          >
            🏆
          </motion.div>

          <p className="font-mono text-xs text-[#1B4FFF] font-bold uppercase tracking-widest mb-2">
            🍙 {tournament.name}
          </p>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="inline-block bg-[#FFE600] border-2 border-slate-900 rounded-2xl px-6 py-3 shadow-[5px_5px_0px_#1B4FFF]"
          >
            <span className="font-display font-black text-3xl sm:text-5xl text-slate-900 break-words">
              {tournament.champion}
            </span>
          </motion.div>

          <p className="font-mono text-xs text-slate-600 font-semibold mt-3">
            🎉 Selamat kepada Sang Juara!
          </p>

          {/* Champion's Path */}
          {championPath.length > 0 && (
            <div className="mt-5 pt-4 border-t-2 border-slate-900/10 flex flex-wrap items-center justify-center gap-2">
              <span className="font-mono text-[11px] font-bold text-slate-500 uppercase mr-1">
                Perjalanan:
              </span>
              {championPath.map((step, idx) => (
                <div
                  key={idx}
                  className="inline-flex items-center gap-1.5 bg-white border-2 border-slate-900 rounded-full px-3 py-1 text-xs shadow-[2px_2px_0px_#1B4FFF]"
                >
                  <span className="font-mono font-bold text-[#1B4FFF]">{step.round}</span>
                  <span className="text-slate-400">vs</span>
                  <span className="font-semibold text-slate-800">{step.opponent}</span>
                  {step.score && (
                    <span className="font-mono font-bold text-[11px] text-amber-700">({step.score})</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Structured Round-by-Round Matchup Summary */}
        <div className="w-full max-w-3xl bg-white/90 border-2 border-slate-900 rounded-3xl p-4 sm:p-5 shadow-[5px_5px_0px_#FFE600]">
          <div className="flex items-center justify-between mb-3 pb-2 border-b-2 border-slate-900/10">
            <span className="font-mono text-xs font-extrabold text-slate-900 uppercase tracking-wider">
              📋 Ringkasan Pertandingan per Ronde
            </span>
            <span className="font-mono text-[11px] text-slate-500">
              {tournament.numRounds} Ronde
            </span>
          </div>

          <div className="space-y-4 max-h-[360px] overflow-y-auto pr-1">
            {[...tournament.rounds].reverse().map((round, revIdx) => {
              const ri = tournament.rounds.length - 1 - revIdx
              const realMatches = round.filter((m) => m.winner && !m.isBye)
              if (realMatches.length === 0) return null

              return (
                <div key={ri} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#1B4FFF] text-white border border-slate-900">
                      {roundLabel(ri, tournament.numRounds)}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {realMatches.length} pertandingan
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {realMatches.map((m, mi) => {
                      const isAWin = m.winner === m.a
                      const hasScore = m.scoreA !== null && m.scoreB !== null
                      return (
                        <div
                          key={mi}
                          className="bg-blue-50/70 border-2 border-slate-900/80 rounded-xl px-3 py-2 text-xs flex flex-col gap-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className={`truncate ${isAWin ? 'font-extrabold text-[#1B4FFF]' : 'text-slate-500 line-through'}`}>
                              {isAWin ? '★ ' : ''}{m.a}
                            </span>
                            {hasScore && (
                              <span className={`font-mono font-bold ${isAWin ? 'text-[#1B4FFF]' : 'text-slate-400'}`}>
                                {m.scoreA}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className={`truncate ${!isAWin ? 'font-extrabold text-[#1B4FFF]' : 'text-slate-500 line-through'}`}>
                              {!isAWin ? '★ ' : ''}{m.b}
                            </span>
                            {hasScore && (
                              <span className={`font-mono font-bold ${!isAWin ? 'text-[#1B4FFF]' : 'text-slate-400'}`}>
                                {m.scoreB}
                              </span>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="w-full max-w-3xl flex flex-col sm:flex-row flex-wrap gap-2.5 sm:gap-3">
          <motion.button
            onClick={exportChampionImage}
            disabled={isExporting}
            whileTap={{ scale: 0.97 }}
            className="flex-1 py-3.5 rounded-full font-mono font-bold text-xs sm:text-sm bg-[#1B4FFF] text-white border-2 border-slate-900 shadow-[4px_4px_0px_#FFE600] hover:bg-blue-700 transition-all disabled:opacity-50"
          >
            {isExporting ? '⏳ Exporting...' : '📸 Export PNG Juara'}
          </motion.button>
          <motion.button
            onClick={exportBracketImage}
            disabled={isExporting}
            whileTap={{ scale: 0.97 }}
            className="flex-1 py-3.5 rounded-full font-mono font-bold text-xs sm:text-sm bg-white text-slate-900 border-2 border-slate-900 shadow-[4px_4px_0px_#1B4FFF] hover:bg-blue-50 transition-all disabled:opacity-50"
          >
            {isExporting ? '⏳ Exporting...' : '🗺️ Export PNG Bracket'}
          </motion.button>
          <motion.button
            onClick={resetTournament}
            whileTap={{ scale: 0.97 }}
            className="flex-1 py-3.5 rounded-full font-mono font-bold text-xs sm:text-sm bg-[#FFE600] text-slate-900 border-2 border-slate-900 shadow-[4px_4px_0px_#0F172A] hover:bg-yellow-300 transition-all"
          >
            🔄 Tournament Baru
          </motion.button>
        </div>
      </div>
    )
  }

  // ─────────────────────────────────────────────────────────────────────────
  // START SCREEN
  // ─────────────────────────────────────────────────────────────────────────
  if (!tournament) {
    const bSize = nextPow2(Math.max(names.length, 2))
    const byeCount = bSize - names.length
    const nRounds = Math.log2(bSize)

    return (
      <div className="flex flex-col gap-4 py-4 max-w-2xl mx-auto w-full">
        {/* Tournament name input */}
        <div>
          <label className="font-sans font-semibold text-xs text-slate-600 uppercase tracking-wider block mb-1.5">
            Nama Tournament
          </label>
          <input
            type="text"
            value={draftName}
            onChange={e => setDraftName(e.target.value)}
            className="w-full rounded-2xl bg-white/85 border-2 border-white focus:border-indigo-500 px-4 py-3 text-slate-900 font-bold text-sm outline-none transition-all shadow-sm"
            placeholder="Nama tournament..."
            maxLength={40}
          />
        </div>

        {/* Info card */}
        {names.length >= 2 && (
          <div className="bg-white/75 border border-white rounded-2xl p-4 text-xs font-sans space-y-2 shadow-sm">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="text-slate-900 font-bold">{names.length} peserta</span>
              <span className="text-slate-300">·</span>
              <span className="text-indigo-600 font-bold">{nRounds} ronde</span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-600">Bracket {bSize}</span>
            </div>
            {byeCount > 0 && (
              <p className="text-amber-700 font-semibold">
                ⚡ {byeCount} peserta dapat BYE (lolos otomatis ke ronde berikutnya)
              </p>
            )}
            <p className="text-slate-500">• Isi skor tiap pemain untuk menentukan pemenang otomatis</p>
            <p className="text-slate-500">• Atau klik nama untuk pilih pemenang manual (bisa undo ↺)</p>
            <p className="text-slate-500">• Atau klik "Randomize" untuk acak semua di ronde aktif</p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5">
          <motion.button
            onClick={startTournament}
            disabled={names.length < 2}
            whileHover={names.length >= 2 ? { scale: 1.01 } : {}}
            whileTap={names.length >= 2 ? { scale: 0.985 } : {}}
            className={`flex-1 py-4 rounded-full font-display font-black text-base uppercase tracking-wider border-2 border-slate-900 transition-all ${names.length >= 2
              ? 'bg-[#1B4FFF] text-white shadow-[5px_5px_0px_#FFE600] cursor-pointer'
              : 'bg-slate-200/70 text-slate-400 cursor-not-allowed'
              }`}
          >
            {names.length < 2 ? 'Minimal 2 nama dulu di Panel Nama!' : `🍙 Mulai "${draftName}"!`}
          </motion.button>

          <input
            ref={jsonInputRef}
            type="file"
            accept=".json,application/json"
            onChange={importTournamentJson}
            className="hidden"
          />
          <motion.button
            onClick={() => jsonInputRef.current?.click()}
            whileTap={{ scale: 0.97 }}
            className="py-4 px-5 rounded-full font-mono font-bold text-xs uppercase bg-white border-2 border-slate-900 text-slate-900 hover:bg-[#FFE600] shadow-[4px_4px_0px_#1B4FFF] transition-all whitespace-nowrap"
          >
            📂 Muat .JSON
          </motion.button>
        </div>
      </div>
    )
  }

  // ─────────────────────────────────────────────────────────────────────────
  // BRACKET VIEW
  // ─────────────────────────────────────────────────────────────────────────
  const bracketContent = (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-[120] bg-[#EAF0FF] p-4 sm:p-6 md:p-8 flex flex-col gap-4 overflow-y-auto'
          : 'flex flex-col gap-4'
      }
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-display font-black text-base sm:text-lg text-slate-900 truncate">
            🏆 {tournament.name}
          </p>
          <p className="font-sans text-xs text-slate-500 mt-0.5">
            {allComplete
              ? isFinalRound
                ? 'Final selesai! Klik tombol di bawah untuk umumkan juara →'
                : `${roundLabel(curRound, numRounds)} selesai! Lanjut ke ronde berikutnya →`
              : `${roundLabel(curRound, numRounds)} · ${pendingCount} matchup tersisa`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
          <button
            onClick={() => setIsFullscreen((v) => !v)}
            className="rounded-full font-mono text-xs font-bold bg-blue-50 border-2 border-slate-900 text-[#1B4FFF] hover:bg-blue-100 px-3 py-1.5 shadow-[2px_2px_0px_#0F172A] transition-all"
          >
            {isFullscreen ? '✕ Tutup Layar Penuh' : '⤢ Fullscreen'}
          </button>
          {curRound === 0 && names.length >= 2 && (
            <button
              onClick={reshuffleBracket}
              disabled={isAnimating}
              title="Acak ulang susunan peserta di Ronde 1"
              className="rounded-full font-mono text-xs font-bold bg-white border-2 border-slate-900 text-slate-900 hover:bg-blue-50 px-3 py-1.5 shadow-[2px_2px_0px_#1B4FFF] transition-all disabled:opacity-50"
            >
              🔀 Acak Ulang
            </button>
          )}
          <button
            onClick={exportTournamentJson}
            title="Simpan progress turnamen ke file JSON"
            className="rounded-full font-mono text-xs font-bold bg-white border-2 border-slate-900 text-slate-900 hover:bg-blue-50 px-3 py-1.5 shadow-[2px_2px_0px_#1B4FFF] transition-all"
          >
            💾 .JSON
          </button>
          <button
            onClick={exportBracketImage}
            disabled={isExporting}
            className="rounded-full font-mono text-xs font-bold bg-[#FFE600] border-2 border-slate-900 text-slate-900 hover:bg-yellow-300 px-3.5 py-1.5 shadow-[2px_2px_0px_#0F172A] transition-all disabled:opacity-50"
          >
            {isExporting ? '⏳ Exporting...' : '📸 Export PNG'}
          </button>
          <button
            onClick={resetTournament}
            className="rounded-full font-mono text-xs font-bold bg-rose-100 border-2 border-slate-900 text-rose-700 hover:bg-rose-200 px-3 py-1.5 shadow-[2px_2px_0px_#0F172A] transition-all"
          >
            ✕ Reset
          </button>
        </div>
      </div>

      {/* ─── Bracket ─── */}
      <div className="overflow-x-auto pb-2" style={{ WebkitOverflowScrolling: 'touch' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            paddingTop: 26,
            paddingBottom: 8,
            minWidth: 'max-content',
          }}
        >
          {tournament.rounds.map((round, r) => (
            <div key={r} style={{ display: 'flex', alignItems: 'flex-start', flexShrink: 0 }}>
              {/* Round column */}
              <div style={{ width: CARD_W, height: totalH, position: 'relative', flexShrink: 0 }}>
                {/* Round label */}
                <div
                  className={`absolute text-center font-mono text-[10px] uppercase tracking-widest left-0 right-0 ${r === curRound ? 'text-indigo-700 font-bold' :
                    r < curRound ? 'text-amber-600 font-semibold' :
                      'text-slate-400'
                    }`}
                  style={{ top: -20 }}
                >
                  {roundLabel(r, numRounds)}
                  {r === curRound && (
                    <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse align-middle" />
                  )}
                </div>

                {/* Matchup cards */}
                {round.map((matchup, i) => (
                  <MatchupCard
                    key={`${r}-${i}`}
                    matchup={matchup}
                    r={r}
                    i={i}
                    numRounds={tournament.numRounds}
                    isActive={r === curRound}
                    canInteract={r === curRound && !isAnimating}
                    onPick={pickWinner}
                    onUndo={undoWinner}
                    onScoreChange={updateScore}
                  />
                ))}
              </div>

              {/* Connector SVG */}
              {r < tournament.rounds.length - 1 && (
                <ConnectorSVG
                  fromYs={roundYPositions[r]}
                  toYs={roundYPositions[r + 1]}
                  totalH={totalH}
                />
              )}
            </div>
          ))}

          {/* Champion box */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              height: totalH,
              marginLeft: 4,
              flexShrink: 0,
            }}
          >
            {/* Mini connector to champion */}
            <svg width={CONN_W / 2} height={totalH} style={{ flexShrink: 0 }}>
              <line
                x1={0} y1={totalH / 2}
                x2={CONN_W / 2} y2={totalH / 2}
                stroke="rgba(79, 70, 229, 0.35)" strokeWidth={1.75}
              />
            </svg>

            <motion.div
              animate={tournament.champion ? {
                scale: [1, 1.02, 1],
              } : {}}
              transition={{ duration: 1.8, repeat: Infinity }}
              className={`rounded-2xl border-2 p-3 flex-shrink-0 transition-all shadow-sm ${tournament.champion
                ? 'border-amber-400 bg-amber-50'
                : allComplete && isFinalRound
                  ? 'border-amber-400/70 bg-white/90 animate-pulse'
                  : 'border-indigo-200/70 bg-white/60 opacity-70'
                }`}
              style={{ width: CARD_W - 24 }}
            >
              <p className="font-mono text-[9px] text-amber-700 font-bold uppercase mb-0.5">🏆 Juara</p>
              <p className={`font-bold text-xs truncate ${tournament.champion ? 'text-slate-900' : 'text-slate-400'
                }`}>
                {tournament.champion ?? '???'}
              </p>
            </motion.div>
          </div>
        </div>
      </div>

      {/* ─── Action Buttons ─── */}
      <div className="flex gap-2">
        <AnimatePresence mode="wait">
          {!allComplete && (
            <motion.button
              key="randomize"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              onClick={randomizeRound}
              disabled={isAnimating}
              whileTap={{ scale: 0.96 }}
              className={`flex-1 py-3 rounded-full font-mono font-bold text-xs uppercase tracking-wider border-2 border-slate-900 transition-all ${isAnimating
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-[#1B4FFF] text-white shadow-[4px_4px_0px_#FFE600]'
                }`}
            >
              {isAnimating ? '⏳ Randomizing...' : `🍙 Randomize ${roundLabel(curRound, numRounds)}`}
            </motion.button>
          )}

          {allComplete && !tournament.champion && (
            <motion.button
              key="advance"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              onClick={advanceRound}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              className="flex-1 py-3 rounded-full font-display font-black text-xs bg-[#FFE600] text-slate-900 border-2 border-slate-900 shadow-[4px_4px_0px_#1B4FFF] uppercase tracking-wider transition-all"
            >
              {isFinalRound ? '🏆 UMUMKAN JUARA!' : `➡️ ${roundLabel(curRound + 1, numRounds)}`}
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  )

  return isFullscreen ? createPortal(bracketContent, document.body) : bracketContent
}
