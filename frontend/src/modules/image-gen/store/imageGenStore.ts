import { create } from 'zustand'
import imageGenApi, { type ImageGenItem } from '../services/imageGenApi'

// 生图历史项类型重导出，方便外部使用
export type { ImageGenItem }

interface ImageGenState {
  history: ImageGenItem[]
  isGenerating: boolean
  currentPrompt: string
  currentWidth: number
  currentHeight: number
  engine: 'local' | 'cloud'
  setCurrentPrompt: (prompt: string) => void
  setDimensions: (w: number, h: number) => void
  setEngine: (engine: 'local' | 'cloud') => void
  addToHistory: (item: ImageGenItem) => void
  setIsGenerating: (generating: boolean) => void
  fetchHistory: (projectId: string) => Promise<void>
  saveHistory: (projectId: string) => Promise<void>
}

export const useImageGenStore = create<ImageGenState>((set, get) => ({
  history: [],
  isGenerating: false,
  currentPrompt: '',
  currentWidth: 1024,
  currentHeight: 1024,
  engine: 'local',

  setCurrentPrompt: (prompt) => set({ currentPrompt: prompt }),

  setDimensions: (w, h) =>
    set({ currentWidth: Math.max(64, w), currentHeight: Math.max(64, h) }),

  setEngine: (engine) => set({ engine }),

  addToHistory: (item) =>
    set((state) => ({ history: [item, ...state.history] })),

  setIsGenerating: (generating) => set({ isGenerating: generating }),

  // 获取生图历史（后端尚未实现时优雅降级为空列表）
  fetchHistory: async (projectId: string) => {
    try {
      const history = await imageGenApi.getHistory(projectId)
      set({ history })
    } catch (error) {
      // 后端接口尚未实现，保持空历史
      console.warn('获取生图历史失败，可能后端尚未实现:', error)
      set({ history: [] })
    }
  },

  // 保存生图历史（后端尚未实现时静默失败）
  saveHistory: async (projectId: string) => {
    try {
      await imageGenApi.saveHistory(projectId, get().history)
    } catch (error) {
      // 后端接口尚未实现，静默失败
      console.warn('保存生图历史失败，可能后端尚未实现:', error)
    }
  },
}))
