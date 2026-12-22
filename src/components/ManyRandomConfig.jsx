import { motion } from 'framer-motion'

export default function ManyRandomConfig({ count, max, onChange }) {
  const safeMax = Math.max(2, max)
  const safeCount = Math.min(Math.max(1, count), safeMax)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="font-display font-extrabold text-sm text-slate-900 tracking-tight">
          Jumlah Nama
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
          id="many-count-slider"
          type="range"
          min={1}
          max={safeMax}
          value={safeCount}
          onChange={e => onChange(Number(e.target.value))}
          className="w-full appearance-none cursor-pointer"
          style={{
            background: `linear-gradient(to right, #1B4FFF 0%, #1B4FFF ${((safeCount - 1) / (safeMax - 1)) * 100}%, rgba(255, 255, 255, 0.9) ${((safeCount - 1) / (safeMax - 1)) * 100}%, rgba(255, 255, 255, 0.9) 100%)`,
          }}
        />
        <div className="flex justify-between mt-1.5">
          <span className="font-mono text-xs text-slate-500 font-bold">1</span>
          <span className="font-mono text-xs text-slate-500 font-bold">{safeMax}</span>
        </div>
      </div>

      {/* Quick select buttons + direct input */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex gap-1.5 flex-wrap">
          {[2, 3, 5, 10].filter(v => v <= safeMax).map(v => (
            <motion.button
              key={v}
              onClick={() => onChange(v)}
              whileTap={{ scale: 0.92 }}
              className={`
                font-mono text-xs font-bold px-3 py-1 rounded-full border-2 border-slate-900 transition-all
                ${safeCount === v
                  ? 'bg-[#FFE600] text-slate-900 shadow-[2px_2px_0px_#0F172A]'
                  : 'bg-white text-slate-700 hover:bg-blue-50'
                }
              `}
            >
              {v}
            </motion.button>
          ))}
          <motion.button
            onClick={() => onChange(safeMax)}
            whileTap={{ scale: 0.92 }}
            className={`
              font-mono text-xs font-bold px-3 py-1 rounded-full border-2 border-slate-900 transition-all
              ${safeCount === safeMax
                ? 'bg-[#FFE600] text-slate-900 shadow-[2px_2px_0px_#0F172A]'
                : 'bg-white text-slate-700 hover:bg-blue-50'
              }
            `}
          >
            ALL ({safeMax})
          </motion.button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-600 font-mono text-xs font-semibold">Atau ketik:</span>
          <input
            id="many-count-input"
            type="number"
            min={1}
            max={safeMax}
            value={safeCount}
            onChange={e => {
              const v = Math.min(Math.max(1, Number(e.target.value)), safeMax)
              onChange(v)
            }}
            className="brute-input w-20 px-2.5 py-1 text-sm text-center font-mono font-bold"
          />
        </div>
      </div>
    </div>
  )
}
