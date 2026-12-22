import { motion, AnimatePresence } from 'framer-motion'
import { useState, useRef } from 'react'
import { useStore } from '../store'
import OnigiriMascot from './OnigiriMascot'

const SAMPLE_NAMES = ['Andi', 'Budi', 'Citra', 'Dewi', 'Eka', 'Fajar', 'Gita', 'Hadi']

export default function NameInput({ names, onNamesChange }) {
  const { presets, savePreset, deletePreset, showToast } = useStore()
  const [inputVal, setInputVal] = useState('')
  const [isFocused, setIsFocused] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [isSavingPreset, setIsSavingPreset] = useState(false)
  const [presetDraft, setPresetDraft] = useState('')
  const inputRef = useRef(null)
  const fileInputRef = useRef(null)

  const handleSavePreset = () => {
    const trimmed = presetDraft.trim()
    if (!trimmed || names.length === 0) return
    savePreset(trimmed, names)
    showToast(`💾 Preset "${trimmed}" (${names.length} nama) disimpan!`, 'success')
    setPresetDraft('')
    setIsSavingPreset(false)
  }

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
    showFeedback('🍙 8 nama contoh dimuat!')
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

  const handleFileImport = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const content = String(ev.target?.result || '')
      const before = names.length
      const parsed = content
        .split(/[\r\n,;]+/)
        .map((n) => n.trim())
        .filter((n) => n.length > 0)
      const uniqueNew = []
      for (const n of parsed) {
        if (!names.includes(n) && !uniqueNew.includes(n)) uniqueNew.push(n)
      }
      if (uniqueNew.length > 0) {
        onNamesChange([...names, ...uniqueNew])
        showToast(`📂 +${uniqueNew.length} nama diimpor (total ${before + uniqueNew.length})`, 'success')
      } else {
        showToast('Tidak ada nama baru yang ditemukan di file', 'info')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <div className="flex flex-col gap-3 h-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="font-display font-extrabold text-sm sm:text-base tracking-tight text-slate-900 truncate">
            Daftar Nama
          </h2>
          <p className="text-slate-600 text-xs font-mono truncate">
            {names.length} nama terdaftar
          </p>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.csv"
            onChange={handleFileImport}
            className="hidden"
          />
          <motion.button
            onClick={() => fileInputRef.current?.click()}
            whileTap={{ scale: 0.94 }}
            title="Import nama dari file .txt atau .csv"
            className="text-[11px] font-mono font-bold text-slate-900 bg-white border-2 border-slate-900 hover:bg-blue-50 rounded-full px-2.5 py-1 shadow-[2px_2px_0px_#1B4FFF] transition-all whitespace-nowrap flex-shrink-0"
          >
            📂 .TXT
          </motion.button>
          {names.length > 1 && (
            <motion.button
              onClick={sortAlpha}
              whileTap={{ scale: 0.94 }}
              title="Urutkan A-Z"
              className="text-[11px] font-mono font-bold text-slate-900 bg-white border-2 border-slate-900 hover:bg-[#FFE600] rounded-full px-2.5 py-1 shadow-[2px_2px_0px_#1B4FFF] transition-all whitespace-nowrap flex-shrink-0"
            >
              A-Z
            </motion.button>
          )}
          {names.length > 0 && (
            <motion.button
              onClick={clearAll}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.94 }}
              className="text-[11px] font-mono font-bold text-rose-700 bg-rose-100 border-2 border-slate-900 hover:bg-rose-200 rounded-full px-2.5 py-1 shadow-[2px_2px_0px_#0F172A] transition-all whitespace-nowrap flex-shrink-0"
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
            boxShadow: isFocused ? '4px 4px 0px #1B4FFF' : '3px 3px 0px #0F172A',
          }}
          className="flex flex-col gap-2 p-2.5 rounded-2xl border-2 border-slate-900 bg-white/90 transition-all"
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
            className="w-full px-2 py-1 text-sm bg-transparent text-slate-900 placeholder-slate-400 resize-none outline-none font-sans font-medium"
          />
          <div className="flex justify-between items-center gap-2 pl-2">
            <p className="text-slate-500 text-[10px] font-mono leading-tight">
              Enter: Tambah<span className="hidden sm:inline"> · Shift+Enter: Baris baru</span>
            </p>
            <motion.button
              id="add-name-btn"
              onClick={() => inputVal.trim() && addNames(inputVal)}
              whileTap={{ scale: 0.92 }}
              className="brute-btn bg-[#1B4FFF] text-white px-4 py-1.5 text-xs whitespace-nowrap flex-shrink-0"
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
              className="font-mono text-[11px] text-[#1B4FFF] font-bold mt-1.5"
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
            className="flex flex-col items-center justify-center h-full gap-3 py-5 text-slate-600"
          >
            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
              className="w-14 h-14"
            >
              <OnigiriMascot className="w-full h-full" mood="happy" />
            </motion.div>
            <p className="font-mono text-xs text-center leading-relaxed">
              Belum ada nama nih!<br />Ketik di atas atau muat contoh:
            </p>
            <motion.button
              onClick={loadSample}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              className="brute-btn bg-[#FFE600] text-slate-900 text-xs px-4 py-1.5"
            >
              🍙 Muat 8 Nama Contoh
            </motion.button>
          </motion.div>
        ) : (
          <div className="flex flex-wrap gap-1.5 content-start">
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
                  <span className="text-[#1B4FFF] font-mono text-[11px] font-bold">{i + 1}.</span>
                  <span className="font-semibold text-slate-900">{name}</span>
                  <button
                    onClick={() => removeName(name)}
                    className="text-slate-400 hover:text-rose-600 transition-colors ml-0.5 leading-none font-bold"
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

      {/* Count badge & Presets */}
      <div className="border-t-2 border-slate-900/10 pt-2.5 flex flex-col gap-2">
        {(presets.length > 0 || names.length > 0) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {presets.map((p) => (
              <div
                key={p.id}
                className="inline-flex items-center gap-1 bg-blue-50 border border-slate-900 rounded-full px-2.5 py-0.5 text-[11px] font-mono font-bold text-slate-900"
              >
                <button
                  onClick={() => {
                    onNamesChange([...p.names])
                    showToast(`📋 Preset "${p.name}" dimuat (${p.names.length} nama)`, 'info')
                  }}
                  className="hover:text-[#1B4FFF] transition-colors"
                  title={`Muat ${p.names.length} nama`}
                >
                  📁 {p.name} ({p.names.length})
                </button>
                <button
                  onClick={() => deletePreset(p.id)}
                  className="text-slate-400 hover:text-rose-600 ml-0.5"
                  aria-label={`Hapus preset ${p.name}`}
                >
                  ×
                </button>
              </div>
            ))}

            {names.length > 0 && !isSavingPreset && (
              <button
                onClick={() => setIsSavingPreset(true)}
                className="inline-flex items-center gap-1 bg-[#FFE600] border border-slate-900 rounded-full px-2.5 py-0.5 text-[11px] font-mono font-bold text-slate-900 hover:bg-yellow-300"
              >
                💾 Simpan Preset
              </button>
            )}
          </div>
        )}

        {isSavingPreset && (
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={presetDraft}
              onChange={(e) => setPresetDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSavePreset()
                if (e.key === 'Escape') setIsSavingPreset(false)
              }}
              placeholder="Nama preset (mis. Futsal)..."
              maxLength={24}
              autoFocus
              className="brute-input flex-1 px-2.5 py-1 text-xs font-semibold"
            />
            <button
              onClick={handleSavePreset}
              className="brute-btn bg-[#1B4FFF] text-white px-3 py-1 text-[11px]"
            >
              Simpan
            </button>
            <button
              onClick={() => setIsSavingPreset(false)}
              className="font-mono text-xs text-slate-500 hover:text-slate-900 px-1.5"
            >
              ✕
            </button>
          </div>
        )}

        {names.length > 0 && (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-[#1B4FFF] border border-slate-900 animate-pulse" />
              <span className="font-mono text-xs text-slate-700 font-bold">
                {names.length} nama siap dirandom
              </span>
            </div>
            <button
              onClick={loadSample}
              className="font-mono font-bold text-[11px] text-[#1B4FFF] hover:underline transition-colors"
              title="Tambahkan nama contoh"
            >
              + Contoh
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
