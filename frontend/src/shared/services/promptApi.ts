import api from './api'
import type {
  PromptFolder,
  PromptFolderCreate,
  PromptFolderUpdate,
  PromptItem,
  PromptItemCreate,
  PromptItemUpdate,
} from '../types/prompt'

export const promptApi = {
  listFolders: async (): Promise<PromptFolder[]> => {
    const response = await api.get<PromptFolder[]>('/prompts/folders')
    return response.data
  },

  createFolder: async (data: PromptFolderCreate): Promise<PromptFolder> => {
    const response = await api.post<PromptFolder>('/prompts/folders', data)
    return response.data
  },

  updateFolder: async (folderId: string, data: PromptFolderUpdate): Promise<PromptFolder> => {
    const response = await api.put<PromptFolder>(`/prompts/folders/${folderId}`, data)
    return response.data
  },

  deleteFolder: async (folderId: string): Promise<void> => {
    await api.delete(`/prompts/folders/${folderId}`)
  },

  listPrompts: async (folderId?: string, search?: string): Promise<PromptItem[]> => {
    const params: Record<string, string> = {}
    if (folderId) params.folder_id = folderId
    if (search) params.search = search
    const response = await api.get<PromptItem[]>('/prompts', { params })
    return response.data
  },

  getPrompt: async (promptId: string): Promise<PromptItem> => {
    const response = await api.get<PromptItem>(`/prompts/${promptId}`)
    return response.data
  },

  createPrompt: async (data: PromptItemCreate): Promise<PromptItem> => {
    const response = await api.post<PromptItem>('/prompts', data)
    return response.data
  },

  updatePrompt: async (promptId: string, data: PromptItemUpdate): Promise<PromptItem> => {
    const response = await api.put<PromptItem>(`/prompts/${promptId}`, data)
    return response.data
  },

  deletePrompt: async (promptId: string): Promise<void> => {
    await api.delete(`/prompts/${promptId}`)
  },

  // OCR 识别图片中的提示词文字
  ocrPrompt: async (imageUrl: string, model?: string): Promise<{
    positive_prompt: string
    negative_prompt: string
    tags: string[]
    raw: string
  }> => {
    const response = await api.post('/prompts/ocr', { image_url: imageUrl, model })
    return response.data
  },

  // 反推图片内容生成英文提示词
  reversePrompt: async (imageUrl: string, model?: string): Promise<string> => {
    const response = await api.post('/prompts/reverse', { image_url: imageUrl, model })
    return response.data.prompt
  },

  // 从提示词生成图片（生图验证）
  generateFromPrompt: async (
    promptId: string,
    projectId: string
  ): Promise<{ url: string; task_id: string }> => {
    const response = await api.post<{ url: string; task_id: string }>(
      `/prompts/${promptId}/generate`,
      null,
      { params: { project_id: projectId } }
    )
    return response.data
  },
}

export default promptApi
