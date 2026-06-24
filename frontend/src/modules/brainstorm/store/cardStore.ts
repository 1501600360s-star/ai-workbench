import { create } from 'zustand'
import type {
  BrainstormCard,
  CardType,
  CardStatus,
  CardCreateRequest,
  CardUpdateRequest,
} from '../../../shared/types/brainstormCard'
import brainstormCardApi from '../../../shared/services/brainstormCardApi'

interface CardStoreState {
  cards: BrainstormCard[]
  selectedCardId: string | null
  filterType: CardType | 'all'
  filterStatus: CardStatus | 'all'
  loading: boolean
  error: string | null

  fetchCards: (projectId: string) => Promise<void>
  createCard: (projectId: string, data: CardCreateRequest) => Promise<BrainstormCard>
  updateCard: (projectId: string, cardId: string, data: CardUpdateRequest) => Promise<void>
  deleteCard: (projectId: string, cardId: string) => Promise<void>
  confirmCard: (projectId: string, cardId: string) => Promise<void>
  syncCard: (projectId: string, cardId: string, canvasId?: string, canvasNodeId?: string) => Promise<void>
  selectCard: (cardId: string | null) => void
  setFilterType: (type: CardType | 'all') => void
  setFilterStatus: (status: CardStatus | 'all') => void
  reset: () => void
}

const initialState = {
  cards: [],
  selectedCardId: null,
  filterType: 'all' as CardType | 'all',
  filterStatus: 'all' as CardStatus | 'all',
  loading: false,
  error: null,
}

export const useCardStore = create<CardStoreState>((set, get) => ({
  ...initialState,

  fetchCards: async (projectId: string) => {
    set({ loading: true, error: null })
    try {
      const { filterType, filterStatus } = get()
      const params: { type?: CardType; status?: CardStatus } = {}
      if (filterType !== 'all') params.type = filterType
      if (filterStatus !== 'all') params.status = filterStatus
      const cards = await brainstormCardApi.listCards(projectId, params)
      set({ cards, loading: false })
    } catch (error: any) {
      set({ error: error.message, loading: false })
      throw error
    }
  },

  createCard: async (projectId: string, data: CardCreateRequest) => {
    try {
      const card = await brainstormCardApi.createCard(projectId, data)
      set((state) => ({
        cards: [card, ...state.cards],
      }))
      return card
    } catch (error: any) {
      set({ error: error.message })
      throw error
    }
  },

  updateCard: async (projectId: string, cardId: string, data: CardUpdateRequest) => {
    try {
      const updatedCard = await brainstormCardApi.updateCard(projectId, cardId, data)
      set((state) => ({
        cards: state.cards.map((c) => (c.id === cardId ? updatedCard : c)),
      }))
    } catch (error: any) {
      set({ error: error.message })
      throw error
    }
  },

  deleteCard: async (projectId: string, cardId: string) => {
    try {
      await brainstormCardApi.deleteCard(projectId, cardId)
      set((state) => ({
        cards: state.cards.filter((c) => c.id !== cardId),
        selectedCardId: state.selectedCardId === cardId ? null : state.selectedCardId,
      }))
    } catch (error: any) {
      set({ error: error.message })
      throw error
    }
  },

  confirmCard: async (projectId: string, cardId: string) => {
    try {
      const updatedCard = await brainstormCardApi.confirmCard(projectId, cardId)
      set((state) => ({
        cards: state.cards.map((c) => (c.id === cardId ? updatedCard : c)),
      }))
    } catch (error: any) {
      set({ error: error.message })
      throw error
    }
  },

  syncCard: async (projectId: string, cardId: string, canvasId?: string, canvasNodeId?: string) => {
    try {
      const updatedCard = await brainstormCardApi.syncCard(projectId, cardId, canvasId, canvasNodeId)
      set((state) => ({
        cards: state.cards.map((c) => (c.id === cardId ? updatedCard : c)),
      }))
    } catch (error: any) {
      set({ error: error.message })
      throw error
    }
  },

  selectCard: (cardId: string | null) => {
    set({ selectedCardId: cardId })
  },

  setFilterType: (type: CardType | 'all') => {
    set({ filterType: type })
  },

  setFilterStatus: (status: CardStatus | 'all') => {
    set({ filterStatus: status })
  },

  reset: () => {
    set(initialState)
  },
}))
