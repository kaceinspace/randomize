import { motion } from 'framer-motion'

export default function TeamBuilderConfig({ teamCount, max, onChange }) {
  const safeMax = Math.max(2, Math.min(max, 10))
  const safeCount = Math.min(Math.max(2, teamCount), safeMax)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="font-display font-extrabold text-sm text-slate-900 tracking-tight">
          Jumlah Tim
        </span>
        <motion.div
          key={safeCount}
          initial={{ scale: 1.25 }}
          animate={{ scale: 1 }}
          className="font-mono font-black text-2xl text-[#1B4FFF]"
        >
          {safeCount}
        </motion.div>
      </div>

      {/* Slider */}
      <div className="relative">
        <input
          id="team-count-slider"
          type="range"
          min={2}
          max={safeMax}
          value={safeCount}
          onChange={e => onChange(Number(e.target.value))}
          className="w-full appearance-none cursor-pointer"
          style={{
            background: `linear-gradient(to right, #1B4FFF 0%, #1B4FFF ${((safeCount - 2) / (safeMax - 2)) * 100}%, rgba(255, 255, 255, 0.9) ${((safeCount - 2) / (safeMax - 2)) * 100}%, rgba(255, 255, 255, 0.9) 100%)`,
          }}
        />
        <div className="flex justify-between mt-1.5">
          <span className="font-mono text-xs text-slate-500 font-bold">2</span>
          <span className="font-mono text-xs text-slate-500 font-bold">{safeMax} tim</span>
        </div>
      </div>

      {/* Quick select */}
      <div className="flex gap-1.5 flex-wrap">
        {[2, 3, 4, 5, 6, 8, 10].filter(v => v <= safeMax).map(v => (
          <motion.button
            key={v}
            onClick={() => onChange(v)}
            whileTap={{ scale: 0.92 }}
            className={`
              font-mono font-bold text-xs px-3.5 py-1 rounded-full border-2 border-slate-900 transition-all
              ${safeCount === v
                ? 'bg-[#FFE600] text-slate-900 shadow-[2px_2px_0px_#0F172A]'
                : 'bg-white text-slate-700 hover:bg-blue-50'
              }
            `}
          >
            {v} Tim
          </motion.button>
        ))}
      </div>

      {/* Preview of team sizes */}
      {max > 0 && (
        <div className="bg-white/75 border-2 border-slate-900 rounded-2xl p-3 shadow-[3px_3px_0px_#1B4FFF]">
          <p className="font-mono text-xs text-slate-600 font-bold mb-2">Preview distribusi:</p>
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: safeCount }, (_, i) => {
              const baseSize = Math.floor(max / safeCount)
              const extra = i < (max % safeCount) ? 1 : 0
              const size = baseSize + extra
              return (
                <div
                  key={i}
                  className={`text-xs font-mono font-bold px-2.5 py-1 rounded-full border-2 border-slate-900 ${
                    i % 2 === 0
                      ? 'bg-blue-100 text-slate-900'
                      : 'bg-[#FFE600] text-slate-900'
                  }`}
                >
                  Tim {i + 1}: {size}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
