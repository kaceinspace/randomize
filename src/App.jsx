import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from './store'
import NameInput from './components/NameInput'
import ModeSelector from './components/ModeSelector'
import ResultDisplay from './components/ResultDisplay'
import PairMode from './components/PairMode'
import ManyRandomConfig from './components/ManyRandomConfig'
import TeamBuilderConfig from './components/TeamBuilderConfig'
import TournamentMode from './components/TournamentMode'

const FLOATING_PARTICLES = Array.from({ length: 10 }, (_, i) => ({
  id: i,
  x: (i * 17 + 7) % 95,
  y: (i * 23 + 11) % 90,
  size: (i % 3) + 3,
  duration: 5 + (i % 4) * 1.5,
  delay: i * 0.4,
  shape: i % 3 === 0 ? '◆' : i % 3 === 1 ? '●' : '▲',
}))

export default function App() {
  const {
    names, setNames,
    activeMode, setActiveMode,
    manyCount, setManyCount,
    teamCount, setTeamCount,
    pairs, setPairs,
    isMuted, toggleMuted,
  } = useStore()

  const modeName = {
    single: 'Single Random',
    spinner: 'Spinner Wheel',
    double: 'Double Random',
    many: 'Many Random',
    pair: 'Pair Mode',
    team: 'Team Builder',
    tournament: 'Turnamen Bracket',
  }

  const isTournament = activeMode === 'tournament'
  const [isNamesCollapsed, setIsNamesCollapsed] = useState(false)

  return (
    <div className="min-h-screen grid-bg noise-overlay relative overflow-x-hidden">
      {/* Ambient blobs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-blue-700/20 blur-[120px]" />
        <div className="absolute -bottom-40 -right-40 w-[500px] h-[500px] rounded-full bg-blue-900/20 blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] rounded-full bg-yellow-500/5 blur-[100px]" />
      </div>

      {/* Floating particles */}
      {FLOATING_PARTICLES.map((p) => (
        <motion.div
          key={p.id}
          className="fixed pointer-events-none select-none font-mono text-white/[0.05]"
          style={{ left: `${p.x}%`, top: `${p.y}%`, fontSize: p.size * 3 }}
          animate={{ y: [0, -18, 0], opacity: [0.03, 0.07, 0.03] }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: 'easeInOut' }}
        >
          {p.shape}
        </motion.div>
      ))}

      {/* Main Container */}
      <div className="relative z-10 max-w-[1560px] mx-auto p-3 sm:p-5 md:p-6 min-h-screen flex flex-col gap-4">
        {/* ===== HEADER ===== */}
        <motion.header
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, type: 'spring' }}
        >
          <div className="relative glass border-2 border-white/20 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-[4px_4px_0px_#1B4FFF] sm:shadow-[6px_6px_0px_#1B4FFF] overflow-hidden">
            {/* Top accent bar */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#1B4FFF] via-[#00C2FF] to-[#FFE600]" />

            <div className="flex items-center gap-3.5 pt-0.5">
              <motion.div
                whileHover={{ rotate: 18, scale: 1.05 }}
                animate={{ rotate: [0, 6, -6, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center bg-brute-blue border-2 border-white shadow-[3px_3px_0px_#FFE600] text-2xl sm:text-3xl select-none flex-shrink-0"
              >
                🎲
              </motion.div>
              <div>
                <h1 className="font-display font-black text-xl sm:text-2xl md:text-3xl tracking-tight leading-none flex items-center gap-1.5">
                  <span>
                    <span className="text-white">Rando</span>
                    <span className="text-yellow-400">Mizen</span>
                  </span>
                  <span className="hidden sm:inline-block font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 bg-yellow-400/15 border border-yellow-400/40 text-yellow-300 align-middle">
                    PRO
                  </span>
                </h1>
                <p className="font-mono text-[10px] sm:text-[11px] text-white/55 uppercase tracking-widest mt-1">
                  Name Randomizer &amp; Bracket Studio
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex items-center gap-2 glass border border-white/15 px-3 py-1.5">
                <div className={`w-2 h-2 rounded-full ${names.length > 0 ? 'bg-green-400 animate-pulse' : 'bg-white/30'}`} />
                <span className="font-mono text-xs text-white/80 font-medium">
                  {names.length} nama
                </span>
              </div>

              <div className="hidden sm:flex glass border border-blue-400/30 bg-blue-500/10 px-3 py-1.5">
                <span className="font-mono text-xs text-blue-300 font-bold uppercase tracking-wide">
                  {modeName[activeMode]}
                </span>
              </div>

              <motion.button
                onClick={toggleMuted}
                whileTap={{ scale: 0.92 }}
                title={isMuted ? 'Nyalakan suara efek' : 'Matikan suara efek'}
                aria-label={isMuted ? 'Nyalakan suara efek' : 'Matikan suara efek'}
                className={`glass border px-3 py-1.5 font-mono text-xs transition-all flex items-center gap-1.5 ${
                  isMuted
                    ? 'border-red-400/40 text-red-300 hover:border-red-400'
                    : 'border-white/15 text-white/75 hover:border-yellow-400 hover:text-yellow-300'
                }`}
              >
                <span>{isMuted ? '🔇' : '🔊'}</span>
                <span className="hidden md:inline">{isMuted ? 'Muted' : 'Sound'}</span>
              </motion.button>
            </div>
          </div>
        </motion.header>

        {/* ===== TOP MODE DOCK ===== */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.35 }}
        >
          <ModeSelector activeMode={activeMode} onSelect={setActiveMode} />
        </motion.div>

        {/* ===== MAIN 2-COLUMN WORKSPACE ===== */}
        <div
          className={`flex-1 grid grid-cols-1 gap-4 min-h-0 items-start ${
            isTournament ? 'lg:grid-cols-[280px_1fr]' : 'lg:grid-cols-[330px_1fr]'
          }`}
        >
          {/* ===== LEFT PANEL — Name Input ===== */}
          <motion.aside
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.12, type: 'spring', stiffness: 160 }}
            className="glass border-2 border-white/15 p-3.5 sm:p-4 flex flex-col shadow-[4px_4px_0px_#1B4FFF] sm:shadow-[5px_5px_0px_#1B4FFF] min-w-0 w-full lg:sticky lg:top-5 lg:h-[calc(100vh-205px)] lg:min-h-[480px]"
          >
            <div className={`flex items-center justify-between gap-2 ${isNamesCollapsed ? 'lg:mb-3 lg:pb-2.5 lg:border-b lg:border-white/10' : 'mb-3 pb-2.5 border-b border-white/10'}`}>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-500 border border-blue-300" />
                <span className="font-mono text-xs text-blue-300 uppercase tracking-wider font-bold">
                  Panel Nama
                </span>
                <span className="lg:hidden font-mono text-[11px] text-white/55">
                  ({names.length})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden lg:inline font-mono text-[11px] text-white/45">
                  Enter / Paste
                </span>
                <button
                  onClick={() => setIsNamesCollapsed((v) => !v)}
                  className="lg:hidden font-mono text-[11px] border border-white/20 text-white/75 px-2 py-0.5 hover:border-blue-400"
                >
                  {isNamesCollapsed ? '▾ Buka' : '▴ Tutup'}
                </button>
              </div>
            </div>
            <div className={`flex-1 min-h-0 ${isNamesCollapsed ? 'hidden lg:block' : 'block'}`}>
              <NameInput names={names} onNamesChange={setNames} />
            </div>
          </motion.aside>

          {/* ===== MAIN STAGE ===== */}
          <motion.main
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16, type: 'spring', stiffness: 160 }}
            className="flex flex-col gap-4 min-w-0"
          >
            {isTournament ? (
              /* Dedicated full-stage Tournament workspace */
              <div className="flex-1 glass border-2 border-yellow-400/35 p-3.5 sm:p-5 shadow-[4px_4px_0px_#FFE600] sm:shadow-[6px_6px_0px_#FFE600] flex flex-col min-w-0 max-w-full overflow-hidden">
                <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-yellow-400 border border-yellow-200" />
                    <span className="font-mono text-xs text-yellow-300 uppercase tracking-widest font-bold">
                      Arena Turnamen &amp; Bracket
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-white/50 hidden sm:inline">
                    Klik nama atau isi skor · Export PNG HD
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <TournamentMode names={names} />
                </div>
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 gap-4 flex-1 ${
                  activeMode === 'many' || activeMode === 'team' || activeMode === 'pair'
                    ? 'xl:grid-cols-[360px_1fr] xl:items-start'
                    : ''
                }`}
              >
                {/* Config panel - appears for Many, Team, Pair */}
                <AnimatePresence>
                  {(activeMode === 'many' || activeMode === 'team' || activeMode === 'pair') && (
                    <motion.div
                      key={`config-${activeMode}`}
                      initial={{ opacity: 0, height: 0, y: -8 }}
                      animate={{ opacity: 1, height: 'auto', y: 0 }}
                      exit={{ opacity: 0, height: 0, y: -8 }}
                      transition={{ duration: 0.25 }}
                      className="glass border-2 border-yellow-400/30 p-4 shadow-[4px_4px_0px_#FFE600] overflow-hidden"
                    >
                      <div className="flex items-center gap-2 mb-3 pb-2.5 border-b border-white/10">
                        <div className="w-3 h-3 bg-yellow-400 border border-yellow-200" />
                        <span className="font-mono text-xs text-yellow-300 uppercase tracking-widest font-bold">
                          {activeMode === 'many'
                            ? 'Konfigurasi Many Random'
                            : activeMode === 'team'
                              ? 'Konfigurasi Tim'
                              : 'Setup Pasangan (Kelompok A & B)'}
                        </span>
                      </div>
                      {activeMode === 'many' && (
                        <ManyRandomConfig count={manyCount} max={names.length} onChange={setManyCount} />
                      )}
                      {activeMode === 'team' && (
                        <TeamBuilderConfig teamCount={teamCount} max={names.length} onChange={setTeamCount} />
                      )}
                      {activeMode === 'pair' && (
                        <PairMode names={names} pairs={pairs} onPairsChange={setPairs} />
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Result Display — grows to fill */}
                <motion.div
                  layout
                  className="flex-1 glass border-2 border-white/15 p-3.5 sm:p-5 shadow-[4px_4px_0px_rgba(27,79,255,0.6)] sm:shadow-[5px_5px_0px_rgba(27,79,255,0.6)] flex flex-col min-h-[320px] sm:min-h-[420px] lg:min-h-[calc(100vh-205px)] min-w-0"
                >
                  <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-green-400 border border-green-200 animate-pulse" />
                      <span className="font-mono text-xs text-green-300 uppercase tracking-widest font-bold">
                        Hasil Random
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-white/45 hidden sm:inline">
                      Copy teks atau Export PNG HD
                    </span>
                  </div>
                  <div className="flex-1 min-h-0">
                    <ResultDisplay
                      mode={activeMode}
                      names={names}
                      manyCount={manyCount}
                      pairs={pairs}
                      teamCount={teamCount}
                    />
                  </div>
                </motion.div>
              </div>
            )}
          </motion.main>
        </div>

        {/* Footer */}
        <footer className="text-center pt-1 pb-2">
          <p className="font-mono text-[11px] text-white/35">
            RandoMizen — Acak nama, spinner, pasangan, tim &amp; turnamen bracket · Export gambar HD
          </p>
        </footer>
      </div>
    </div>
  )
}
