import api from './api'
import type {
  ScreenwritingState,
  ChatMessage,
  ChatRequest,
  StepUpdateRequest,
} from '../types/screenwriting'

export interface StreamCallbacks {
  onChunk: (content: string) => void
  onDone: (message: ChatMessage) => void
  onError: (message: string) => void
}

const screenwritingApi = {
  getState: async (projectId: string): Promise<ScreenwritingState> => {
    const response = await api.get(`/projects/${projectId}/screenwriting`)
    return response.data
  },

  updateStep: async (
    projectId: string,
    stepId: number,
    data: StepUpdateRequest,
  ): Promise<ScreenwritingState> => {
    const response = await api.put(
      `/projects/${projectId}/screenwriting/step/${stepId}`,
      data,
    )
    return response.data
  },

  getMessages: async (
    projectId: string,
    stepId: number,
  ): Promise<ChatMessage[]> => {
    const response = await api.get(
      `/projects/${projectId}/screenwriting/messages?step_id=${stepId}`,
    )
    return response.data
  },

  sendMessage: async (
    projectId: string,
    message: string,
    stepId?: number,
  ): Promise<ChatMessage> => {
    const body: ChatRequest = { message }
    if (stepId !== undefined) {
      body.step_id = stepId
    }
    const response = await api.post(
      `/projects/${projectId}/screenwriting/chat`,
      body,
    )
    return response.data
  },

  /**
   * 流式发送消息，通过 SSE 增量返回 AI 内容。
   * 使用 fetch + ReadableStream 解析 text/event-stream。
   */
  sendMessageStream: async (
    projectId: string,
    message: string,
    stepId: number,
    callbacks: StreamCallbacks,
  ): Promise<void> => {
    const body: ChatRequest = { message, step_id: stepId }
    // 使用相对路径，由 vite 代理转发到后端
    const url = `/api/projects/${projectId}/screenwriting/chat/stream`

    let response: Response
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      })
    } catch (e: any) {
      callbacks.onError(`网络请求失败: ${e?.message || String(e)}`)
      return
    }

    if (!response.ok) {
      let detail = `HTTP ${response.status}`
      try {
        const errData = await response.json()
        if (errData?.detail) detail = errData.detail
      } catch {
        // ignore
      }
      callbacks.onError(detail)
      return
    }

    if (!response.body) {
      callbacks.onError('响应体为空')
      return
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder('utf-8')
    let buffer = ''

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })

        // 按 SSE 事件分隔符解析
        const events = buffer.split('\n\n')
        buffer = events.pop() || ''

        for (const evt of events) {
          const trimmed = evt.trim()
          if (!trimmed) continue
          let dataLine = ''
          for (const line of trimmed.split('\n')) {
            if (line.startsWith('data: ')) {
              dataLine = line.slice(6)
            } else if (line.startsWith('data:')) {
              dataLine = line.slice(5)
            }
          }
          if (!dataLine) continue
          try {
            const payload = JSON.parse(dataLine)
            if (payload.type === 'chunk' && typeof payload.content === 'string') {
              callbacks.onChunk(payload.content)
            } else if (payload.type === 'done' && payload.message) {
              callbacks.onDone(payload.message as ChatMessage)
            } else if (payload.type === 'error' && typeof payload.message === 'string') {
              callbacks.onError(payload.message)
            }
          } catch {
            // 忽略无法解析的事件
          }
        }
      }
      // 处理尾部残留
      const trimmed = buffer.trim()
      if (trimmed) {
        let dataLine = ''
        for (const line of trimmed.split('\n')) {
          if (line.startsWith('data: ')) {
            dataLine = line.slice(6)
          } else if (line.startsWith('data:')) {
            dataLine = line.slice(5)
          }
        }
        if (dataLine) {
          try {
            const payload = JSON.parse(dataLine)
            if (payload.type === 'done' && payload.message) {
              callbacks.onDone(payload.message as ChatMessage)
            } else if (payload.type === 'error') {
              callbacks.onError(payload.message)
            }
          } catch {
            // ignore
          }
        }
      }
    } catch (e: any) {
      callbacks.onError(`流读取失败: ${e?.message || String(e)}`)
    }
  },

  nextStep: async (projectId: string): Promise<ScreenwritingState> => {
    const response = await api.post(
      `/projects/${projectId}/screenwriting/next-step`,
    )
    return response.data
  },

  prevStep: async (projectId: string): Promise<ScreenwritingState> => {
    const response = await api.post(
      `/projects/${projectId}/screenwriting/prev-step`,
    )
    return response.data
  },

  goToStep: async (
    projectId: string,
    stepId: number,
  ): Promise<ScreenwritingState> => {
    const response = await api.post(
      `/projects/${projectId}/screenwriting/go-to-step?step_id=${stepId}`,
    )
    return response.data
  },
}

export default screenwritingApi
