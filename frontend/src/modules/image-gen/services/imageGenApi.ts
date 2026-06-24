import api from '../../../shared/services/api'

// 生图历史项
export interface ImageGenItem {
  id: string
  url: string
  prompt: string
  negative_prompt: string
  width: number
  height: number
  model: string
  created_at: number
}

// 生图请求参数
export interface GenerateImageParams {
  prompt: string
  negative_prompt?: string
  width: number
  height: number
  model?: string
  engine: 'local' | 'cloud'
}

// 生图响应
export interface GenerateImageResponse {
  id: string
  url: string
  prompt: string
  negative_prompt: string
  width: number
  height: number
  model: string
  created_at: number
}

const imageGenApi = {
  // 调用后端图片生成 API
  generateImage: async (
    projectId: string,
    params: GenerateImageParams
  ): Promise<GenerateImageResponse> => {
    const response = await api.post<GenerateImageResponse>(
      `/projects/${projectId}/image-gen/generate`,
      params
    )
    return response.data
  },

  // 获取生图历史
  getHistory: async (projectId: string): Promise<ImageGenItem[]> => {
    const response = await api.get<ImageGenItem[]>(
      `/projects/${projectId}/image-gen/history`
    )
    return response.data
  },

  // 保存生图历史
  saveHistory: async (
    projectId: string,
    history: ImageGenItem[]
  ): Promise<{ success: boolean }> => {
    const response = await api.put<{ success: boolean }>(
      `/projects/${projectId}/image-gen/history`,
      { history }
    )
    return response.data
  },
}

export default imageGenApi
