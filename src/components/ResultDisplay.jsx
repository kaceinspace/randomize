import { motion, AnimatePresence } from 'framer-motion'
import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '../store'
import { playSpinStart, playTick, playWin } from '../utils/sounds'
import { fireConfetti } from '../utils/confetti'
import { exportWithOffscreenContainer, formatExportTimestamp } from '../utils/exportImage'
import OnigiriMascot from './OnigiriMascot'

// Fisher-Yates shuffle
function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const WHEEL_PALETTE = [
  { bg: '#1B4FFF', text: '#FFFFFF' },
  { bg: '#FFE600', text: '#0F172A' },
  { bg: '#0A2ED6', text: '#FFFFFF' },
  { bg: '#00C2FF', text: '#0F172A' },
  { bg: '#FEF08A', text: '#0F172A' },
]

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  }
}

function describeSlice(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle)
  const end = polarToCartesian(cx, cy, r, startAngle)
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1'
  return [
    'M', cx, cy,
    'L', start.x, start.y,
    'A', r, r, 0, largeArc, 0, end.x, end.y,
    'Z',
  ].join(' ')
}

function SpinnerWheel({ names, rotationDeg, maxSize = 272 }) {
  const count = Math.max(names.length, 1)
  const sliceAngle = 360 / count
  const cx = 160
  const cy = 160
  const radius = 148
  const fontSize = count > 14 ? 9 : count > 9 ? 10.5 : 12.5
  const maxChars = count > 14 ? 10 : count > 8 ? 12 : 15

  return (
    <div
      className="relative mx-auto my-3 flex items-center justify-center select-none w-full aspect-square"
      style={{ maxWidth: maxSize }}
    >
      {/* Top Pointer */}
      <div
        className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-0 h-0 z-20"
        style={{
          borderLeft: '13px solid transparent',
          borderRight: '13px solid transparent',
          borderTop: '24px solid #EF4444',
          filter: 'drop-shadow(0 3px 4px rgba(0,0,0,0.65))',
        }}
      />

      {/* Wheel */}
      <motion.div
        animate={{ rotate: rotationDeg }}
        transition={{ duration: 3, ease: [0.15, 0.9, 0.2, 1] }}
        className="w-full h-full rounded-full border-4 border-slate-900 shadow-[6px_6px_0px_#1B4FFF] overflow-hidden"
      >
        <svg viewBox="0 0 320 320" className="w-full h-full">
          {names.length === 0 ? (
            <circle cx={cx} cy={cy} r={radius} fill="#111C3D" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
          ) : names.length === 1 ? (
            <g>
              <circle cx={cx} cy={cy} r={radius} fill={WHEEL_PALETTE[0].bg} />
              <text
                x={cx}
                y={cy - 54}
                fill={WHEEL_PALETTE[0].text}
                fontSize="16"
                fontWeight="700"
                fontFamily="Space Mono, monospace"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {names[0].slice(0, 16)}
              </text>
            </g>
          ) : (
            names.map((name, i) => {
              const startAngle = i * sliceAngle
              const endAngle = (i + 1) * sliceAngle
              const midAngle = startAngle + sliceAngle / 2
              const palette = WHEEL_PALETTE[i % WHEEL_PALETTE.length]
              const label = name.length > maxChars ? `${name.slice(0, maxChars - 1)}…` : name

              return (
                <g key={`${name}-${i}`}>
                  <path
                    d={describeSlice(cx, cy, radius, startAngle, endAngle)}
                    fill={palette.bg}
                    stroke="#0F172A"
                    strokeWidth="2.5"
                  />
                  <g transform={`translate(${cx}, ${cy}) rotate(${midAngle - 90})`}>
                    <text
                      x={radius * 0.62}
                      y={0}
                      fill={palette.text}
                      fontSize={fontSize}
                      fontWeight="700"
                      fontFamily="Space Mono, monospace"
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      {label}
                    </text>
                  </g>
                </g>
              )
            })
          )}
          {/* Center Hub */}
          <circle cx={cx} cy={cy} r="20" fill="#0A0A0A" stroke="#FAFAFA" strokeWidth="3" />
          <circle cx={cx} cy={cy} r="7" fill="#FFE600" />
        </svg>
      </motion.div>
    </div>
  )
}

function ResultCard({ name, index, delay = 0 }) {
  return (
    <motion.div
      key={`${name}-${index}`}
      initial={{ rotateX: 90, opacity: 0, y: 20 }}
      animate={{ rotateX: 0, opacity: 1, y: 0 }}
      transition={{
        delay,
        duration: 0.45,
        type: 'spring',
        stiffness: 200,
        damping: 18,
      }}
      className="glass-blue p-3.5 flex items-center gap-3 group"
      style={{ perspective: '800px', transformStyle: 'preserve-3d' }}
    >
      <motion.span
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: delay + 0.15, type: 'spring', stiffness: 300 }}
        className="w-8 h-8 rounded-full flex items-center justify-center bg-[#1B4FFF] border-2 border-slate-900 font-mono font-bold text-sm text-white flex-shrink-0"
      >
        {index + 1}
      </motion.span>
      <span className="font-display font-bold text-base sm:text-lg text-slate-900 flex-1 break-words">{name}</span>
      <motion.div
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: delay + 0.25 }}
        className="text-lg flex-shrink-0"
      >
        🍙
      </motion.div>
    </motion.div>
  )
}

