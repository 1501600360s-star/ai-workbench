import api from './api'
import type {
  Asset,
  AssetFolder,
  AssetFolderCreate,
  AssetFolderUpdate,
  AssetUpdate,
} from '../types/asset'

const assetApi = {
  listFolders: async (projectId: string): Promise<AssetFolder[]> => {
    const response = await api.get(`/projects/${projectId}/assets/folders`)
    return response.data
  },

  createFolder: async (projectId: string, data: AssetFolderCreate): Promise<AssetFolder> => {
    const response = await api.post(`/projects/${projectId}/assets/folders`, data)
    return response.data
  },

  updateFolder: async (
    projectId: string,
    folderId: string,
    data: AssetFolderUpdate
  ): Promise<AssetFolder> => {
    const response = await api.put(
      `/projects/${projectId}/assets/folders/${folderId}`,
      data
    )
    return response.data
  },

  deleteFolder: async (projectId: string, folderId: string): Promise<void> => {
    await api.delete(`/projects/${projectId}/assets/folders/${folderId}`)
  },

  listAssets: async (
    projectId: string,
    folderId?: string,
    type?: string,
    search?: string
  ): Promise<Asset[]> => {
    const params: Record<string, any> = {}
    if (folderId) params.folder_id = folderId
    if (type) params.type = type
    if (search) params.search = search
    const response = await api.get(`/projects/${projectId}/assets`, { params })
    return response.data
  },

  getAsset: async (projectId: string, assetId: string): Promise<Asset> => {
    const response = await api.get(`/assets/${assetId}`, {
      params: { project_id: projectId },
    })
    return response.data
  },

  uploadAssets: async (
    projectId: string,
    files: File[],
    folderId: string = 'default',
    onProgress?: (loaded: number, total: number) => void
  ): Promise<Asset[]> => {
    const formData = new FormData()
    files.forEach((file) => {
      formData.append('files', file)
    })
    formData.append('folder_id', folderId)

    const response = await api.post(`/projects/${projectId}/assets/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          onProgress(progressEvent.loaded, progressEvent.total)
        }
      },
    })
    return response.data
  },

  updateAsset: async (
    projectId: string,
    assetId: string,
    data: AssetUpdate
  ): Promise<Asset> => {
    const response = await api.put(
      `/projects/${projectId}/assets/${assetId}`,
      data
    )
    return response.data
  },

  deleteAsset: async (projectId: string, assetId: string): Promise<void> => {
    await api.delete(`/projects/${projectId}/assets/${assetId}`)
  },
}

export default assetApi
