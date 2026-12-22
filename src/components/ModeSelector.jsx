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
    <nav aria-label="Pilih mode randomizer" className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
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
              relative flex items-center gap-2.5 px-3 py-2.5 text-left
              border-2 transition-all duration-150 group
              ${isActive
                ? 'border-yellow-400 bg-yellow-400/15 shadow-[4px_4px_0px_#FFE600]'
                : 'border-white/15 bg-white/[0.04] hover:border-white/40 hover:bg-white/[0.07] hover:shadow-[3px_3px_0px_rgba(27,79,255,0.6)]'
              }
            `}
          >
            {isActive && (
              <motion.div
                layoutId="mode-active-bar"
                className="absolute left-0 top-0 bottom-0 w-1 bg-yellow-400"
                transition={{ type: 'spring', stiffness: 350, damping: 28 }}
              />
            )}

            <span className="text-xl flex-shrink-0 pl-0.5">{mode.emoji}</span>
            <div className="min-w-0 flex-1">
              <div
                className={`font-display font-bold text-xs sm:text-sm uppercase tracking-wide truncate ${
                  isActive ? 'text-yellow-300' : 'text-white group-hover:text-blue-300'
                }`}
              >
                {mode.label}
              </div>
              <div className="text-white/50 text-[11px] font-mono truncate">{mode.desc}</div>
            </div>
          </motion.button>
        )
      })}
    </nav>
  )
}