function SlotMachine({ isSpinning, value }) {
  return (
    <div className="overflow-hidden h-16 flex items-center justify-center">
      <AnimatePresence mode="wait">
        {isSpinning ? (
          <motion.div
            key="spinning"
            className="font-display font-black text-4xl text-[#1B4FFF]"
            animate={{ y: [0, -60, 60, 0], opacity: [1, 0, 0, 1] }}
            transition={{ duration: 0.15, repeat: Infinity }}
          >
            ???
          </motion.div>
        ) : value ? (
          <motion.div
            key={value}
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18 }}
            className="font-display font-black text-3xl sm:text-4xl text-[#1B4FFF] text-center break-words"
          >
            {value}
          </motion.div>
        ) : (
          <motion.div key="empty" className="font-mono font-semibold text-slate-400 text-sm">
            🍙 — tekan RANDOMIZE —
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const ONIGIRI_SVG = `<svg width="28" height="28" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:block;">
  <path d="M32 6C26 6 20 14 14 26C8 38 6 47 10 53C14 58 24 58 32 58C40 58 50 58 54 53C58 47 56 38 50 26C44 14 38 6 32 6Z" fill="#FFFFFF" stroke="#0F172A" stroke-width="4" stroke-linejoin="round"/>
  <path d="M19 42C19 40.3 20.3 39 22 39H42C43.7 39 45 40.3 45 42V56.5C41 57.5 36.5 58 32 58C27.5 58 23 57.5 19 56.5V42Z" fill="#0F172A"/>
  <rect x="17" y="24" width="13" height="8" rx="2.5" fill="#1B4FFF" stroke="#0F172A" stroke-width="2.5"/>
  <rect x="34" y="24" width="13" height="8" rx="2.5" fill="#1B4FFF" stroke="#0F172A" stroke-width="2.5"/>
  <line x1="30" y1="27" x2="34" y2="27" stroke="#0F172A" stroke-width="2.5"/>
  <path d="M28.5 34.5C29.7 36.5 34.3 36.5 35.5 34.5" stroke="#0F172A" stroke-width="2.5" stroke-linecap="round"/>
</svg>`

// ─── Export Card Builder (Blue x Yellow Glass-Brutalism + Onigiri) ──────────
function buildResultExportCard({ mode, modeTitle, result, namesCount, teamNames = {} }) {
  const outer = document.createElement('div')
  outer.style.width = mode === 'teams' || result?.type === 'teams' ? '960px' : '780px'
  outer.style.background = 'linear-gradient(135deg, #EAF0FF 0%, #DBEAFE 52%, #FEF9C3 100%)'
  outer.style.padding = '28px'
  outer.style.boxSizing = 'border-box'
  outer.style.fontFamily = "'Space Grotesk', sans-serif"

  const root = document.createElement('div')
  root.style.background = 'rgba(255, 255, 255, 0.94)'
  root.style.color = '#0F172A'
  root.style.padding = '28px 32px 32px'
  root.style.borderRadius = '24px'
  root.style.border = '3px solid #0F172A'
  root.style.boxShadow = '8px 8px 0px #1B4FFF'
  root.style.boxSizing = 'border-box'
  root.style.position = 'relative'
  root.style.overflow = 'hidden'

  // Top Blue-Yellow accent stripe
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
  header.style.paddingTop = '6px'
  header.style.paddingBottom = '18px'
  header.style.marginBottom = '22px'
  header.style.borderBottom = '2px solid rgba(15, 23, 42, 0.12)'

  const left = document.createElement('div')
  left.style.display = 'flex'
  left.style.alignItems = 'center'
  left.style.gap = '14px'
  left.innerHTML = `
    <div style="width:48px;height:48px;border-radius:14px;background:#FFE600;border:2px solid #0F172A;box-shadow:3px 3px 0px #1B4FFF;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
      ${ONIGIRI_SVG}
    </div>
    <div>
      <div style="font-family:'Space Mono',monospace;font-size:11px;color:#1B4FFF;letter-spacing:0.08em;text-transform:uppercase;font-weight:700;margin-bottom:3px;line-height:1.3;">
        RANDOMIZEN · ${escapeHtml(modeTitle)}
      </div>
      <div style="font-family:'Syne',sans-serif;font-size:24px;font-weight:800;color:#0F172A;line-height:1.25;">
        Hasil Randomisasi
      </div>
    </div>
  `

  const right = document.createElement('div')
  right.style.display = 'flex'
  right.style.flexDirection = 'column'
  right.style.alignItems = 'flex-end'
  right.style.gap = '6px'
  right.innerHTML = `
    <div style="display:inline-block;height:28px;line-height:24px;box-sizing:border-box;background:#1B4FFF;color:#FFFFFF;border:2px solid #0F172A;border-radius:999px;padding:0 14px;font-family:'Space Mono',monospace;font-size:11px;font-weight:700;text-align:center;">
      ${namesCount} Peserta
    </div>
    <div style="font-family:'Space Mono',monospace;font-size:11px;color:#475569;line-height:1.2;">
      ${formatExportTimestamp()}
    </div>
  `

  header.appendChild(left)
  header.appendChild(right)
  root.appendChild(header)

  // Body by result type
  if (result.type === 'single') {
    const box = document.createElement('div')
    box.style.background = 'linear-gradient(135deg, #EFF6FF 0%, #FFFFFF 55%, #FEFCE8 100%)'
    box.style.border = '2.5px solid #0F172A'
    box.style.borderRadius = '20px'
    box.style.boxShadow = '6px 6px 0px #FFE600'
    box.style.padding = '36px 28px'
    box.style.textAlign = 'center'
    box.innerHTML = `
      <div style="display:inline-block;height:30px;line-height:26px;box-sizing:border-box;background:#FFE600;color:#0F172A;border:2px solid #0F172A;border-radius:999px;padding:0 16px;font-family:'Space Mono',monospace;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;text-align:center;margin-bottom:16px;">
        ${mode === 'spinner' ? 'PEMENANG SPINNER WHEEL' : 'NAMA TERPILIH'}
      </div>
      <div style="font-family:'Syne',sans-serif;font-size:44px;font-weight:800;color:#1B4FFF;line-height:1.25;word-break:break-word;">
        ${escapeHtml(result.value)}
      </div>
    `
    root.appendChild(box)
  } else if (result.type === 'list') {
    const grid = document.createElement('div')
    grid.style.display = 'grid'
    grid.style.gridTemplateColumns = result.values.length > 5 ? '1fr 1fr' : '1fr'
    grid.style.gap = '12px'

    result.values.forEach((name, idx) => {
      const item = document.createElement('div')
      item.style.display = 'flex'
      item.style.alignItems = 'center'
      item.style.gap = '14px'
      item.style.background = idx % 2 === 0 ? '#EFF6FF' : '#FEFCE8'
      item.style.border = '2px solid #0F172A'
      item.style.borderRadius = '16px'
      item.style.boxShadow = idx % 2 === 0 ? '4px 4px 0px #1B4FFF' : '4px 4px 0px #FFE600'
      item.style.padding = '14px 16px'
      item.innerHTML = `
        <span style="width:32px;height:32px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;background:#1B4FFF;border:2px solid #0F172A;font-family:'Space Mono',monospace;font-weight:700;font-size:14px;color:#FFFFFF;flex-shrink:0;">
          ${idx + 1}
        </span>
        <span style="font-family:'Syne',sans-serif;font-weight:800;font-size:18px;color:#0F172A;line-height:1.35;word-break:break-word;flex:1;">
          ${escapeHtml(name)}
        </span>
        <span style="font-size:18px;">🍙</span>
      `
      grid.appendChild(item)
    })
    root.appendChild(grid)
  } else if (result.type === 'pairs') {
    const list = document.createElement('div')
    list.style.display = 'flex'
    list.style.flexDirection = 'column'
    list.style.gap = '12px'

    result.values.forEach(([a, b], idx) => {
      const row = document.createElement('div')
      row.style.display = 'grid'
      row.style.gridTemplateColumns = '42px 1fr 44px 1fr'
      row.style.alignItems = 'center'
      row.style.gap = '10px'
      row.innerHTML = `
        <div style="font-family:'Space Mono',monospace;font-size:13px;font-weight:700;color:#475569;text-align:center;">
          #${idx + 1}
        </div>
        <div style="background:#DBEAFE;border:2px solid #0F172A;border-radius:14px;box-shadow:3px 3px 0px #1B4FFF;padding:12px 14px;text-align:center;">
          <div style="font-family:'Space Mono',monospace;font-size:10px;font-weight:700;color:#1B4FFF;margin-bottom:3px;">KELOMPOK A</div>
          <div style="font-weight:700;font-size:16px;color:#0F172A;word-break:break-word;line-height:1.35;">${escapeHtml(a)}</div>
        </div>
        <div style="font-family:'Space Mono',monospace;font-size:20px;font-weight:700;color:#1B4FFF;text-align:center;">↔</div>
        <div style="background:#FEF9C3;border:2px solid #0F172A;border-radius:14px;box-shadow:3px 3px 0px #FFE600;padding:12px 14px;text-align:center;">
          <div style="font-family:'Space Mono',monospace;font-size:10px;font-weight:700;color:#854D0E;margin-bottom:3px;">KELOMPOK B</div>
          <div style="font-weight:700;font-size:16px;color:#0F172A;word-break:break-word;line-height:1.35;">${escapeHtml(b)}</div>
        </div>
      `
      list.appendChild(row)
    })
    root.appendChild(list)
  } else if (result.type === 'teams') {
    const cols = result.values.length >= 3 ? 3 : 2
    const grid = document.createElement('div')
    grid.style.display = 'grid'
    grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`
    grid.style.gap = '14px'

    result.values.forEach((team, idx) => {
      const isEven = idx % 2 === 0
      const shadowColor = isEven ? '#1B4FFF' : '#FFE600'
      const bg = isEven ? '#EFF6FF' : '#FEFCE8'
      const titleColor = isEven ? '#1B4FFF' : '#0F172A'

      const card = document.createElement('div')
      card.style.background = bg
      card.style.border = '2px solid #0F172A'
      card.style.borderRadius = '18px'
      card.style.boxShadow = `4px 4px 0px ${shadowColor}`
      card.style.padding = '14px 16px'

      const membersHtml = team
        .map(
          (member, mIdx) => `
          <div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid rgba(15,23,42,0.1);">
            <span style="width:22px;height:22px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;background:#FFFFFF;border:1.5px solid #0F172A;font-family:'Space Mono',monospace;font-size:11px;font-weight:700;color:#0F172A;flex-shrink:0;">
              ${mIdx + 1}
            </span>
            <span style="font-size:14px;font-weight:600;color:#0F172A;line-height:1.35;word-break:break-word;">
              ${escapeHtml(member)}
            </span>
          </div>
        `
        )
        .join('')

      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;padding-bottom:8px;border-bottom:2px solid rgba(15,23,42,0.14);">
          <span style="font-family:'Syne',sans-serif;font-weight:800;font-size:16px;color:${titleColor};line-height:1.3;">
            ${escapeHtml(teamNames[idx] || `Tim ${idx + 1}`)}
          </span>
          <span style="background:#FFFFFF;border:1.5px solid #0F172A;border-radius:999px;padding:2px 8px;font-family:'Space Mono',monospace;font-size:11px;font-weight:700;color:#0F172A;">
            ${team.length}
          </span>
        </div>
        <div>${membersHtml}</div>
      `
      grid.appendChild(card)
    })
    root.appendChild(grid)
  }

  outer.appendChild(root)
  return outer
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export default function ResultDisplay({ mode, names, manyCount, pairs, teamCount }) {
  const {
    setNames,
    autoRemoveWinner,
    setAutoRemoveWinner,
    teamNames,
    setTeamName,
    history,
    addHistory,
    clearHistory,
    showToast,
  } = useStore()
  const [result, setResult] = useState(null)
  const [isSpinning, setIsSpinning] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [copied, setCopied] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [spinCount, setSpinCount] = useState(0)
  const [rotationDeg, setRotationDeg] = useState(0)
  const [isMaximized, setIsMaximized] = useState(false)

  // Reset result when mode changes (only if not spinning)
  useEffect(() => {
    if (!isSpinning) setResult(null)
  }, [mode])

  const supportsAutoRemove = mode === 'single' || mode === 'spinner' || mode === 'double' || mode === 'many'

  const deleteResult = () => {
    if (!result) return
    let toRemove = []
    if (result.type === 'single') toRemove = [result.value]
    else if (result.type === 'list') toRemove = result.values

    if (toRemove.length > 0) {
      setNames(names.filter((n) => !toRemove.includes(n)))
      setResult(null)
      showToast(`🗑️ ${toRemove.length} nama dihapus dari daftar`, 'info')
    }
  }

  const doRandom = async () => {
    if (names.length === 0) return
    setIsSpinning(true)
    setResult(null)
    playSpinStart()

    const SPIN_DURATION = mode === 'spinner' ? 3000 : mode === 'single' ? 1200 : 900

    let winningName = null
    if (mode === 'spinner') {
      const winningIndex = Math.floor(Math.random() * names.length)
      winningName = names[winningIndex]
      const sliceAngle = 360 / names.length
      const targetAngle = 360 - (winningIndex * sliceAngle + sliceAngle / 2)
      const currentFullRotations = Math.floor(rotationDeg / 360)
      const newRotation = (currentFullRotations + 5) * 360 + targetAngle
      setRotationDeg(newRotation)
    }

    // Play rhythmic tick sounds during spin
    const tickIntervalMs = mode === 'spinner' ? 180 : 120
    const tickTimer = setInterval(() => {
      playTick()
    }, tickIntervalMs)

    await new Promise((r) => setTimeout(r, SPIN_DURATION))
    clearInterval(tickTimer)
    setIsSpinning(false)

    const finalizeDraw = (nextResult, summaryText, drawnNames = []) => {
      setResult(nextResult)
      playWin()
      fireConfetti()
      setSpinCount((c) => c + 1)
      addHistory({
        mode: modeLabels[mode]?.title || mode,
        summary: summaryText,
      })
      if (autoRemoveWinner && supportsAutoRemove && drawnNames.length > 0) {
        setNames(names.filter((n) => !drawnNames.includes(n)))
        showToast(`✨ Auto-hapus: ${drawnNames.join(', ')}`, 'info')
      }
    }

    if (mode === 'spinner') {
      finalizeDraw({ type: 'single', value: winningName }, winningName, [winningName])
      return
    }

    const shuffled = shuffle(names)

    if (mode === 'single') {
      finalizeDraw({ type: 'single', value: shuffled[0] }, shuffled[0], [shuffled[0]])
    } else if (mode === 'double') {
      const picked = shuffled.slice(0, Math.min(2, shuffled.length))
      finalizeDraw({ type: 'list', values: picked }, picked.join(', '), picked)
    } else if (mode === 'many') {
      const count = Math.min(manyCount, shuffled.length)
      const picked = shuffled.slice(0, count)
      finalizeDraw({ type: 'list', values: picked }, picked.join(', '), picked)
    } else if (mode === 'queue') {
      finalizeDraw(
        { type: 'list', values: shuffled },
        shuffled.map((n, idx) => `${idx + 1}. ${n}`).join(', ')
      )
    } else if (mode === 'pair') {
      if (!pairs || !pairs.groupA?.length || !pairs.groupB?.length) return
      const sA = shuffle(pairs.groupA)
      const sB = shuffle(pairs.groupB)
      const pairList = sA.map((a, i) => [a, sB[i] ?? '—'])
      finalizeDraw(
        { type: 'pairs', values: pairList },
        pairList.map(([a, b]) => `${a} ↔ ${b}`).join(' | ')
      )
    } else if (mode === 'team') {
      const count = Math.min(teamCount, shuffled.length)
      const teams = Array.from({ length: count }, () => [])
      shuffled.forEach((name, i) => teams[i % count].push(name))
      finalizeDraw(
        { type: 'teams', values: teams },
        teams.map((t, i) => `${teamNames[i] || `Tim ${i + 1}`} (${t.length})`).join(' · ')
      )
    }
  }

  const canRandom = () => {
    if (names.length === 0) return false
    if (mode === 'pair') return pairs?.groupA?.length > 0 && pairs?.groupB?.length > 0
    return true
  }

  const copyResult = () => {
    if (!result) return
    let text = ''
    if (result.type === 'single') text = result.value
    else if (result.type === 'list') text = result.values.join('\n')
    else if (result.type === 'pairs') text = result.values.map(([a, b]) => `${a} ↔ ${b}`).join('\n')
    else if (result.type === 'teams') {
      text = result.values
        .map((t, i) => `${teamNames[i] || `Tim ${i + 1}`}: ${t.join(', ')}`)
        .join('\n')
    }
    navigator.clipboard.writeText(text)
    setCopied(true)
    showToast('📋 Hasil disalin ke clipboard!', 'success')
    setTimeout(() => setCopied(false), 2000)
  }

  const modeLabels = {
    single: { title: 'Single Random', emoji: '🎯' },
    spinner: { title: 'Spinner Wheel', emoji: '🎡' },
    double: { title: 'Double Random', emoji: '🎲' },
    many: { title: `Many Random (${Math.min(manyCount, names.length)})`, emoji: '🌀' },
    queue: { title: `Urutan Acak (${names.length})`, emoji: '📋' },
    pair: { title: 'Pair Mode', emoji: '🔗' },
    team: { title: `Team Builder (${teamCount} Tim)`, emoji: '👥' },
  }

  // Keyboard shortcut: Ctrl+Enter / Cmd+Enter to Randomize
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (canRandom() && !isSpinning) {
          e.preventDefault()
          doRandom()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const handleExportPng = async () => {
    if (!result || isExporting) return
    setIsExporting(true)
    const filename = `randomizen_${mode}_${Date.now()}.png`
    const ok = await exportWithOffscreenContainer(
      () =>
        buildResultExportCard({
          mode,
          modeTitle: modeLabels[mode]?.title || mode,
          result,
          namesCount: names.length,
          teamNames,
        }),
      filename,
      { scale: 3, backgroundColor: '#EAF0FF' }
    )
    setIsExporting(false)
    showToast(
      ok ? '📸 Gambar PNG HD berhasil disimpan!' : 'Gagal export gambar PNG',
      ok ? 'success' : 'error'
    )
  }

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display font-extrabold text-base sm:text-lg tracking-tight text-slate-900 flex items-center gap-2">
            <span>{modeLabels[mode]?.emoji}</span>
            <span>{modeLabels[mode]?.title}</span>
          </h2>
          <p className="text-slate-500 text-xs font-sans">Hasil randomisasi</p>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          {supportsAutoRemove && (
            <motion.button
              onClick={() => setAutoRemoveWinner(!autoRemoveWinner)}
              whileTap={{ scale: 0.94 }}
              title="Otomatis hapus nama yang terpilih dari daftar"
              className={`text-xs font-mono font-bold rounded-full border-2 border-slate-900 px-3 py-1.5 transition-all ${
                autoRemoveWinner
                  ? 'bg-[#FFE600] text-slate-900 shadow-[2px_2px_0px_#0F172A]'
                  : 'bg-white text-slate-600 hover:bg-blue-50'
              }`}
            >
              {autoRemoveWinner ? '✓ Auto-Hapus ON' : '○ Auto-Hapus'}
            </motion.button>
          )}

          {history.length > 0 && (
            <motion.button
              onClick={() => setShowHistory((v) => !v)}
              whileTap={{ scale: 0.94 }}
              className={`text-xs font-mono font-bold rounded-full border-2 border-slate-900 px-3 py-1.5 transition-all ${
                showHistory
                  ? 'bg-[#1B4FFF] text-white shadow-[2px_2px_0px_#FFE600]'
                  : 'bg-white text-slate-900 hover:bg-blue-50 shadow-[2px_2px_0px_#1B4FFF]'
              }`}
            >
              📜 Riwayat ({history.length})
            </motion.button>
          )}

          {(mode === 'spinner' || result) && (
            <motion.button
              onClick={() => setIsMaximized(true)}
              whileTap={{ scale: 0.92 }}
              className="text-xs font-mono font-bold rounded-full bg-blue-50 border-2 border-slate-900 text-[#1B4FFF] hover:bg-blue-100 px-3.5 py-1.5 shadow-[2px_2px_0px_#0F172A] transition-all"
            >
              ⤢ Fullscreen
            </motion.button>
          )}

          {result && (result.type === 'single' || result.type === 'list') && (
            <motion.button
              onClick={deleteResult}
              whileTap={{ scale: 0.92 }}
              className="text-xs font-mono font-bold rounded-full bg-rose-100 border-2 border-slate-900 text-rose-700 hover:bg-rose-200 px-3.5 py-1.5 shadow-[2px_2px_0px_#0F172A] transition-all"
            >
              🗑️ Hapus
            </motion.button>
          )}

          {result && (
            <motion.button
              id="copy-result-btn"
              onClick={copyResult}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              whileTap={{ scale: 0.92 }}
              className="text-xs font-mono font-bold rounded-full bg-white border-2 border-slate-900 text-slate-900 hover:bg-blue-50 px-3.5 py-1.5 shadow-[2px_2px_0px_#1B4FFF] transition-all"
            >
              {copied ? '✓ Copied!' : '⎘ Copy'}
            </motion.button>
          )}

          {result && (
            <motion.button
              id="export-result-btn"
              onClick={handleExportPng}
              disabled={isExporting}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              whileTap={{ scale: 0.92 }}
              className="text-xs font-mono font-bold rounded-full bg-[#FFE600] border-2 border-slate-900 text-slate-900 hover:bg-yellow-300 px-4 py-1.5 shadow-[2px_2px_0px_#0F172A] transition-all disabled:opacity-50"
            >
              {isExporting ? '⏳ Exporting...' : '📸 Export PNG'}
            </motion.button>
          )}
        </div>
      </div>

      {/* Result Area */}
      <div className="flex-1 flex flex-col gap-3 min-h-0 overflow-y-auto pr-1">
        {/* Single mode — aura hero slot */}
        {mode === 'single' && (
          <div className="relative bg-white/85 border-2 border-slate-900 rounded-3xl p-5 sm:p-8 flex flex-col items-center justify-center gap-4 my-auto w-full max-w-2xl mx-auto shadow-[6px_6px_0px_#FFE600]">
            <div className="w-12 h-12 -mt-2">
              <OnigiriMascot className="w-full h-full" mood={result ? 'cool' : 'happy'} />
            </div>
            <div
              className="w-full rounded-2xl border-2 border-slate-900 bg-gradient-to-br from-blue-50 via-white to-yellow-50 p-5 sm:p-7 text-center shadow-[inset_0_2px_10px_rgba(27,79,255,0.08)]"
              style={{ minHeight: 96 }}
            >
              <SlotMachine isSpinning={isSpinning} value={result?.value} />
            </div>
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="font-mono font-bold text-xs text-slate-900 bg-[#FFE600] border-2 border-slate-900 rounded-full px-4 py-1.5 shadow-[2px_2px_0px_#1B4FFF]"
              >
                🍙 Selamat! Nama terpilih secara acak.
              </motion.div>
            )}
          </div>
        )}

        {/* Spinner mode */}
        {mode === 'spinner' && (
          <div className="bg-white/85 border-2 border-slate-900 rounded-3xl p-5 sm:p-6 flex flex-col items-center justify-center gap-4 overflow-hidden my-auto w-full max-w-2xl mx-auto shadow-[6px_6px_0px_#FFE600]">
            <div className="p-2.5 rounded-full bg-gradient-to-tr from-[#1B4FFF]/25 via-white to-[#FFE600]/40 border-2 border-slate-900">
              <SpinnerWheel names={names} rotationDeg={rotationDeg} maxSize={320} />
            </div>
            {result && !isSpinning && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.85 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className="font-display font-black text-2xl sm:text-3xl text-slate-900 text-center mt-1 bg-[#FFE600] border-2 border-slate-900 rounded-full px-6 py-2 shadow-[4px_4px_0px_#1B4FFF]"
              >
                🍙 {result.value} 🎉
              </motion.div>
            )}
          </div>
        )}

        {/* Double / Many / Queue mode — list cards */}
        {(mode === 'double' || mode === 'many' || mode === 'queue') && (
          <div className="flex flex-col gap-2">
            {isSpinning ? (
              <div className="bg-white/70 border border-white rounded-3xl p-10 flex items-center justify-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 0.5, repeat: Infinity, ease: 'linear' }}
                  className="text-4xl"
                >
                  🌀
                </motion.div>
              </div>
            ) : result?.values ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {result.values.map((name, i) => (
                  <ResultCard key={`${name}-${spinCount}`} name={name} index={i} delay={i * 0.08} />
                ))}
              </div>
            ) : (
              <div className="bg-white/65 border border-white rounded-3xl p-10 flex items-center justify-center">
                <p className="font-sans font-medium text-slate-400 text-sm">— tekan RANDOMIZE —</p>
              </div>
            )}
          </div>
        )}

        {/* Pair mode */}
        {mode === 'pair' && (
          <div className="flex flex-col gap-2.5">
            {isSpinning ? (
              <div className="bg-white/70 border border-white rounded-3xl p-10 flex items-center justify-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 0.5, repeat: Infinity, ease: 'linear' }}
                  className="text-4xl"
                >
                  🔗
                </motion.div>
              </div>
            ) : result?.values ? (
              result.values.map(([a, b], i) => (
                <motion.div
                  key={`${a}-${b}-${spinCount}-${i}`}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.07, type: 'spring', stiffness: 200 }}
                  className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-2 sm:gap-2.5 items-center"
                >
                  <div className="glass-blue p-3 text-center">
                    <p className="text-[11px] text-indigo-600 font-mono font-semibold mb-0.5">Kelompok A</p>
                    <p className="font-bold text-slate-900 text-sm sm:text-base break-words">{a}</p>
                  </div>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: i * 0.07 + 0.15, type: 'spring', stiffness: 300 }}
                    className="font-mono text-indigo-600 font-black text-xl text-center px-1"
                  >
                    ↔
                  </motion.div>
                  <div className="glass-yellow p-3 text-center">
                    <p className="text-[11px] text-amber-700 font-mono font-semibold mb-0.5">Kelompok B</p>
                    <p className="font-bold text-slate-900 text-sm sm:text-base break-words">{b}</p>
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="bg-white/65 border border-white rounded-3xl p-10 flex items-center justify-center">
                <p className="font-sans font-medium text-slate-400 text-sm text-center">
                  Isi kelompok A &amp; B dulu,<br />lalu tekan RANDOMIZE
                </p>
              </div>
            )}
          </div>
        )}

        {/* Team mode */}
        {mode === 'team' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {isSpinning ? (
              <div className="col-span-full bg-white/70 border border-white rounded-3xl p-10 flex items-center justify-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 0.5, repeat: Infinity, ease: 'linear' }}
                  className="text-4xl"
                >
                  👥
                </motion.div>
              </div>
            ) : result?.values ? (
              result.values.map((team, i) => (
                <motion.div
                  key={`team-${i}-${spinCount}`}
                  initial={{ opacity: 0, y: 16, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: i * 0.07, type: 'spring', stiffness: 200 }}
                  className={`rounded-2xl border-2 border-slate-900 p-4 ${
                    i % 2 === 0
                      ? 'bg-gradient-to-br from-white to-blue-100/80 shadow-[4px_4px_0px_#1B4FFF]'
                      : 'bg-gradient-to-br from-white to-yellow-100/85 shadow-[4px_4px_0px_#FFE600]'
                  }`}
                >
                  <div
                    className={`font-display font-extrabold text-sm mb-2.5 pb-1.5 border-b-2 border-slate-900/10 flex justify-between items-center gap-2 ${
                      i % 2 === 0 ? 'text-[#1B4FFF]' : 'text-slate-900'
                    }`}
                  >
                    <input
                      type="text"
                      value={teamNames[i] ?? `Tim ${i + 1}`}
                      onChange={(e) => setTeamName(i, e.target.value)}
                      maxLength={24}
                      aria-label={`Nama Tim ${i + 1}`}
                      className="bg-transparent border-b border-transparent focus:border-slate-900 outline-none font-display font-extrabold text-sm w-full min-w-0"
                    />
                    <span className="font-mono text-[11px] bg-white border border-slate-900 px-2 py-0.5 rounded-full text-slate-900 flex-shrink-0">
                      {team.length}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {team.map((name, j) => (
                      <motion.div
                        key={name}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.07 + j * 0.04 }}
                        className="text-sm text-slate-800 font-medium flex items-center gap-2"
                      >
                        <span className="w-5 h-5 rounded-full flex items-center justify-center bg-white border border-slate-200 text-[11px] font-mono text-slate-600 flex-shrink-0">
                          {j + 1}
                        </span>
                        <span className="break-words">{name}</span>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="col-span-full bg-white/65 border border-white rounded-3xl p-10 flex items-center justify-center">
                <p className="font-sans font-medium text-slate-400 text-sm">— tekan RANDOMIZE —</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Randomize Button */}
      <motion.button
        id="randomize-btn"
        onClick={doRandom}
        disabled={!canRandom() || isSpinning}
        whileHover={canRandom() && !isSpinning ? { scale: 1.01, y: -1 } : {}}
        whileTap={canRandom() && !isSpinning ? { scale: 0.985, y: 1 } : {}}
        className={`
          relative w-full py-4 rounded-full font-display font-black text-base sm:text-lg uppercase tracking-wider
          border-2 border-slate-900 transition-all overflow-hidden
          ${canRandom() && !isSpinning
            ? 'bg-[#1B4FFF] text-white shadow-[5px_5px_0px_#FFE600] hover:shadow-[6px_6px_0px_#FFE600] cursor-pointer'
            : 'bg-slate-200/80 text-slate-400 cursor-not-allowed shadow-none'
          }
        `}
      >
        {canRandom() && !isSpinning && (
          <div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer"
            style={{ backgroundSize: '200% 100%' }}
          />
        )}
        <span className="relative z-10 flex items-center justify-center gap-2">
          {isSpinning ? (
            <>
              <motion.span animate={{ rotate: 360 }} transition={{ duration: 0.5, repeat: Infinity, ease: 'linear' }}>
                🍙
              </motion.span>
              Randomizing...
            </>
          ) : (
            <>
              <span>🍙 RANDOMIZE!</span>
              <span className="hidden sm:inline-block text-[10px] font-mono font-semibold bg-white/20 border border-white/30 rounded-full px-2 py-0.5 ml-1">
                Ctrl+Enter
              </span>
            </>
          )}
        </span>
      </motion.button>

      {!canRandom() && !isSpinning && names.length === 0 && (
        <p className="text-center text-xs font-sans text-slate-500">
          Tambah nama dulu di panel kiri!
        </p>
      )}

      {/* Collapsible History Log */}
      <AnimatePresence>
        {showHistory && history.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-white/90 border-2 border-slate-900 rounded-2xl p-3.5 shadow-[4px_4px_0px_#1B4FFF]">
              <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-900/10">
                <span className="font-mono text-xs font-extrabold text-slate-900 uppercase">
                  📜 Riwayat Putaran Terakhir
                </span>
                <button
                  onClick={() => {
                    clearHistory()
                    setShowHistory(false)
                  }}
                  className="font-mono text-[11px] font-bold text-rose-600 hover:underline"
                >
                  Hapus Riwayat
                </button>
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 text-xs bg-blue-50/70 border border-slate-900/15 rounded-xl px-2.5 py-1.5"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-mono text-[10px] font-bold text-[#1B4FFF] mr-1.5">
                        [{item.time}] {item.mode}:
                      </span>
                      <span className="font-semibold text-slate-900 break-words">
                        {item.summary}
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(item.summary)
                        showToast('📋 Riwayat disalin!', 'success')
                      }}
                      className="font-mono text-[10px] font-bold bg-white border border-slate-900 rounded-full px-2 py-0.5 hover:bg-[#FFE600] flex-shrink-0"
                    >
                      Copy
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Presentation / Fullscreen Overlay for all modes */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isMaximized && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className="fixed inset-0 z-[120] bg-[#EAF0FF]/95 backdrop-blur-2xl flex flex-col items-center justify-center p-5 sm:p-8 overflow-y-auto"
              >
            <button
              onClick={() => setIsMaximized(false)}
              className="fixed top-5 right-5 z-30 w-11 h-11 rounded-full bg-[#FFE600] border-2 border-slate-900 text-slate-900 text-2xl font-bold flex items-center justify-center shadow-[3px_3px_0px_#0F172A] hover:scale-105 transition-transform"
              aria-label="Tutup mode layar penuh"
            >
              ×
            </button>

            <div className="w-full max-w-4xl flex flex-col items-center justify-center gap-6 my-auto">
              <div className="inline-flex items-center gap-2 bg-white border-2 border-slate-900 rounded-full px-4 py-1.5 shadow-[3px_3px_0px_#1B4FFF] font-mono text-xs font-bold text-slate-900 uppercase">
                <span>{modeLabels[mode]?.emoji}</span>
                <span>{modeLabels[mode]?.title}</span>
              </div>

              {mode === 'spinner' ? (
                <>
                  <div className="hidden sm:flex w-full justify-center">
                    <SpinnerWheel names={names} rotationDeg={rotationDeg} maxSize={390} />
                  </div>
                  <div className="sm:hidden flex w-full justify-center px-4">
                    <SpinnerWheel names={names} rotationDeg={rotationDeg} maxSize={270} />
                  </div>
                  {result && !isSpinning && (
                    <motion.div
                      initial={{ opacity: 0, y: 16, scale: 0.7 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      className="font-display font-black text-4xl sm:text-6xl text-slate-900 bg-[#FFE600] border-2 border-slate-900 rounded-full px-8 py-3 shadow-[6px_6px_0px_#1B4FFF] text-center"
                    >
                      🍙 {result.value} 🎉
                    </motion.div>
                  )}
                </>
              ) : result?.type === 'single' ? (
                <div className="w-full max-w-2xl bg-white border-3 border-slate-900 rounded-3xl p-8 sm:p-12 text-center shadow-[8px_8px_0px_#FFE600]">
                  <div className="font-display font-black text-5xl sm:text-7xl text-[#1B4FFF] break-words">
                    {isSpinning ? '???' : result.value}
                  </div>
                </div>
              ) : result?.type === 'list' ? (
                <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[55vh] overflow-y-auto p-1">
                  {result.values.map((name, i) => (
                    <ResultCard key={`fs-${name}-${i}`} name={name} index={i} delay={i * 0.04} />
                  ))}
                </div>
              ) : result?.type === 'pairs' ? (
                <div className="w-full max-w-2xl flex flex-col gap-2.5 max-h-[55vh] overflow-y-auto p-1">
                  {result.values.map(([a, b], i) => (
                    <div key={`fs-pair-${i}`} className="grid grid-cols-[1fr_auto_1fr] gap-3 items-center">
                      <div className="glass-blue p-3 text-center font-bold text-slate-900">{a}</div>
                      <div className="font-mono text-[#1B4FFF] font-black text-xl">↔</div>
                      <div className="glass-yellow p-3 text-center font-bold text-slate-900">{b}</div>
                    </div>
                  ))}
                </div>
              ) : result?.type === 'teams' ? (
                <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[55vh] overflow-y-auto p-1">
                  {result.values.map((team, i) => (
                    <div
                      key={`fs-team-${i}`}
                      className={`rounded-2xl border-2 border-slate-900 p-4 ${
                        i % 2 === 0 ? 'bg-blue-50 shadow-[4px_4px_0px_#1B4FFF]' : 'bg-yellow-50 shadow-[4px_4px_0px_#FFE600]'
                      }`}
                    >
                      <div className="font-display font-extrabold text-base text-slate-900 mb-2 pb-1 border-b border-slate-900/15">
                        {teamNames[i] || `Tim ${i + 1}`} ({team.length})
                      </div>
                      <div className="space-y-1 text-sm font-semibold text-slate-800">
                        {team.map((n, j) => (
                          <div key={n}>{j + 1}. {n}</div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="w-full max-w-md flex flex-col gap-3">
                <motion.button
                  onClick={doRandom}
                  disabled={!canRandom() || isSpinning}
                  whileHover={canRandom() && !isSpinning ? { scale: 1.02 } : {}}
                  whileTap={canRandom() && !isSpinning ? { scale: 0.98 } : {}}
                  className={`
                    w-full py-4 rounded-full font-display font-black text-xl uppercase tracking-wider border-2 border-slate-900 transition-all
                    ${canRandom() && !isSpinning
                      ? 'bg-[#1B4FFF] text-white shadow-[6px_6px_0px_#FFE600]'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    }
                  `}
                >
                  {isSpinning ? 'SPINNING...' : '🍙 RANDOMIZE!'}
                </motion.button>

                {result && !isSpinning && (
                  <div className="flex gap-2">
                    <button
                      onClick={handleExportPng}
                      disabled={isExporting}
                      className="flex-1 py-3 rounded-full font-mono font-bold text-xs bg-[#FFE600] text-slate-900 border-2 border-slate-900 shadow-[3px_3px_0px_#0F172A] hover:bg-yellow-300 transition-all uppercase"
                    >
                      {isExporting ? '⏳ Exporting...' : '📸 Export PNG'}
                    </button>
                    {(result.type === 'single' || result.type === 'list') && (
                      <button
                        onClick={deleteResult}
                        className="flex-1 py-3 rounded-full font-mono font-bold text-xs bg-rose-100 text-rose-700 border-2 border-slate-900 shadow-[3px_3px_0px_#0F172A] hover:bg-rose-200 transition-all uppercase"
                      >
                        🗑️ Hapus Hasil
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  )
}
