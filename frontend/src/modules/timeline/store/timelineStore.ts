import { create } from 'zustand'
import type { TimelineData, TimelineAsset, TimelineClip, AssetFilterType } from '../../../shared/types/timeline'
import timelineApi, { type UpdateFromNodeRequest } from '../../../shared/services/timelineApi'
import { useAppStore } from '../../../shared/store/useAppStore'

interface TimelineState {
  timelineData: TimelineData | null
  currentTime: number
  zoomLevel: number
  selectedClipId: string | null
  isPlaying: boolean
  assetFilter: AssetFilterType
  searchQuery: string
  isLoading: boolean

  loadTimeline: (projectId: string) => Promise<void>
  saveTimeline: (projectId: string) => Promise<void>
  setTimelineData: (data: TimelineData) => void
  setCurrentTime: (time: number) => void
  setZoomLevel: (zoom: number) => void
  setSelectedClipId: (id: string | null) => void
  setIsPlaying: (playing: boolean) => void
  setAssetFilter: (filter: AssetFilterType) => void
  setSearchQuery: (query: string) => void

  addClip: (trackId: string, asset: TimelineAsset, start: number) => void
  updateClip: (clipId: string, updates: Partial<TimelineClip>) => void
  deleteClip: (clipId: string) => void
  deleteSelectedClip: () => void

  addAsset: (projectId: string, asset: Omit<TimelineAsset, 'id' | 'created_at'>) => Promise<void>
  removeAsset: (projectId: string, assetId: string) => Promise<void>
  syncCanvasAssets: (projectId: string, canvasData: Record<string, any>) => Promise<TimelineAsset[]>
  updateAssetFromNode: (projectId: string, data: UpdateFromNodeRequest) => Promise<TimelineAsset | null>

  getFilteredAssets: () => TimelineAsset[]
  getAssetById: (assetId: string) => TimelineAsset | undefined

  navigateToCanvasNode: (nodeId: string) => void
}

