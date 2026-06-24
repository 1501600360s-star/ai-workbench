import { create } from 'zustand'
import type {
  WorkflowStep,
  ChatMessage,
  ScreenwritingState,
} from '../../../shared/types/screenwriting'
import screenwritingApi from '../../../shared/services/screenwritingApi'

interface ScreenwritingStoreState {
  currentStep: number
  steps: WorkflowStep[]
  messages: ChatMessage[]
  loading: boolean
  sendingMessage: boolean
  error: string | null

  fetchState: (projectId: string) => Promise<void>
  fetchMessages: (projectId: string, stepId: number) => Promise<void>
  sendMessage: (projectId: string, message: string) => Promise<void>
  nextStep: (projectId: string) => Promise<void>
  prevStep: (projectId: string) => Promise<void>
  goToStep: (projectId: string, stepId: number) => Promise<void>
  updateStepSummary: (
    projectId: string,
    stepId: number,
    summary: string,
  ) => Promise<void>
  reset: () => void
}

const initialState = {
  currentStep: 0,
  steps: [],
  messages: [],
  loading: false,
  sendingMessage: false,
  error: null,
}

export const useScreenwritingStore = create<ScreenwritingStoreState>((set, get) => ({
  ...initialState,

  fetchState: async (projectId: string) => {
    set({ loading: true, error: null })
    try {
      const state: ScreenwritingState = await screenwritingApi.getState(projectId)
      set({
        currentStep: state.current_step,
        steps: state.steps,
        loading: false,
      })
      if (state.steps.length > 0) {
        await get().fetchMessages(projectId, state.current_step)
      }
    } catch (error: any) {
      set({ error: error.message, loading: false })
      throw error
    }
  },

  fetchMessages: async (projectId: string, stepId: number) => {
    try {
      const messages = await screenwritingApi.getMessages(projectId, stepId)
      set({ messages })
    } catch (error: any) {
      set({ error: error.message })
      throw error
    }
  },

  sendMessage: async (projectId: string, message: string) => {
    const { currentStep, messages } = get()
    const tempUserMsg: ChatMessage = {
      id: `temp_${Date.now()}`,
      role: 'user',
      content: message,
      timestamp: Date.now() / 1000,
      step_id: currentStep,
    }
    // 创建一个占位的 AI 消息，用于流式增量更新
    const tempAiId = `ai_stream_${Date.now()}`
    const tempAiMsg: ChatMessage = {
      id: tempAiId,
      role: 'assistant',
      content: '',
      timestamp: Date.now() / 1000,
      step_id: currentStep,
    }
    set({
      messages: [...messages, tempUserMsg, tempAiMsg],
      sendingMessage: true,
    })

    try {
      await screenwritingApi.sendMessageStream(
        projectId,
        message,
        currentStep,
        {
          onChunk: (content: string) => {
            // 增量追加到占位 AI 消息
            set((state) => ({
              messages: state.messages.map((m) =>
                m.id === tempAiId
                  ? { ...m, content: m.content + content }
                  : m
              ),
            }))
          },
          onDone: (aiMessage: ChatMessage) => {
            // 用后端返回的正式消息替换占位消息
            set((state) => ({
              messages: state.messages
                .filter((m) => m.id !== tempAiId)
                .concat(aiMessage),
              sendingMessage: false,
            }))
          },
          onError: (errMsg: string) => {
            set((state) => ({
              messages: state.messages.map((m) =>
                m.id === tempAiId
                  ? {
                      ...m,
                      content:
                        (m.content ? m.content + '\n\n' : '') +
                        `[错误] ${errMsg}`,
                    }
                  : m
              ),
              sendingMessage: false,
              error: errMsg,
            }))
          },
        },
      )
    } catch (error: any) {
      // 兜底：移除占位 AI 消息
      set((state) => ({
        messages: state.messages.filter((m) => m.id !== tempAiId),
        sendingMessage: false,
        error: error.message,
      }))
      throw error
    }
  },

  nextStep: async (projectId: string) => {
    set({ loading: true, error: null })
    try {
      const state = await screenwritingApi.nextStep(projectId)
      set({
        currentStep: state.current_step,
        steps: state.steps,
        loading: false,
      })
      await get().fetchMessages(projectId, state.current_step)
    } catch (error: any) {
      set({ error: error.message, loading: false })
      throw error
    }
  },

  prevStep: async (projectId: string) => {
    set({ loading: true, error: null })
    try {
      const state = await screenwritingApi.prevStep(projectId)
      set({
        currentStep: state.current_step,
        steps: state.steps,
        loading: false,
      })
      await get().fetchMessages(projectId, state.current_step)
    } catch (error: any) {
      set({ error: error.message, loading: false })
      throw error
    }
  },

  goToStep: async (projectId: string, stepId: number) => {
    const { steps } = get()
    const targetStep = steps.find((s) => s.id === stepId)
    if (!targetStep || targetStep.status === 'pending') {
      return
    }
    set({ loading: true, error: null })
    try {
      const state = await screenwritingApi.goToStep(projectId, stepId)
      set({
        currentStep: state.current_step,
        steps: state.steps,
        loading: false,
      })
      await get().fetchMessages(projectId, state.current_step)
    } catch (error: any) {
      set({ error: error.message, loading: false })
      throw error
    }
  },

  updateStepSummary: async (
    projectId: string,
    stepId: number,
    summary: string,
  ) => {
    try {
      const state = await screenwritingApi.updateStep(projectId, stepId, {
        summary,
      })
      set({
        steps: state.steps,
      })
    } catch (error: any) {
      set({ error: error.message })
      throw error
    }
  },

  reset: () => {
    set(initialState)
  },
}))
