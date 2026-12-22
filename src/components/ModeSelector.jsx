import { motion } from 'framer-motion'

const MODES = [
  { id: 'single', label: 'Single', emoji: '🎯', desc: 'Pilih 1 nama' },
  { id: 'spinner', label: 'Spinner', emoji: '🎡', desc: 'Roda putar' },
  { id: 'double', label: 'Double', emoji: '🎲', desc: 'Pilih 2 nama' },
  { id: 'many', label: 'Many', emoji: '🌀', desc: 'Pilih N nama' },
  { id: 'queue', label: 'Urutan', emoji: '📋', desc: 'Acak semua 1-N' },
  { id: 'pair', label: 'Pair', emoji: '🔗', desc: 'Pasangan 1v1' },
  { id: 'team', label: 'Team', emoji: '👥', desc: 'Bagi N tim' },
  { id: 'tournament', label: 'Turnamen', emoji: '🏆', desc: 'Bracket gugur' },
]

export default function ModeSelector({ activeMode, onSelect }) {
  return (
    <nav
      aria-label="Pilih mode randomizer"
      className="flex overflow-x-auto pb-2.5 gap-2.5 sm:grid sm:grid-cols-4 lg:grid-cols-8 sm:overflow-visible sm:pb-0"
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
              rounded-2xl border-2 border-slate-900 transition-all duration-150 group overflow-hidden
              ${isActive
                ? 'bg-[#FFE600] text-slate-900 shadow-[4px_4px_0px_#0F172A]'
                : 'bg-white/75 backdrop-blur-xl text-slate-900 hover:bg-white shadow-[3px_3px_0px_#1B4FFF]'
              }
            `}
          >
            <span
              className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg flex-shrink-0 border-2 border-slate-900 transition-colors ${
                isActive
                  ? 'bg-[#1B4FFF] text-white'
                  : 'bg-blue-50 group-hover:bg-[#FFE600]'
              }`}
            >
              {mode.emoji}
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-display font-extrabold text-xs sm:text-sm tracking-tight truncate text-slate-900">
                {mode.label}
              </div>
              <div className={`text-[11px] font-mono truncate ${isActive ? 'text-slate-800 font-semibold' : 'text-slate-500'}`}>
                {mode.desc}
              </div>
            </div>
          </motion.button>
        )
      })}
    </nav>
  )
}
