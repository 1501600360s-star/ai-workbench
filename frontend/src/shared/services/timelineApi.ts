import api from './api'
import type { TimelineData, TimelineAsset } from '../types/timeline'

export interface UpdateFromNodeRequest {
  node_id: string
  node_type: string
  node_title: string
  url: string
  thumbnail_url?: string
  duration?: number
  width?: number
  height?: number
  cell_id?: string
  metadata?: Record<string, any>
}

const timelineApi = {
  getTimeline: async (projectId: string): Promise<TimelineData> => {
    const response = await api.get<TimelineData>(`/projects/${projectId}/timeline`)
    return response.data
  },

  saveTimeline: async (projectId: string, data: TimelineData): Promise<TimelineData> => {
    const response = await api.put<TimelineData>(`/projects/${projectId}/timeline`, data)
    return response.data
  },

  getAssets: async (projectId: string): Promise<TimelineAsset[]> => {
    const response = await api.get<TimelineAsset[]>(`/projects/${projectId}/timeline/assets`)
    return response.data
  },

  addAsset: async (projectId: string, asset: Omit<TimelineAsset, 'id' | 'created_at'>): Promise<TimelineAsset> => {
    const response = await api.post<TimelineAsset>(`/projects/${projectId}/timeline/assets`, asset)
    return response.data
  },

  deleteAsset: async (projectId: string, assetId: string): Promise<void> => {
    await api.delete(`/projects/${projectId}/timeline/assets/${assetId}`)
  },

  syncCanvas: async (projectId: string, canvasData: Record<string, any>): Promise<TimelineAsset[]> => {
    const response = await api.post<TimelineAsset[]>(`/projects/${projectId}/timeline/sync-canvas`, {
      canvas_data: canvasData,
    })
    return response.data
  },

  updateFromNode: async (projectId: string, data: UpdateFromNodeRequest): Promise<TimelineAsset> => {
    const response = await api.post<TimelineAsset>(`/projects/${projectId}/timeline/update-from-node`, data)
    return response.data
  },
}

export default timelineApi
