import api from './api'

export interface CanvasResponse {
  project_id: string
  canvas: Record<string, any>
}

export type GenerateWorkflowMode = 'text-only' | 'text-and-image' | 'full'

export interface GeneratedNode {
  id: string
  type: string
  title: string
  x: number
  y: number
  props: Record<string, any>
}

export interface GeneratedConnection {
  id: string
  fromNodeId: string
  fromPort: string
  toNodeId: string
  toPort: string
  type: string
}

export interface GenerateWorkflowRequest {
  mode: GenerateWorkflowMode
  include_card_ids?: string[]
}

export interface GenerateWorkflowResponse {
  canvas_data: Record<string, any>
  nodes: GeneratedNode[]
  connections: GeneratedConnection[]
}

export const canvasApi = {
  getCanvas: async (projectId: string): Promise<CanvasResponse> => {
    const response = await api.get<CanvasResponse>(`/projects/${projectId}/canvas`)
    return response.data
  },

  saveCanvas: async (projectId: string, canvas: Record<string, any>): Promise<CanvasResponse> => {
    const response = await api.put<CanvasResponse>(`/projects/${projectId}/canvas`, { canvas })
    return response.data
  },

  generateWorkflow: async (
    projectId: string,
    data: GenerateWorkflowRequest
  ): Promise<GenerateWorkflowResponse> => {
    const response = await api.post<GenerateWorkflowResponse>(
      `/projects/${projectId}/generate-workflow`,
      data
    )
    return response.data
  },
}

export default canvasApi
