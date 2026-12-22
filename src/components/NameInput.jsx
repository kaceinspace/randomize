import { motion, AnimatePresence } from 'framer-motion'
import { useState, useRef } from 'react'

const SAMPLE_NAMES = ['Andi', 'Budi', 'Citra', 'Dewi', 'Eka', 'Fajar', 'Gita', 'Hadi']

export default function NameInput({ names, onNamesChange }) {
  const [inputVal, setInputVal] = useState('')
  const [isFocused, setIsFocused] = useState(false)
  const [feedback, setFeedback] = useState('')
  const inputRef = useRef(null)

  const showFeedback = (msg) => {
    setFeedback(msg)
    setTimeout(() => setFeedback(''), 2200)
  }

  const addNames = (raw) => {
    const parsed = raw
      .split(/[\n,;]+/)
      .map((n) => n.trim())
      .filter((n) => n.length > 0)
    const uniqueNew = []
    let skipped = 0
    for (const n of parsed) {
      if (!names.includes(n) && !uniqueNew.includes(n)) {
        uniqueNew.push(n)
      } else {
        skipped++
      }
    }
    if (uniqueNew.length > 0) {
      onNamesChange([...names, ...uniqueNew])
      if (skipped > 0) {
        showFeedback(`+${uniqueNew.length} ditambah (${skipped} duplikat dilewati)`)
      }
    } else if (skipped > 0) {
      showFeedback('Semua nama sudah ada di daftar')
    }
    setInputVal('')
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (inputVal.trim()) addNames(inputVal)
    }
  }

  const removeName = (name) => {
    onNamesChange(names.filter((n) => n !== name))
  }

  const clearAll = () => onNamesChange([])

  const loadSample = () => {
    const merged = [...names]
    for (const s of SAMPLE_NAMES) {
      if (!merged.includes(s)) merged.push(s)
    }
    onNamesChange(merged)
    showFeedback('8 nama contoh dimuat!')
  }

  const sortAlpha = () => {
    onNamesChange([...names].sort((a, b) => a.localeCompare(b, 'id')))
  }

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text')
    if (pasted.includes('\n') || pasted.includes(',') || pasted.includes(';')) {
      e.preventDefault()
      addNames(pasted)
    }
  }

  return (
    <div className="flex flex-col gap-3 h-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h2 className="font-display font-extrabold text-sm uppercase tracking-normal text-white truncate">
                Daftar Nama
              </h2>
                <p className="text-white/55 text-xs font-mono truncate">
                  {names.length} nama terdaftar
                </p>
            </div>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {names.length > 1 && (
                <motion.button
                  onClick={sortAlpha}
                  whileTap={{ scale: 0.94 }}
                  title="Urutkan A-Z"
                  className="text-[11px] font-mono text-white/60 hover:text-blue-300 border border-white/20 hover:border-blue-400 px-2 py-1 transition-all whitespace-nowrap flex-shrink-0"
                >
                  A-Z
                </motion.button>
              )}
              {names.length > 0 && (
                <motion.button
                  onClick={clearAll}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.94 }}
                  className="text-[11px] font-mono text-red-300/85 hover:text-red-300 border border-red-400/35 hover:border-red-400 px-2 py-1 transition-all whitespace-nowrap flex-shrink-0"
                >
                  CLEAR
                </motion.button>
              )}
            </div>
        </div>

        {/* Input */}
        <div className="relative">
          <motion.div
            animate={{
              boxShadow: isFocused ? '4px 4px 0px #1B4FFF' : '4px 4px 0px rgba(255,255,255,0.1)',
              borderColor: isFocused ? '#1B4FFF' : 'rgba(255,255,255,0.2)',
            }}
            className="flex flex-col gap-2 p-2 border-2 bg-white/5 transition-all"
          >
            <textarea
              ref={inputRef}
              id="name-input-field"
              rows="2"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder="Ketik atau paste nama...&#10;(pisahkan dengan Enter atau koma)"
              className="w-full px-2 py-1 text-sm bg-transparent text-white placeholder-white/40 resize-none outline-none font-sans"
            />
            <div className="flex justify-between items-center gap-2 pl-2">
              <p className="text-white/45 text-[10px] font-mono leading-tight">
                Enter: Tambah<span className="hidden sm:inline"> · Shift+Enter: Baris baru</span>
              </p>
              <motion.button
                id="add-name-btn"
                onClick={() => inputVal.trim() && addNames(inputVal)}
                whileTap={{ scale: 0.92 }}
                className="brute-btn bg-brute-blue text-white px-4 py-1.5 text-xs whitespace-nowrap flex-shrink-0"
              >
                + ADD
              </motion.button>
            </div>
          </motion.div>
          <AnimatePresence>
            {feedback && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="font-mono text-[11px] text-yellow-300 mt-1.5"
              >
                {feedback}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* Name Tags */}
        <div className="flex-1 overflow-y-auto pr-1 min-h-[110px] max-h-[190px] lg:max-h-none">
          {names.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center h-full gap-3 py-6 text-white/45"
            >
              <span className="text-4xl">📝</span>
              <p className="font-mono text-xs text-center leading-relaxed">
                Belum ada nama.<br />Ketik di atas atau muat contoh!
              </p>
              <motion.button
                onClick={loadSample}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                className="font-mono text-xs border-2 border-yellow-400/50 text-yellow-300 hover:bg-yellow-400/15 px-3 py-1.5 transition-all"
              >
                ⚡ Muat 8 Nama Contoh
              </motion.button>
            </motion.div>
          ) : (
            <div className="flex flex-wrap gap-2 content-start">
              <AnimatePresence>
                {names.map((name, i) => (
                  <motion.div
                    key={name}
                    layout
                    initial={{ opacity: 0, scale: 0.6, y: -8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.6, x: 16 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                    className="name-tag group"
                  >
                    <span className="text-white/60 font-mono text-xs">{i + 1}.</span>
                    <span className="font-medium text-white">{name}</span>
                    <button
                      onClick={() => removeName(name)}
                      className="text-white/45 hover:text-red-400 transition-colors ml-1 leading-none font-bold"
                      aria-label={`Hapus ${name}`}
                    >
                      ×
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Count badge */}
        {names.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="border-t border-white/10 pt-2 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
              <span className="font-mono text-xs text-white/60">
                {names.length} nama siap dirandom
              </span>
            </div>
            <button
              onClick={loadSample}
              className="font-mono text-[11px] text-white/45 hover:text-yellow-300 transition-colors"
              title="Tambahkan nama contoh"
            >
              + Contoh
            </button>
          </motion.div>
        )}
      </div>
      )
}
