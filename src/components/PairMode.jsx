import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'

export default function PairMode({ names, pairs, onPairsChange }) {
  const [dragOver, setDragOver] = useState(null)

  const addToPairGroup = (group, name) => {
    const other = group === 'A' ? 'B' : 'A'
    const key = group === 'A' ? 'groupA' : 'groupB'
    const otherKey = other === 'A' ? 'groupA' : 'groupB'

    // Remove from other group if there
    const newOther = (pairs[otherKey] || []).filter(n => n !== name)
    const newGroup = [...new Set([...(pairs[key] || []), name])]

    onPairsChange({ ...pairs, [key]: newGroup, [otherKey]: newOther })
  }

  const removeFromGroup = (group, name) => {
    const key = group === 'A' ? 'groupA' : 'groupB'
    onPairsChange({ ...pairs, [key]: (pairs[key] || []).filter(n => n !== name) })
  }

  const unassigned = names.filter(
    n => !(pairs.groupA || []).includes(n) && !(pairs.groupB || []).includes(n)
  )

  const groupColors = {
    A: { border: 'border-slate-900', bg: 'bg-blue-100/80 shadow-[3px_3px_0px_#1B4FFF]', text: 'text-[#1B4FFF]' },
    B: { border: 'border-slate-900', bg: 'bg-yellow-100/85 shadow-[3px_3px_0px_#FFE600]', text: 'text-slate-900' },
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 mb-1">
        <span className="font-display font-extrabold text-sm text-slate-900 tracking-tight">Setup Pasangan</span>
        <div className="flex-1 h-0.5 bg-slate-900/10" />
      </div>

      {/* Group A & B */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {['A', 'B'].map(group => {
          const key = group === 'A' ? 'groupA' : 'groupB'
          const members = pairs[key] || []
          const c = groupColors[group]
          return (
            <div
              key={group}
              onDragOver={e => { e.preventDefault(); setDragOver(group) }}
              onDragLeave={() => setDragOver(null)}
              onDrop={e => {
                e.preventDefault()
                const name = e.dataTransfer.getData('text/plain')
                addToPairGroup(group, name)
                setDragOver(null)
              }}
              className={`
                rounded-2xl border-2 ${c.border} ${c.bg} p-3.5 min-h-[120px] transition-all
                ${dragOver === group ? 'scale-[1.02] ring-2 ring-[#1B4FFF]' : ''}
              `}
            >
              <div className={`font-display font-extrabold text-sm tracking-tight mb-2 ${c.text}`}>
                Kelompok {group}
                <span className="text-slate-500 font-mono font-normal text-xs ml-2">({members.length})</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <AnimatePresence>
                  {members.map(name => (
                    <motion.div
                      key={name}
                      layout
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                      className="flex items-center gap-1.5 text-xs font-sans font-semibold bg-white border-2 border-slate-900 rounded-full px-2.5 py-0.5 shadow-[1.5px_1.5px_0px_#0F172A]"
                    >
                      <span className="text-slate-900">{name}</span>
                      <button
                        onClick={() => removeFromGroup(group, name)}
                        className="text-slate-400 hover:text-rose-600 text-xs font-bold"
                      >×</button>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {members.length === 0 && (
                  <p className="text-slate-500 text-xs font-mono italic">
                    Drag nama ke sini atau klik A / B
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Unassigned names */}
      {unassigned.length > 0 && (
        <div className="border-t-2 border-slate-900/10 pt-3">
          <p className="text-slate-600 text-xs font-mono font-semibold mb-2">Nama belum ditetapkan — klik untuk masukkan kelompok:</p>
          <div className="flex flex-wrap gap-1.5">
            {unassigned.map(name => (
              <motion.div
                key={name}
                draggable
                onDragStart={e => e.dataTransfer.setData('text/plain', name)}
                layout
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="cursor-grab active:cursor-grabbing"
              >
                <div className="group flex items-center rounded-full border-2 border-slate-900 bg-white text-slate-900 text-xs font-sans font-semibold px-2.5 py-1 gap-1.5 shadow-[2px_2px_0px_#1B4FFF]">
                  <span>{name}</span>
                  <div className="flex gap-1 ml-0.5">
                    <button
                      onClick={() => addToPairGroup('A', name)}
                      className="text-white bg-[#1B4FFF] hover:bg-blue-700 border border-slate-900 rounded-full px-1.5 py-0.5 transition-all text-[10px] font-bold"
                      title="Masukkan ke Kelompok A"
                    >A</button>
                    <button
                      onClick={() => addToPairGroup('B', name)}
                      className="text-slate-900 bg-[#FFE600] hover:bg-yellow-300 border border-slate-900 rounded-full px-1.5 py-0.5 transition-all text-[10px] font-bold"
                      title="Masukkan ke Kelompok B"
                    >B</button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Auto assign button */}
      {names.length > 0 && (
        <motion.button
          id="auto-assign-pair-btn"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            const half = Math.ceil(names.length / 2)
            onPairsChange({
              groupA: names.slice(0, half),
              groupB: names.slice(half),
            })
          }}
          className="brute-btn bg-[#FFE600] text-slate-900 text-xs py-2"
        >
          ⚡ AUTO SPLIT (Bagi rata ke A &amp; B)
        </motion.button>
      )}
    </div>
  )
}
