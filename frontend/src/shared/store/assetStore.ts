import { create } from 'zustand'
import type {
  Asset,
  AssetFolder,
  AssetFolderCreate,
  AssetFolderUpdate,
  AssetUpdate,
  UploadingFile,
  ViewMode,
} from '../types/asset'
import assetApi from '../services/assetApi'
import { useProjectStore } from './projectStore'

interface AssetState {
  folders: AssetFolder[]
  currentFolderId: string | null
  assets: Asset[]
  searchQuery: string
  typeFilter: string | null
  viewMode: ViewMode
  loading: boolean
  error: string | null
  expandedFolders: Set<string>
  uploadingFiles: UploadingFile[]

  fetchFolders: () => Promise<void>
  createFolder: (data: AssetFolderCreate) => Promise<AssetFolder>
  updateFolder: (folderId: string, data: AssetFolderUpdate) => Promise<AssetFolder>
  deleteFolder: (folderId: string) => Promise<void>
  setCurrentFolder: (folderId: string | null) => void
  toggleFolderExpand: (folderId: string) => void

  fetchAssets: () => Promise<void>
  uploadAssets: (files: File[], folderId?: string) => Promise<void>
  updateAsset: (assetId: string, data: AssetUpdate) => Promise<Asset>
  deleteAsset: (assetId: string) => Promise<void>
  setSearchQuery: (query: string) => void
  setTypeFilter: (type: string | null) => void
  setViewMode: (mode: ViewMode) => void
  addUploadingFile: (file: UploadingFile) => void
  updateUploadingFile: (id: string, updates: Partial<UploadingFile>) => void
  removeUploadingFile: (id: string) => void
  clearUploadingFiles: () => void
}

