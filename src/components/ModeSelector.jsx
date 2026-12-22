import { motion } from 'framer-motion'

const MODES = [
  { id: 'single', label: 'Single', emoji: '🎯', desc: 'Pilih 1 nama' },
  { id: 'spinner', label: 'Spinner', emoji: '🎡', desc: 'Roda putar' },
  { id: 'double', label: 'Double', emoji: '🎲', desc: 'Pilih 2 nama' },
  { id: 'many', label: 'Many', emoji: '🌀', desc: 'Pilih N nama' },
  { id: 'pair', label: 'Pair', emoji: '🔗', desc: 'Pasangan 1v1' },
  { id: 'team', label: 'Team', emoji: '👥', desc: 'Bagi N tim' },
  { id: 'tournament', label: 'Turnamen', emoji: '🏆', desc: 'Bracket gugur' },
]

export default function ModeSelector({ activeMode, onSelect }) {
  return (
    <nav
      aria-label="Pilih mode randomizer"
      className="flex overflow-x-auto pb-2 gap-2.5 sm:grid sm:grid-cols-4 lg:grid-cols-7 sm:overflow-visible sm:pb-0"
      style={{ WebkitOverflowScrolling: 'touch' }}
    >
      {MODES.map((mode) => {
        const isActive = activeMode === mode.id
        return (
          <motion.button
            key={mode.id}
            id={`mode-btn-${mode.id}`}
            onClick={() => onSelect(mode.id)}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            className={`
              relative flex-shrink-0 min-w-[146px] sm:min-w-0 flex items-center gap-2.5 px-3 py-2.5 text-left
              border-2 transition-all duration-150 group overflow-hidden
              ${isActive
                ? 'border-yellow-400 bg-gradient-to-br from-yellow-400/20 via-yellow-400/10 to-blue-600/15 shadow-[4px_4px_0px_#FFE600]'
                : 'border-white/15 bg-[#0B132B]/75 hover:border-blue-400/60 hover:bg-[#101C40]/85 hover:shadow-[3px_3px_0px_#1B4FFF]'
              }
            `}
          >
            {isActive && (
              <motion.div
                layoutId="mode-active-bar"
                className="absolute left-0 top-0 bottom-0 w-1.5 bg-yellow-400"
                transition={{ type: 'spring', stiffness: 350, damping: 28 }}
              />
            )}

            <span
              className={`w-9 h-9 flex items-center justify-center border text-lg flex-shrink-0 transition-colors ${
                isActive
                  ? 'bg-yellow-400/20 border-yellow-400/60'
                  : 'bg-white/[0.04] border-white/15 group-hover:border-blue-400/40'
              }`}
            >
              {mode.emoji}
            </span>
            <div className="min-w-0 flex-1">
              <div
                className={`font-display font-bold text-xs sm:text-sm uppercase tracking-wide truncate ${
                  isActive ? 'text-yellow-300' : 'text-white group-hover:text-blue-200'
                }`}
              >
                {mode.label}
              </div>
              <div className="text-white/55 text-[11px] font-mono truncate">{mode.desc}</div>
            </div>
          </motion.button>
        )
      })}
    </nav>
  )
}