export const useTimelineStore = create<TimelineState>((set, get) => ({
  timelineData: null,
  currentTime: 0,
  zoomLevel: 50,
  selectedClipId: null,
  isPlaying: false,
  assetFilter: 'all',
  searchQuery: '',
  isLoading: false,

  loadTimeline: async (projectId: string) => {
    set({ isLoading: true })
    try {
      const data = await timelineApi.getTimeline(projectId)
      set({ timelineData: data, isLoading: false })
    } catch (error) {
      console.error('Failed to load timeline:', error)
      set({ isLoading: false })
    }
  },

  saveTimeline: async (projectId: string) => {
    const { timelineData } = get()
    if (!timelineData) return
    try {
      const data = await timelineApi.saveTimeline(projectId, timelineData)
      set({ timelineData: data })
    } catch (error) {
      console.error('Failed to save timeline:', error)
    }
  },

  setTimelineData: (data) => set({ timelineData: data }),
  setCurrentTime: (time) => set({ currentTime: time }),
  setZoomLevel: (zoom) => set({ zoomLevel: Math.max(10, Math.min(200, zoom)) }),
  setSelectedClipId: (id) => set({ selectedClipId: id }),
  setIsPlaying: (playing) => set({ isPlaying: playing }),
  setAssetFilter: (filter) => set({ assetFilter: filter }),
  setSearchQuery: (query) => set({ searchQuery: query }),

  addClip: (trackId, asset, start) => {
    set((state) => {
      if (!state.timelineData) return state

      const newClip: TimelineClip = {
        id: `clip-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        asset_id: asset.id,
        start,
        duration: asset.duration || 3,
        trim_start: 0,
        trim_end: 0,
        track_id: trackId,
        properties: {},
      }

      const updatedTracks = state.timelineData.tracks.map((track) => {
        if (track.id === trackId) {
          return { ...track, clips: [...track.clips, newClip] }
        }
        return track
      })

      const totalDuration = Math.max(
        state.timelineData.total_duration,
        start + (asset.duration || 3)
      )

      return {
        timelineData: {
          ...state.timelineData,
          tracks: updatedTracks,
          total_duration: totalDuration,
        },
      }
    })
  },

  updateClip: (clipId, updates) => {
    set((state) => {
      if (!state.timelineData) return state

      let maxEnd = 0
      const updatedTracks = state.timelineData.tracks.map((track) => ({
        ...track,
        clips: track.clips.map((clip) => {
          if (clip.id === clipId) {
            const updated = { ...clip, ...updates }
            maxEnd = Math.max(maxEnd, updated.start + updated.duration)
            return updated
          }
          maxEnd = Math.max(maxEnd, clip.start + clip.duration)
          return clip
        }),
      }))

      return {
        timelineData: {
          ...state.timelineData,
          tracks: updatedTracks,
          total_duration: Math.max(state.timelineData.total_duration, maxEnd),
        },
      }
    })
  },

  deleteClip: (clipId) => {
    set((state) => {
      if (!state.timelineData) return state

      let maxEnd = 0
      const updatedTracks = state.timelineData.tracks.map((track) => ({
        ...track,
        clips: track.clips.filter((clip) => {
          if (clip.id !== clipId) {
            maxEnd = Math.max(maxEnd, clip.start + clip.duration)
            return true
          }
          return false
        }),
      }))

      return {
        timelineData: {
          ...state.timelineData,
          tracks: updatedTracks,
          total_duration: maxEnd,
        },
        selectedClipId: state.selectedClipId === clipId ? null : state.selectedClipId,
      }
    })
  },

  deleteSelectedClip: () => {
    const { selectedClipId, deleteClip } = get()
    if (selectedClipId) {
      deleteClip(selectedClipId)
    }
  },

  addAsset: async (projectId, asset) => {
    try {
      const newAsset = await timelineApi.addAsset(projectId, asset)
      set((state) => {
        if (!state.timelineData) return state
        return {
          timelineData: {
            ...state.timelineData,
            assets: [...state.timelineData.assets, newAsset],
          },
        }
      })
    } catch (error) {
      console.error('Failed to add asset:', error)
    }
  },

  removeAsset: async (projectId, assetId) => {
    try {
      await timelineApi.deleteAsset(projectId, assetId)
      set((state) => {
        if (!state.timelineData) return state

        const updatedAssets = state.timelineData.assets.filter((a) => a.id !== assetId)
        let maxEnd = 0
        const updatedTracks = state.timelineData.tracks.map((track) => ({
          ...track,
          clips: track.clips.filter((clip) => {
            if (clip.asset_id !== assetId) {
              maxEnd = Math.max(maxEnd, clip.start + clip.duration)
              return true
            }
            return false
          }),
        }))

        return {
          timelineData: {
            ...state.timelineData,
            assets: updatedAssets,
            tracks: updatedTracks,
            total_duration: maxEnd,
          },
        }
      })
    } catch (error) {
      console.error('Failed to delete asset:', error)
    }
  },

  syncCanvasAssets: async (projectId, canvasData) => {
    try {
      const newAssets = await timelineApi.syncCanvas(projectId, canvasData)
      set((state) => {
        if (!state.timelineData) return state
        return {
          timelineData: {
            ...state.timelineData,
            assets: [...state.timelineData.assets, ...newAssets],
          },
        }
      })
      return newAssets
    } catch (error) {
      console.error('Failed to sync canvas assets:', error)
      return []
    }
  },

  getFilteredAssets: () => {
    const { timelineData, assetFilter, searchQuery } = get()
    if (!timelineData) return []

    let assets = [...timelineData.assets]

    assets.sort((a, b) => b.created_at - a.created_at)

    if (assetFilter !== 'all') {
      assets = assets.filter((a) => a.type === assetFilter)
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      assets = assets.filter((a) => a.name.toLowerCase().includes(query))
    }

    return assets
  },

  getAssetById: (assetId) => {
    const { timelineData } = get()
    if (!timelineData) return undefined
    return timelineData.assets.find((a) => a.id === assetId)
  },

  updateAssetFromNode: async (projectId, data) => {
    try {
      const newAsset = await timelineApi.updateFromNode(projectId, data)
      set((state) => {
        if (!state.timelineData) return state
        const updatedAssets = [newAsset, ...state.timelineData.assets]
        updatedAssets.sort((a, b) => b.created_at - a.created_at)
        return {
          timelineData: {
            ...state.timelineData,
            assets: updatedAssets,
          },
        }
      })
      return newAsset
    } catch (error) {
      console.error('Failed to update asset from node:', error)
      return null
    }
  },

  navigateToCanvasNode: (nodeId) => {
    const { setActiveModule, setCanvasJumpParams } = useAppStore.getState()
    setCanvasJumpParams({ nodeId, highlight: true })
    setActiveModule('canvas')
    window.location.hash = '#/canvas'
  },
}))
