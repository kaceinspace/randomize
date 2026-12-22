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
import OnigiriMascot from './components/OnigiriMascot'

const FLOATING_PARTICLES = Array.from({ length: 8 }, (_, i) => ({
  id: i,
  x: (i * 19 + 8) % 92,
  y: (i * 23 + 12) % 88,
  size: (i % 3) + 3,
  duration: 6 + (i % 4) * 1.5,
  delay: i * 0.45,
  shape: i % 3 === 0 ? '🍙' : i % 3 === 1 ? '✦' : '⚡',
}))

export default function App() {
  const {
    names, setNames,
    activeMode, setActiveMode,
    manyCount, setManyCount,
    teamCount, setTeamCount,
    pairs, setPairs,
    isMuted, toggleMuted,
    toast,
  } = useStore()

  const modeName = {
    single: 'Single Random',
    spinner: 'Spinner Wheel',
    double: 'Double Random',
    many: 'Many Random',
    queue: 'Urutan Acak',
    pair: 'Pair Mode',
    team: 'Team Builder',
    tournament: 'Turnamen Bracket',
  }

  const isTournament = activeMode === 'tournament'
  const [isNamesCollapsed, setIsNamesCollapsed] = useState(false)

  return (
    <div className="min-h-screen grid-bg noise-overlay relative overflow-x-hidden text-slate-900">
      {/* Blue & Yellow glowing ambient blobs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-36 -left-36 w-[480px] h-[480px] rounded-full bg-[#1B4FFF]/20 blur-[110px]" />
        <div className="absolute -bottom-36 -right-36 w-[480px] h-[480px] rounded-full bg-[#FFE600]/30 blur-[110px]" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[540px] h-[280px] rounded-full bg-[#00C2FF]/15 blur-[100px]" />
      </div>

      {/* Subtle floating sparkles & onigiri */}
      {FLOATING_PARTICLES.map((p) => (
        <motion.div
          key={p.id}
          className="fixed pointer-events-none select-none font-mono text-[#1B4FFF]/20"
          style={{ left: `${p.x}%`, top: `${p.y}%`, fontSize: p.size * 3.5 }}
          animate={{ y: [0, -16, 0], rotate: [0, 8, -8, 0], opacity: [0.15, 0.3, 0.15] }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: 'easeInOut' }}
        >
          {p.shape}
        </motion.div>
      ))}

      {/* Main Container */}
      <div className="relative z-10 max-w-[1520px] mx-auto p-3 sm:p-5 md:p-6 min-h-screen flex flex-col gap-4">
        {/* ===== HEADER ===== */}
        <motion.header
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, type: 'spring' }}
        >
          <div className="relative glass px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 overflow-hidden">
            {/* Blue-Yellow top accent stripe */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#1B4FFF] via-[#00C2FF] to-[#FFE600]" />

            <div className="flex items-center gap-3.5 pt-0.5">
              {/* Animated Onigiri Mascot in Brutal-Glass Badge */}
              <motion.div
                whileHover={{ rotate: 10, scale: 1.08 }}
                animate={{ y: [0, -3, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center bg-gradient-to-br from-[#FFE600] to-[#FEF08A] border-2 border-slate-900 shadow-[3px_3px_0px_#1B4FFF] select-none flex-shrink-0 p-1.5"
              >
                <OnigiriMascot className="w-full h-full" mood="cool" />
              </motion.div>

              <div>
                <h1 className="font-display font-black text-xl sm:text-2xl md:text-3xl tracking-tight leading-none flex items-center gap-2">
                  <span>
                    <span className="text-slate-900">Rando</span>
                    <span className="text-[#1B4FFF]">Mizen</span>
                  </span>

                </h1>
                <p className="font-mono text-[11px] text-slate-600 font-semibold mt-1">
                  Name Randomizer &amp; Tournament Bracket
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
              <div className="flex items-center gap-2 bg-white/90 border-2 border-slate-900 rounded-full px-3.5 py-1 shadow-[2px_2px_0px_#1B4FFF]">
                <div className={`w-2.5 h-2.5 rounded-full border border-slate-900 ${names.length > 0 ? 'bg-emerald-400 animate-pulse' : 'bg-slate-300'}`} />
                <span className="font-mono text-xs text-slate-900 font-bold">
                  {names.length} nama
                </span>
              </div>

              <div className="hidden sm:flex bg-[#1B4FFF] border-2 border-slate-900 rounded-full px-3.5 py-1 shadow-[2px_2px_0px_#FFE600]">
                <span className="font-mono text-xs text-white font-bold uppercase tracking-wide">
                  {modeName[activeMode]}
                </span>
              </div>

              <motion.button
                onClick={toggleMuted}
                whileTap={{ scale: 0.92 }}
                title={isMuted ? 'Nyalakan suara efek' : 'Matikan suara efek'}
                aria-label={isMuted ? 'Nyalakan suara efek' : 'Matikan suara efek'}
                className={`border-2 border-slate-900 rounded-full px-3.5 py-1 font-mono text-xs font-bold transition-all flex items-center gap-1.5 shadow-[2px_2px_0px_#0F172A] ${isMuted
                  ? 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                  : 'bg-[#FFE600] text-slate-900 hover:bg-yellow-300'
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
          className={`flex-1 grid grid-cols-1 gap-4 min-h-0 items-start ${isTournament ? 'lg:grid-cols-[280px_1fr]' : 'lg:grid-cols-[330px_1fr]'
            }`}
        >
          {/* ===== LEFT PANEL — Name Input ===== */}
          <motion.aside
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.12, type: 'spring', stiffness: 160 }}
            className="glass p-4 flex flex-col min-w-0 w-full lg:sticky lg:top-5 lg:h-[calc(100vh-205px)] lg:min-h-[480px]"
          >
            <div className={`flex items-center justify-between gap-2 ${isNamesCollapsed ? 'lg:mb-3 lg:pb-2.5 lg:border-b-2 lg:border-slate-900/10' : 'mb-3 pb-2.5 border-b-2 border-slate-900/10'}`}>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-sm bg-[#1B4FFF] border border-slate-900" />
                <span className="font-mono text-xs text-[#1B4FFF] uppercase tracking-wider font-extrabold">
                  🍙 Panel Nama
                </span>
                <span className="lg:hidden font-mono text-[11px] text-slate-600 font-bold">
                  ({names.length})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden lg:inline font-mono text-[11px] text-slate-500">
                  Enter / Paste
                </span>
                <button
                  onClick={() => setIsNamesCollapsed((v) => !v)}
                  className="lg:hidden font-mono text-[11px] font-bold bg-[#FFE600] border-2 border-slate-900 text-slate-900 rounded-full px-2.5 py-0.5 shadow-[2px_2px_0px_#0F172A]"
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
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16, type: 'spring', stiffness: 160 }}
            className="flex flex-col gap-4 min-w-0 w-full"
          >
            {isTournament ? (
              <div className="flex-1 glass-yellow-shadow p-4 sm:p-5 flex flex-col min-w-0 max-w-full overflow-hidden">
                <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b-2 border-slate-900/10">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-sm bg-[#FFE600] border border-slate-900" />
                    <span className="font-mono text-xs text-slate-900 uppercase tracking-wider font-extrabold">
                      🏆 Arena Turnamen &amp; Bracket
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-600 hidden sm:inline">
                    Klik nama atau isi skor · Export PNG HD
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <TournamentMode names={names} />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4 flex-1 min-w-0 w-full">
                {/* Config panel - appears for Many, Team, Pair */}
                <AnimatePresence mode="wait">
                  {(activeMode === 'many' || activeMode === 'team' || activeMode === 'pair') && (
                    <motion.div
                      key={`config-${activeMode}`}
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      className="glass-yellow-shadow p-4 sm:p-5 w-full"
                    >
                      <div className="flex items-center gap-2 mb-3 pb-2.5 border-b-2 border-slate-900/10">
                        <div className="w-3 h-3 rounded-sm bg-[#FFE600] border border-slate-900" />
                        <span className="font-mono text-xs text-slate-900 uppercase tracking-wider font-extrabold">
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

                {/* Result Display — always full width of main stage */}
                <div className="flex-1 glass p-4 sm:p-6 flex flex-col min-h-[340px] sm:min-h-[420px] min-w-0 w-full">
                  <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b-2 border-slate-900/10">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-emerald-400 border border-slate-900 animate-pulse" />
                      <span className="font-mono text-xs text-slate-900 uppercase tracking-wider font-extrabold">
                        Hasil Random
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-600 hidden sm:inline">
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
                </div>
              </div>
            )}
          </motion.main>
        </div>

        {/* Footer */}
        <footer className="pt-2 pb-3">
          <div className="glass px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-xs text-slate-800 font-bold">
              © {new Date().getFullYear()} RandoMizen · Made with ❤️ by{' '}
              <span className="text-[#1B4FFF]">Kace</span>
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="https://instagram.com/kangcandra_"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono text-xs font-bold bg-[#FFE600] text-slate-900 border-2 border-slate-900 rounded-full px-3 py-1 shadow-[2px_2px_0px_#0F172A] hover:bg-yellow-300 transition-all"
              >
                <span>📸</span>
                <span>@kangcandra_</span>
              </a>
              <a
                href="https://github.com/kaceinspace"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono text-xs font-bold bg-[#1B4FFF] text-white border-2 border-slate-900 rounded-full px-3 py-1 shadow-[2px_2px_0px_#FFE600] hover:bg-blue-700 transition-all"
              >
                <span>🐙</span>
                <span>kaceinspace</span>
              </a>
            </div>
          </div>
        </footer>
      </div>

      {/* Global Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 24, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className={`fixed bottom-5 right-5 z-[100] max-w-sm px-4 py-3 rounded-2xl border-2 border-slate-900 font-mono text-xs font-bold flex items-center gap-2.5 ${toast.type === 'error'
              ? 'bg-rose-100 text-rose-900 shadow-[4px_4px_0px_#0F172A]'
              : toast.type === 'success'
                ? 'bg-[#FFE600] text-slate-900 shadow-[4px_4px_0px_#1B4FFF]'
                : 'bg-white text-slate-900 shadow-[4px_4px_0px_#1B4FFF]'
              }`}
          >
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
