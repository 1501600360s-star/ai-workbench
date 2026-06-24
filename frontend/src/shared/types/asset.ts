export interface AssetFolder {
  id: string
  name: string
  parent_id: string | null
  created_at: number
}

export interface AssetFolderCreate {
  name: string
  parent_id: string | null
}

export interface AssetFolderUpdate {
  name?: string
  parent_id?: string | null
}

export interface Asset {
  id: string
  name: string
  type: 'image' | 'video' | 'audio' | 'other'
  folder_id: string
  file_path: string
  url: string
  thumbnail_url: string
  size: number
  width: number
  height: number
  duration: number
  metadata: Record<string, any>
  source: string
  source_node_id: string
  created_at: number
  updated_at: number
}

export interface AssetUpdate {
  name?: string
  folder_id?: string
  metadata?: Record<string, any>
}

export interface UploadingFile {
  id: string
  file: File
  progress: number
  status: 'pending' | 'uploading' | 'success' | 'error'
  error?: string
  asset?: Asset
}

export type ViewMode = 'grid' | 'list'
