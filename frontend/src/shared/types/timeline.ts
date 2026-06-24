export interface TimelineAsset {
  id: string
  name: string
  type: 'image' | 'video' | 'audio'
  source_type: 'canvas' | 'upload' | 'generated'
  source_node_id: string
  source_canvas_id: string
  source_node_type: string
  source_cell_id: string
  version: number
  url: string
  thumbnail_url: string
  duration: number
  width: number
  height: number
  metadata: Record<string, any>
  created_at: number
}

export interface TimelineClip {
  id: string
  asset_id: string
  start: number
  duration: number
  trim_start: number
  trim_end: number
  track_id: string
  properties: Record<string, any>
}

export interface TimelineTrack {
  id: string
  name: string
  type: 'video' | 'audio'
  clips: TimelineClip[]
}

export interface TimelineData {
  project_id: string
  tracks: TimelineTrack[]
  assets: TimelineAsset[]
  total_duration: number
}

export type AssetFilterType = 'all' | 'image' | 'video' | 'audio'
