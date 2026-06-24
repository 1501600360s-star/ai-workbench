import api from './api'
import type {
  BrainstormCard,
  CardCreateRequest,
  CardUpdateRequest,
  CardType,
  CardStatus,
} from '../types/brainstormCard'

const brainstormCardApi = {
  listCards: async (
    projectId: string,
    params?: { type?: CardType; status?: CardStatus },
  ): Promise<BrainstormCard[]> => {
    const searchParams = new URLSearchParams()
    if (params?.type) searchParams.set('type', params.type)
    if (params?.status) searchParams.set('status', params.status)
    const query = searchParams.toString()
    const response = await api.get(
      `/projects/${projectId}/cards${query ? `?${query}` : ''}`,
    )
    return response.data
  },

  getCard: async (projectId: string, cardId: string): Promise<BrainstormCard> => {
    const response = await api.get(`/projects/${projectId}/cards/${cardId}`)
    return response.data
  },

  createCard: async (
    projectId: string,
    data: CardCreateRequest,
  ): Promise<BrainstormCard> => {
    const response = await api.post(`/projects/${projectId}/cards`, data)
    return response.data
  },

  updateCard: async (
    projectId: string,
    cardId: string,
    data: CardUpdateRequest,
  ): Promise<BrainstormCard> => {
    const response = await api.put(`/projects/${projectId}/cards/${cardId}`, data)
    return response.data
  },

  deleteCard: async (projectId: string, cardId: string): Promise<void> => {
    await api.delete(`/projects/${projectId}/cards/${cardId}`)
  },

  confirmCard: async (
    projectId: string,
    cardId: string,
  ): Promise<BrainstormCard> => {
    const response = await api.post(
      `/projects/${projectId}/cards/${cardId}/confirm`,
    )
    return response.data
  },

  syncCard: async (
    projectId: string,
    cardId: string,
    canvasId?: string,
    canvasNodeId?: string,
  ): Promise<BrainstormCard> => {
    const searchParams = new URLSearchParams()
    if (canvasId) searchParams.set('canvas_id', canvasId)
    if (canvasNodeId) searchParams.set('canvas_node_id', canvasNodeId)
    const query = searchParams.toString()
    const response = await api.post(
      `/projects/${projectId}/cards/${cardId}/sync${query ? `?${query}` : ''}`,
    )
    return response.data
  },
}

export default brainstormCardApi
