import { create } from 'zustand'

export type AmmoType = 'LEAD_SLUG' | 'ETHER_TRACER'
export type GameStatus = 'START' | 'PLAYING' | 'GAME_OVER'

interface GameState {
    score: number
    wave: number
    lives: number
    isGameOver: boolean // Deprecated in favor of status, but kept for compatibility for now or derived
    status: GameStatus
    ammoType: AmmoType
    addScore: (points: number) => void
    nextWave: () => void
    takeDamage: () => void
    startGame: () => void
    resetGame: () => void
    setAmmoType: (type: AmmoType) => void
}

export const useGameStore = create<GameState>((set) => ({
    score: 0,
    wave: 1,
    lives: 3,
    isGameOver: false,
    status: 'START',
    ammoType: 'LEAD_SLUG',
    addScore: (points) => set((state) => ({ score: state.score + points })),
    nextWave: () => set((state) => ({ wave: state.wave + 1 })),
    takeDamage: () => set((state) => {
        const newLives = state.lives - 1
        const isOver = newLives <= 0
        return {
            lives: newLives,
            isGameOver: isOver,
            status: isOver ? 'GAME_OVER' : 'PLAYING'
        }
    }),
    startGame: () => set({ score: 0, wave: 1, lives: 3, isGameOver: false, status: 'PLAYING', ammoType: 'LEAD_SLUG' }),
    resetGame: () => set({ score: 0, wave: 1, lives: 3, isGameOver: false, status: 'START', ammoType: 'LEAD_SLUG' }),
    setAmmoType: (type) => set({ ammoType: type }),
}))
