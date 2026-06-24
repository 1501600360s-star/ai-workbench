import { create } from 'zustand'
import type { ModuleType } from '../types'

interface CanvasJumpParams {
  nodeId: string
  highlight?: boolean
}

type SidebarTab = 'prompts' | 'assets'

// 推送到画布的待处理图片信息
export interface PendingCanvasImage {
  url: string
  prompt: string
  negativePrompt?: string
  width: number
  height: number
  model?: string
}

interface AppState {
  sidebarCollapsed: boolean
  promptLibraryOpen: boolean
  activeModule: ModuleType
  canvasJumpParams: CanvasJumpParams | null
  activeSidebarTab: SidebarTab
  // 待推送到画布的图片，画布 mount 后会消费并清空
  pendingCanvasImage: PendingCanvasImage | null
  toggleSidebar: () => void
  togglePromptLibrary: () => void
  setActiveModule: (module: ModuleType) => void
  setCanvasJumpParams: (params: CanvasJumpParams | null) => void
  setActiveSidebarTab: (tab: SidebarTab) => void
  setPendingCanvasImage: (image: PendingCanvasImage | null) => void
}

export const useAppStore = create<AppState>((set) => ({
  sidebarCollapsed: false,
  promptLibraryOpen: true,
  activeModule: 'brainstorm',
  canvasJumpParams: null,
  activeSidebarTab: 'prompts',
  pendingCanvasImage: null,
  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  togglePromptLibrary: () =>
    set((state) => ({ promptLibraryOpen: !state.promptLibraryOpen })),
  setActiveModule: (module) => set({ activeModule: module }),
  setCanvasJumpParams: (params) => set({ canvasJumpParams: params }),
  setActiveSidebarTab: (tab) => set({ activeSidebarTab: tab }),
  setPendingCanvasImage: (image) => set({ pendingCanvasImage: image }),
}))
