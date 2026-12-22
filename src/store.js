import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { setSoundMuted } from './utils/sounds'

let toastTimer = null

export const useStore = create(
  persist(
    (set) => ({
      names: [],
      activeMode: 'single',
      manyCount: 3,
      teamCount: 2,
      pairs: { groupA: [], groupB: [] },
      tournament: null, // { rounds: [...], currentRound: 0, champion: null }
      isMuted: false,
      autoRemoveWinner: false,
      teamNames: {},
      presets: [],
      history: [],
      toast: null,

      setNames: (names) => set({ names }),
      setActiveMode: (activeMode) => set({ activeMode }),
      setManyCount: (manyCount) => set({ manyCount }),
      setTeamCount: (teamCount) => set({ teamCount }),
      setPairs: (pairs) => set({ pairs }),
      setTournament: (tournament) => set({ tournament }),
      setAutoRemoveWinner: (autoRemoveWinner) => set({ autoRemoveWinner }),
      setTeamName: (index, name) =>
        set((state) => ({
          teamNames: { ...state.teamNames, [index]: name },
        })),
      savePreset: (presetName, list) =>
        set((state) => {
          const trimmed = presetName.trim()
          if (!trimmed || list.length === 0) return state
          const filtered = state.presets.filter((p) => p.name.toLowerCase() !== trimmed.toLowerCase())
          return {
            presets: [
              { id: `${Date.now()}`, name: trimmed, names: [...list] },
              ...filtered,
            ].slice(0, 12),
          }
        }),
      deletePreset: (id) =>
        set((state) => ({
          presets: state.presets.filter((p) => p.id !== id),
        })),
      addHistory: (entry) =>
        set((state) => ({
          history: [
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              time: new Date().toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
              }),
              ...entry,
            },
            ...state.history,
          ].slice(0, 15),
        })),
      clearHistory: () => set({ history: [] }),
      showToast: (message, type = 'info') => {
        if (toastTimer) clearTimeout(toastTimer)
        const id = Date.now()
        set({ toast: { id, message, type } })
        toastTimer = setTimeout(() => {
          set((state) => (state.toast?.id === id ? { toast: null } : state))
        }, 2600)
      },
      toggleMuted: () =>
        set((state) => {
          const next = !state.isMuted
          setSoundMuted(next)
          return { isMuted: next }
        }),
    }),
    {
      name: 'randomix-session',
      // Persist names list, presets, and history
      partialize: (state) => ({ names: state.names, presets: state.presets, history: state.history }),
    }
  )
)
