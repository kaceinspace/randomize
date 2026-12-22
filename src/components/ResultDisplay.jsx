import { motion, AnimatePresence } from 'framer-motion'
import { useState, useEffect } from 'react'
import { useStore } from '../store'
import { playSpinStart, playWin } from '../utils/sounds'
import { fireConfetti } from '../utils/confetti'
import { exportWithOffscreenContainer, formatExportTimestamp } from '../utils/exportImage'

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
  { bg: '#FFE600', text: '#0A0A0A' },
  { bg: '#0A2ED6', text: '#FFFFFF' },
  { bg: '#00C2FF', text: '#0A0A0A' },
  { bg: '#D4BF00', text: '#0A0A0A' },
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
        className="w-full h-full rounded-full border-4 border-white/80 shadow-[0_0_24px_rgba(27,79,255,0.45)] overflow-hidden"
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
                    stroke="#0A0A0A"
                    strokeWidth="2"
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
      className="glass-blue border-2 border-blue-500/45 p-3.5 flex items-center gap-3 group"
      style={{ perspective: '800px', transformStyle: 'preserve-3d' }}
    >
      <motion.span
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: delay + 0.15, type: 'spring', stiffness: 300 }}
        className="w-8 h-8 flex items-center justify-center bg-blue-600 border-2 border-blue-300 font-mono font-bold text-sm text-white flex-shrink-0"
      >
        {index + 1}
      </motion.span>
      <span className="font-display font-bold text-base sm:text-lg text-white flex-1 break-words">{name}</span>
      <motion.div
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: delay + 0.25 }}
        className="text-yellow-400 text-lg flex-shrink-0"
      >
        ✦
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
            className="font-display font-black text-4xl text-blue-400"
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
            className="font-display font-black text-3xl sm:text-4xl text-yellow-400 text-center break-words"
          >
            {value}
          </motion.div>
        ) : (
          <motion.div key="empty" className="font-mono text-white/45 text-sm">
            — tekan RANDOMIZE —
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ─── Export Card Builder (Offscreen, High-Contrast, Unclipped) ───────────────
function buildResultExportCard({ mode, modeTitle, result, namesCount }) {
  const root = document.createElement('div')
  root.style.width = mode === 'teams' || result?.type === 'teams' ? '920px' : '760px'
  root.style.background = '#080E21'
  root.style.color = '#FAFAFA'
  root.style.padding = '32px'
  root.style.fontFamily = "'Space Grotesk', sans-serif"
  root.style.border = '3px solid #1B4FFF'
  root.style.boxSizing = 'border-box'

  // Header
  const header = document.createElement('div')
  header.style.display = 'flex'
  header.style.justifyContent = 'space-between'
  header.style.alignItems = 'center'
  header.style.paddingBottom = '18px'
  header.style.marginBottom = '24px'
  header.style.borderBottom = '2px solid rgba(255,255,255,0.16)'

  const left = document.createElement('div')
  left.innerHTML = `
    <div style="font-family:'Space Mono',monospace;font-size:11px;color:#FFE600;letter-spacing:0.12em;text-transform:uppercase;font-weight:700;margin-bottom:4px;">
      🎲 RANDOMIZEN · ${modeTitle}
    </div>
    <div style="font-family:'Syne',sans-serif;font-size:26px;font-weight:800;color:#FFFFFF;line-height:1.2;">
      Hasil Randomisasi
    </div>
  `

  const right = document.createElement('div')
  right.style.textAlign = 'right'
  right.innerHTML = `
    <div style="font-family:'Space Mono',monospace;font-size:12px;color:#93C5FD;font-weight:700;">
      ${namesCount} Peserta
    </div>
    <div style="font-family:'Space Mono',monospace;font-size:11px;color:#94A3B8;margin-top:3px;">
      ${formatExportTimestamp()}
    </div>
  `

  header.appendChild(left)
  header.appendChild(right)
  root.appendChild(header)

  // Body by result type
  if (result.type === 'single') {
    const box = document.createElement('div')
    box.style.background = '#0F1A38'
    box.style.border = '3px solid #FFE600'
    box.style.padding = '36px 28px'
    box.style.textAlign = 'center'
    box.innerHTML = `
      <div style="font-family:'Space Mono',monospace;font-size:12px;color:#93C5FD;text-transform:uppercase;letter-spacing:0.15em;margin-bottom:12px;">
        ${mode === 'spinner' ? '🎡 Pemenang Spinner Wheel' : '🎯 Nama Terpilih'}
      </div>
      <div style="font-family:'Syne',sans-serif;font-size:44px;font-weight:800;color:#FFE600;line-height:1.25;word-break:break-word;">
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
      item.style.background = '#0F1A38'
      item.style.border = '2px solid #3B82F6'
      item.style.padding = '14px 16px'
      item.innerHTML = `
        <span style="width:32px;height:32px;display:inline-flex;align-items:center;justify-content:center;background:#1B4FFF;border:2px solid #93C5FD;font-family:'Space Mono',monospace;font-weight:700;font-size:14px;color:#FFFFFF;flex-shrink:0;">
          ${idx + 1}
        </span>
        <span style="font-family:'Syne',sans-serif;font-weight:700;font-size:19px;color:#FFFFFF;line-height:1.3;word-break:break-word;flex:1;">
          ${escapeHtml(name)}
        </span>
        <span style="color:#FFE600;font-size:16px;">✦</span>
      `
      grid.appendChild(item)
    })
    root.appendChild(grid)
  } else if (result.type === 'pairs') {
    const list = document.createElement('div')
    list.style.display = 'flex'
    list.style.flexDirection = 'column'
    list.style.gap = '10px'

    result.values.forEach(([a, b], idx) => {
      const row = document.createElement('div')
      row.style.display = 'grid'
      row.style.gridTemplateColumns = '40px 1fr 44px 1fr'
      row.style.alignItems = 'center'
      row.style.gap = '10px'
      row.innerHTML = `
        <div style="font-family:'Space Mono',monospace;font-size:13px;font-weight:700;color:#94A3B8;text-align:center;">
          #${idx + 1}
        </div>
        <div style="background:#0F1E47;border:2px solid #3B82F6;padding:12px 14px;text-align:center;">
          <div style="font-family:'Space Mono',monospace;font-size:10px;color:#93C5FD;margin-bottom:3px;">KELOMPOK A</div>
          <div style="font-weight:700;font-size:16px;color:#FFFFFF;word-break:break-word;">${escapeHtml(a)}</div>
        </div>
        <div style="font-family:'Space Mono',monospace;font-size:20px;font-weight:700;color:#FFE600;text-align:center;">↔</div>
        <div style="background:#1F1D0D;border:2px solid #FFE600;padding:12px 14px;text-align:center;">
          <div style="font-family:'Space Mono',monospace;font-size:10px;color:#FDE047;margin-bottom:3px;">KELOMPOK B</div>
          <div style="font-weight:700;font-size:16px;color:#FFFFFF;word-break:break-word;">${escapeHtml(b)}</div>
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
      const accent = isEven ? '#3B82F6' : '#FFE600'
      const titleColor = isEven ? '#93C5FD' : '#FFE600'

      const card = document.createElement('div')
      card.style.background = '#0F172A'
      card.style.border = `2px solid ${accent}`
      card.style.padding = '14px 16px'

      const membersHtml = team
        .map(
          (member, mIdx) => `
          <div style="display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.08);">
            <span style="width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;background:rgba(255,255,255,0.12);font-family:'Space Mono',monospace;font-size:11px;color:#E2E8F0;flex-shrink:0;">
              ${mIdx + 1}
            </span>
            <span style="font-size:14px;font-weight:600;color:#FFFFFF;line-height:1.3;word-break:break-word;">
              ${escapeHtml(member)}
            </span>
          </div>
        `
        )
        .join('')

      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;padding-bottom:6px;border-bottom:2px solid ${accent};">
          <span style="font-family:'Syne',sans-serif;font-weight:800;font-size:16px;color:${titleColor};text-transform:uppercase;">
            Tim ${idx + 1}
          </span>
          <span style="font-family:'Space Mono',monospace;font-size:11px;color:#CBD5E1;">
            ${team.length} orang
          </span>
        </div>
        <div>${membersHtml}</div>
      `
      grid.appendChild(card)
    })
    root.appendChild(grid)
  }

  return root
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
  const setNames = useStore((s) => s.setNames)
  const [result, setResult] = useState(null)
  const [isSpinning, setIsSpinning] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [copied, setCopied] = useState(false)
  const [spinCount, setSpinCount] = useState(0)
  const [rotationDeg, setRotationDeg] = useState(0)
  const [isMaximized, setIsMaximized] = useState(false)

  // Reset result when mode or names count changes (only if not spinning)
  useEffect(() => {
    if (!isSpinning) setResult(null)
  }, [mode, names.length])

  const deleteResult = () => {
    if (!result) return
    let toRemove = []
    if (result.type === 'single') toRemove = [result.value]
    else if (result.type === 'list') toRemove = result.values

    if (toRemove.length > 0) {
      setNames(names.filter((n) => !toRemove.includes(n)))
      setResult(null)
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

    await new Promise((r) => setTimeout(r, SPIN_DURATION))
    setIsSpinning(false)

    if (mode === 'spinner') {
      setResult({ type: 'single', value: winningName })
      playWin()
      fireConfetti()
      setSpinCount((c) => c + 1)
      return
    }

    const shuffled = shuffle(names)

    if (mode === 'single') {
      setResult({ type: 'single', value: shuffled[0] })
      playWin()
      fireConfetti()
    } else if (mode === 'double') {
      setResult({ type: 'list', values: shuffled.slice(0, Math.min(2, shuffled.length)) })
      playWin()
      fireConfetti()
    } else if (mode === 'many') {
      const count = Math.min(manyCount, shuffled.length)
      setResult({ type: 'list', values: shuffled.slice(0, count) })
      playWin()
      fireConfetti()
    } else if (mode === 'pair') {
      if (!pairs || !pairs.groupA?.length || !pairs.groupB?.length) return
      const sA = shuffle(pairs.groupA)
      const sB = shuffle(pairs.groupB)
      const pairList = sA.map((a, i) => [a, sB[i] ?? '—'])
      setResult({ type: 'pairs', values: pairList })
      playWin()
      fireConfetti()
    } else if (mode === 'team') {
      const count = Math.min(teamCount, shuffled.length)
      const teams = Array.from({ length: count }, () => [])
      shuffled.forEach((name, i) => teams[i % count].push(name))
      setResult({ type: 'teams', values: teams })
      playWin()
      fireConfetti()
    }

    setSpinCount((c) => c + 1)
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
    else if (result.type === 'teams') text = result.values.map((t, i) => `Tim ${i + 1}: ${t.join(', ')}`).join('\n')
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const modeLabels = {
    single: { title: 'Single Random', emoji: '🎯' },
    spinner: { title: 'Spinner Wheel', emoji: '🎡' },
    double: { title: 'Double Random', emoji: '🎲' },
    many: { title: `Many Random (${Math.min(manyCount, names.length)})`, emoji: '🌀' },
    pair: { title: 'Pair Mode', emoji: '🔗' },
    team: { title: `Team Builder (${teamCount} Tim)`, emoji: '👥' },
  }

  const handleExportPng = async () => {
    if (!result || isExporting) return
    setIsExporting(true)
    const filename = `randomizen_${mode}_${Date.now()}.png`
    await exportWithOffscreenContainer(
      () =>
        buildResultExportCard({
          mode,
          modeTitle: modeLabels[mode]?.title || mode,
          result,
          namesCount: names.length,
        }),
      filename,
      { scale: 3, backgroundColor: '#080E21' }
    )
    setIsExporting(false)
  }

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display font-extrabold text-sm sm:text-lg uppercase tracking-wide sm:tracking-widest text-white flex items-center gap-2">
            <span>{modeLabels[mode]?.emoji}</span>
            <span>{modeLabels[mode]?.title}</span>
          </h2>
          <p className="text-white/50 text-xs font-mono">Hasil randomisasi</p>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          {mode === 'spinner' && (
            <motion.button
              onClick={() => setIsMaximized(true)}
              whileTap={{ scale: 0.92 }}
              className="text-xs font-mono border border-blue-400/50 text-blue-300 hover:bg-blue-500/15 px-3 py-1.5 transition-all"
            >
              ⤢ MAXIMIZE
            </motion.button>
          )}

          {result && (result.type === 'single' || result.type === 'list') && (
            <motion.button
              onClick={deleteResult}
              whileTap={{ scale: 0.92 }}
              className="text-xs font-mono border border-red-400/50 text-red-300 hover:bg-red-500/15 px-3 py-1.5 transition-all"
            >
              🗑️ HAPUS
            </motion.button>
          )}

          {result && (
            <motion.button
              id="copy-result-btn"
              onClick={copyResult}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              whileTap={{ scale: 0.92 }}
              className="text-xs font-mono border border-white/25 hover:border-yellow-400 text-white/75 hover:text-yellow-300 px-3 py-1.5 transition-all"
            >
              {copied ? '✓ COPIED!' : '⎘ COPY'}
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
              className="text-xs font-mono font-bold border-2 border-yellow-400/70 bg-yellow-400/10 text-yellow-300 hover:bg-yellow-400/20 px-3 py-1.5 transition-all disabled:opacity-50"
            >
              {isExporting ? '⏳ EXPORTING...' : '📸 EXPORT PNG'}
            </motion.button>
          )}
        </div>
      </div>

      {/* Result Area */}
      <div className="flex-1 flex flex-col gap-3 min-h-0 overflow-y-auto pr-1">
        {/* Single mode — big slot machine */}
        {mode === 'single' && (
          <div className="relative glass border-2 border-white/20 p-4 sm:p-8 flex flex-col items-center justify-center gap-4 my-auto w-full max-w-2xl mx-auto shadow-[4px_4px_0px_rgba(27,79,255,0.45)]">
            {/* Corner accents */}
            <span className="absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t-2 border-l-2 border-yellow-400/70" />
            <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 border-t-2 border-r-2 border-yellow-400/70" />
            <span className="absolute bottom-1.5 left-1.5 w-2.5 h-2.5 border-b-2 border-l-2 border-yellow-400/70" />
            <span className="absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b-2 border-r-2 border-yellow-400/70" />

            <div className="w-full border-2 border-blue-400/50 bg-gradient-to-b from-blue-950/70 to-[#060B1A]/90 p-5 sm:p-7 text-center shadow-[inset_0_0_30px_rgba(27,79,255,0.2)]" style={{ minHeight: 96 }}>
              <SlotMachine isSpinning={isSpinning} value={result?.value} />
            </div>
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="font-mono text-xs text-yellow-300 bg-yellow-400/10 border border-yellow-400/35 px-3 py-1"
              >
                🎉 Selamat! Nama terpilih secara acak.
              </motion.div>
            )}
          </div>
        )}

        {/* Spinner mode */}
        {mode === 'spinner' && (
          <div className="glass border-2 border-white/20 p-5 sm:p-6 flex flex-col items-center justify-center gap-4 overflow-hidden my-auto w-full max-w-2xl mx-auto shadow-[4px_4px_0px_rgba(27,79,255,0.45)]">
            <div className="p-2.5 rounded-full bg-gradient-to-tr from-blue-600/30 via-cyan-400/15 to-yellow-400/30 border border-white/15">
              <SpinnerWheel names={names} rotationDeg={rotationDeg} maxSize={320} />
            </div>
            {result && !isSpinning && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.85 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className="font-display font-black text-2xl sm:text-3xl text-yellow-400 text-center mt-1 bg-yellow-400/10 border-2 border-yellow-400/50 px-5 py-2 shadow-[3px_3px_0px_#FFE600]"
              >
                🎉 {result.value} 🎉
              </motion.div>
            )}
          </div>
        )}

        {/* Double / Many mode — list cards */}
        {(mode === 'double' || mode === 'many') && (
          <div className="flex flex-col gap-2">
            {isSpinning ? (
              <div className="glass border-2 border-white/15 p-8 flex items-center justify-center">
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
              <div className="glass border-2 border-white/15 p-8 flex items-center justify-center">
                <p className="font-mono text-white/45 text-sm">— tekan RANDOMIZE —</p>
              </div>
            )}
          </div>
        )}

        {/* Pair mode */}
        {mode === 'pair' && (
          <div className="flex flex-col gap-2.5">
            {isSpinning ? (
              <div className="glass border-2 border-white/15 p-8 flex items-center justify-center">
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
                  <div className="glass-blue border border-blue-400/50 p-3 text-center">
                    <p className="text-[11px] text-blue-300/80 font-mono mb-0.5">Kelompok A</p>
                    <p className="font-bold text-white text-sm sm:text-base break-words">{a}</p>
                  </div>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: i * 0.07 + 0.15, type: 'spring', stiffness: 300 }}
                    className="font-mono text-yellow-400 font-black text-xl text-center px-1"
                  >
                    ↔
                  </motion.div>
                  <div className="glass-yellow border border-yellow-400/50 p-3 text-center">
                    <p className="text-[11px] text-yellow-300/80 font-mono mb-0.5">Kelompok B</p>
                    <p className="font-bold text-white text-sm sm:text-base break-words">{b}</p>
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="glass border-2 border-white/15 p-8 flex items-center justify-center">
                <p className="font-mono text-white/45 text-sm text-center">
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
              <div className="col-span-full glass border-2 border-white/15 p-8 flex items-center justify-center">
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
                  className={`glass border-2 p-3.5 ${i % 2 === 0 ? 'border-blue-400/45' : 'border-yellow-400/45'}`}
                >
                  <div
                    className={`font-display font-bold text-sm uppercase mb-2.5 pb-1.5 border-b border-white/10 flex justify-between items-center ${
                      i % 2 === 0 ? 'text-blue-300' : 'text-yellow-300'
                    }`}
                  >
                    <span>Tim {i + 1}</span>
                    <span className="font-mono text-[11px] text-white/50">{team.length}</span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {team.map((name, j) => (
                      <motion.div
                        key={name}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.07 + j * 0.04 }}
                        className="text-sm text-white font-medium flex items-center gap-2"
                      >
                        <span className="w-5 h-5 flex items-center justify-center bg-white/10 text-[11px] font-mono text-white/80 flex-shrink-0">
                          {j + 1}
                        </span>
                        <span className="break-words">{name}</span>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="col-span-full glass border-2 border-white/15 p-8 flex items-center justify-center">
                <p className="font-mono text-white/45 text-sm">— tekan RANDOMIZE —</p>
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
        whileHover={canRandom() && !isSpinning ? { scale: 1.015, y: -2 } : {}}
        whileTap={canRandom() && !isSpinning ? { scale: 0.985, y: 2 } : {}}
        className={`
          relative w-full py-4 font-display font-black text-lg uppercase tracking-widest
          border-3 transition-all overflow-hidden
          ${canRandom() && !isSpinning
            ? 'bg-gradient-to-r from-[#1B4FFF] to-[#2563EB] border-white text-white shadow-[5px_5px_0px_#FFE600] hover:shadow-[7px_7px_0px_#FFE600] cursor-pointer'
            : 'bg-white/5 border-white/20 text-white/35 cursor-not-allowed shadow-none'
          }
        `}
      >
        {canRandom() && !isSpinning && (
          <div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer"
            style={{ backgroundSize: '200% 100%' }}
          />
        )}
        <span className="relative z-10 flex items-center justify-center gap-2">
          {isSpinning ? (
            <>
              <motion.span animate={{ rotate: 360 }} transition={{ duration: 0.5, repeat: Infinity, ease: 'linear' }}>
                🎲
              </motion.span>
              Randomizing...
            </>
          ) : (
            <>🎲 RANDOMIZE!</>
          )}
        </span>
      </motion.button>

      {!canRandom() && !isSpinning && names.length === 0 && (
        <p className="text-center text-xs font-mono text-white/45">
          Tambah nama dulu di panel kiri!
        </p>
      )}

      {/* Maximize Overlay for Spinner */}
      <AnimatePresence>
        {mode === 'spinner' && isMaximized && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-50 bg-[#060B1A]/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 sm:p-8"
          >
            <button
              onClick={() => setIsMaximized(false)}
              className="absolute top-6 right-6 text-white/60 hover:text-white text-4xl hover:scale-110 transition-transform"
              aria-label="Tutup mode layar penuh"
            >
              ×
            </button>

            <div className="flex-1 w-full flex flex-col items-center justify-center max-w-3xl gap-5">
              <div className="hidden sm:flex w-full justify-center">
                <SpinnerWheel names={names} rotationDeg={rotationDeg} maxSize={400} />
              </div>
              <div className="sm:hidden flex w-full justify-center px-4">
                <SpinnerWheel names={names} rotationDeg={rotationDeg} maxSize={280} />
              </div>

              <div className="min-h-[72px] flex items-center justify-center w-full">
                {result && !isSpinning ? (
                  <motion.div
                    initial={{ opacity: 0, y: 16, scale: 0.7 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className="font-display font-black text-4xl sm:text-6xl text-yellow-400 text-center drop-shadow-[0_4px_4px_rgba(0,0,0,0.6)]"
                  >
                    🎉 {result.value} 🎉
                  </motion.div>
                ) : null}
              </div>

              <div className="w-full max-w-md flex flex-col gap-3 relative z-20">
                <motion.button
                  onClick={doRandom}
                  disabled={!canRandom() || isSpinning}
                  whileHover={canRandom() && !isSpinning ? { scale: 1.03 } : {}}
                  whileTap={canRandom() && !isSpinning ? { scale: 0.97 } : {}}
                  className={`
                    w-full py-4 font-display font-black text-xl uppercase tracking-widest border-4 transition-all
                    ${canRandom() && !isSpinning
                      ? 'bg-brute-blue border-white text-white shadow-[6px_6px_0px_#FFE600]'
                      : 'bg-white/5 border-white/20 text-white/35 cursor-not-allowed'
                    }
                  `}
                >
                  {isSpinning ? 'SPINNING...' : '🎲 RANDOMIZE!'}
                </motion.button>

                {result && !isSpinning && (
                  <div className="flex gap-2">
                    <button
                      onClick={handleExportPng}
                      disabled={isExporting}
                      className="flex-1 py-3 font-mono font-bold text-sm text-yellow-300 border-2 border-yellow-400/60 hover:bg-yellow-400/15 transition-all uppercase"
                    >
                      {isExporting ? '⏳ Exporting...' : '📸 Export PNG'}
                    </button>
                    <button
                      onClick={deleteResult}
                      className="flex-1 py-3 font-mono font-bold text-sm text-red-300 border-2 border-red-500/50 hover:bg-red-500/20 hover:border-red-400 transition-all uppercase"
                    >
                      🗑️ Hapus "{result.value}"
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