export const useAssetStore = create<AssetState>((set, get) => ({
  folders: [],
  currentFolderId: null,
  assets: [],
  searchQuery: '',
  typeFilter: null,
  viewMode: 'grid',
  loading: false,
  error: null,
  expandedFolders: new Set<string>(),
  uploadingFiles: [],

  fetchFolders: async () => {
    const { currentProjectId } = useProjectStore.getState()
    if (!currentProjectId) return

    set({ loading: true, error: null })
    try {
      const folders = await assetApi.listFolders(currentProjectId)
      set({ folders, loading: false })
    } catch (error: any) {
      set({ error: error.message, loading: false })
    }
  },

  createFolder: async (data: AssetFolderCreate) => {
    const { currentProjectId } = useProjectStore.getState()
    if (!currentProjectId) throw new Error('No project selected')

    set({ loading: true, error: null })
    try {
      const folder = await assetApi.createFolder(currentProjectId, data)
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

  updateFolder: async (folderId: string, data: AssetFolderUpdate) => {
    const { currentProjectId } = useProjectStore.getState()
    if (!currentProjectId) throw new Error('No project selected')

    set({ loading: true, error: null })
    try {
      const folder = await assetApi.updateFolder(currentProjectId, folderId, data)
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
    const { currentProjectId } = useProjectStore.getState()
    if (!currentProjectId) return

    set({ loading: true, error: null })
    try {
      await assetApi.deleteFolder(currentProjectId, folderId)
      set((state) => {
        const newFolders = state.folders.filter((f) => f.id !== folderId)
        const newCurrentFolderId =
          state.currentFolderId === folderId ? null : state.currentFolderId
        return {
          folders: newFolders,
          currentFolderId: newCurrentFolderId,
          loading: false,
        }
      })
      get().fetchAssets()
    } catch (error: any) {
      set({ error: error.message, loading: false })
      throw error
    }
  },

  setCurrentFolder: (folderId: string | null) => {
    set({ currentFolderId: folderId })
    get().fetchAssets()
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

  fetchAssets: async () => {
    const { currentProjectId } = useProjectStore.getState()
    if (!currentProjectId) return

    const { currentFolderId, searchQuery, typeFilter } = get()
    set({ loading: true, error: null })
    try {
      const assets = await assetApi.listAssets(
        currentProjectId,
        currentFolderId || undefined,
        typeFilter || undefined,
        searchQuery || undefined
      )
      set({ assets, loading: false })
    } catch (error: any) {
      set({ error: error.message, loading: false })
    }
  },

  uploadAssets: async (files: File[], folderId?: string) => {
    const { currentProjectId } = useProjectStore.getState()
    if (!currentProjectId) return

    const targetFolderId = folderId || get().currentFolderId || 'default'

    const uploadId = Date.now().toString()
    const uploadingFiles: UploadingFile[] = files.map((file, index) => ({
      id: `${uploadId}-${index}`,
      file,
      progress: 0,
      status: 'pending',
    }))

    set((state) => ({
      uploadingFiles: [...state.uploadingFiles, ...uploadingFiles],
    }))

    try {
      uploadingFiles.forEach((uf) => {
        get().updateUploadingFile(uf.id, { status: 'uploading' })
      })

      const assets = await assetApi.uploadAssets(
        currentProjectId,
        files,
        targetFolderId,
        (loaded, total) => {
          const progress = Math.round((loaded / total) * 100)
          uploadingFiles.forEach((uf) => {
            get().updateUploadingFile(uf.id, { progress })
          })
        }
      )

      assets.forEach((asset, index) => {
        if (uploadingFiles[index]) {
          get().updateUploadingFile(uploadingFiles[index].id, {
            status: 'success',
            progress: 100,
            asset,
          })
        }
      })

      get().fetchAssets()
      get().fetchFolders()

      setTimeout(() => {
        uploadingFiles.forEach((uf) => {
          get().removeUploadingFile(uf.id)
        })
      }, 3000)
    } catch (error: any) {
      uploadingFiles.forEach((uf) => {
        get().updateUploadingFile(uf.id, {
          status: 'error',
          error: error.message,
        })
      })
    }
  },

  updateAsset: async (assetId: string, data: AssetUpdate) => {
    const { currentProjectId } = useProjectStore.getState()
    if (!currentProjectId) throw new Error('No project selected')

    set({ loading: true, error: null })
    try {
      const asset = await assetApi.updateAsset(currentProjectId, assetId, data)
      set((state) => ({
        assets: state.assets.map((a) => (a.id === assetId ? asset : a)),
        loading: false,
      }))
      return asset
    } catch (error: any) {
      set({ error: error.message, loading: false })
      throw error
    }
  },

  deleteAsset: async (assetId: string) => {
    const { currentProjectId } = useProjectStore.getState()
    if (!currentProjectId) return

    set({ loading: true, error: null })
    try {
      await assetApi.deleteAsset(currentProjectId, assetId)
      set((state) => ({
        assets: state.assets.filter((a) => a.id !== assetId),
        loading: false,
      }))
    } catch (error: any) {
      set({ error: error.message, loading: false })
      throw error
    }
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query })
    get().fetchAssets()
  },

  setTypeFilter: (type: string | null) => {
    set({ typeFilter: type })
    get().fetchAssets()
  },

  setViewMode: (mode: ViewMode) => {
    set({ viewMode: mode })
  },

  addUploadingFile: (file: UploadingFile) => {
    set((state) => ({
      uploadingFiles: [...state.uploadingFiles, file],
    }))
  },

  updateUploadingFile: (id: string, updates: Partial<UploadingFile>) => {
    set((state) => ({
      uploadingFiles: state.uploadingFiles.map((f) =>
        f.id === id ? { ...f, ...updates } : f
      ),
    }))
  },

  removeUploadingFile: (id: string) => {
    set((state) => ({
      uploadingFiles: state.uploadingFiles.filter((f) => f.id !== id),
    }))
  },

  clearUploadingFiles: () => {
    set({ uploadingFiles: [] })
  },
}))
