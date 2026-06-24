import { create } from 'zustand'
import type { PromptFolder, PromptItem, PromptItemCreate, PromptItemUpdate, PromptFolderCreate, PromptFolderUpdate } from '../types/prompt'
import promptApi from '../services/promptApi'

interface PromptState {
  folders: PromptFolder[]
  currentFolderId: string | null
  prompts: PromptItem[]
  currentPromptId: string | null
  searchQuery: string
  loading: boolean
  error: string | null
  expandedFolders: Set<string>

  fetchFolders: () => Promise<void>
  createFolder: (data: PromptFolderCreate) => Promise<PromptFolder>
  updateFolder: (folderId: string, data: PromptFolderUpdate) => Promise<PromptFolder>
  deleteFolder: (folderId: string) => Promise<void>
  setCurrentFolder: (folderId: string | null) => void
  toggleFolderExpand: (folderId: string) => void

  fetchPrompts: (folderId?: string, search?: string) => Promise<void>
  createPrompt: (data: PromptItemCreate) => Promise<PromptItem>
  updatePrompt: (promptId: string, data: PromptItemUpdate) => Promise<PromptItem>
  deletePrompt: (promptId: string) => Promise<void>
  setCurrentPrompt: (promptId: string | null) => void
  setSearchQuery: (query: string) => void
}

export const usePromptStore = create<PromptState>((set) => ({
  folders: [],
  currentFolderId: null,
  prompts: [],
  currentPromptId: null,
  searchQuery: '',
  loading: false,
  error: null,
  expandedFolders: new Set<string>(),

  fetchFolders: async () => {
    set({ loading: true, error: null })
    try {
      const folders = await promptApi.listFolders()
      set({ folders, loading: false })
    } catch (error: any) {
      set({ error: error.message, loading: false })
    }
  },

  createFolder: async (data: PromptFolderCreate) => {
    set({ loading: true, error: null })
    try {
      const folder = await promptApi.createFolder(data)
      set((state) => ({
        folders: [...state.folders, folder],
        loading: false,
      }))
      return folder
    } catch (error: any) {
      set({ error: error.message, loading: false })
      throw error
    }
  },

  updateFolder: async (folderId: string, data: PromptFolderUpdate) => {
    set({ loading: true, error: null })
    try {
      const folder = await promptApi.updateFolder(folderId, data)
      set((state) => ({
        folders: state.folders.map((f) => (f.id === folderId ? folder : f)),
        loading: false,
      }))
      return folder
    } catch (error: any) {
      set({ error: error.message, loading: false })
      throw error
    }
  },

  deleteFolder: async (folderId: string) => {
    set({ loading: true, error: null })
    try {
      await promptApi.deleteFolder(folderId)
      set((state) => {
        const newFolders = state.folders.filter((f) => f.id !== folderId)
        const newCurrentFolderId = state.currentFolderId === folderId ? null : state.currentFolderId
        return {
          folders: newFolders,
          currentFolderId: newCurrentFolderId,
          loading: false,
        }
      })
    } catch (error: any) {
      set({ error: error.message, loading: false })
      throw error
    }
  },

  setCurrentFolder: (folderId: string | null) => {
    set({ currentFolderId: folderId, currentPromptId: null })
  },

  toggleFolderExpand: (folderId: string) => {
    set((state) => {
      const newExpanded = new Set(state.expandedFolders)
      if (newExpanded.has(folderId)) {
        newExpanded.delete(folderId)
      } else {
        newExpanded.add(folderId)
      }
      return { expandedFolders: newExpanded }
    })
  },

  fetchPrompts: async (folderId?: string, search?: string) => {
    set({ loading: true, error: null })
    try {
      const prompts = await promptApi.listPrompts(folderId, search)
      set({ prompts, loading: false })
    } catch (error: any) {
      set({ error: error.message, loading: false })
    }
  },

  createPrompt: async (data: PromptItemCreate) => {
    set({ loading: true, error: null })
    try {
      const prompt = await promptApi.createPrompt(data)
      set((state) => ({
        prompts: [prompt, ...state.prompts],
        loading: false,
      }))
      return prompt
    } catch (error: any) {
      set({ error: error.message, loading: false })
      throw error
    }
  },

  updatePrompt: async (promptId: string, data: PromptItemUpdate) => {
    set({ loading: true, error: null })
    try {
      const prompt = await promptApi.updatePrompt(promptId, data)
      set((state) => ({
        prompts: state.prompts.map((p) => (p.id === promptId ? prompt : p)),
        currentPromptId: state.currentPromptId === promptId ? promptId : state.currentPromptId,
        loading: false,
      }))
      return prompt
    } catch (error: any) {
      set({ error: error.message, loading: false })
      throw error
    }
  },

  deletePrompt: async (promptId: string) => {
    set({ loading: true, error: null })
    try {
      await promptApi.deletePrompt(promptId)
      set((state) => {
        const newPrompts = state.prompts.filter((p) => p.id !== promptId)
        const newCurrentPromptId = state.currentPromptId === promptId ? null : state.currentPromptId
        return {
          prompts: newPrompts,
          currentPromptId: newCurrentPromptId,
          loading: false,
        }
      })
    } catch (error: any) {
      set({ error: error.message, loading: false })
      throw error
    }
  },

  setCurrentPrompt: (promptId: string | null) => {
    set({ currentPromptId: promptId })
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query })
  },
}))
