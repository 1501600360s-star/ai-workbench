/**
 * WebSocket 服务
 * 管理与后端的 WebSocket 连接，支持自动重连
 */

type MessageHandler = (data: any) => void
type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error'

interface WebSocketServiceOptions {
  projectId: string
  onConnect?: () => void
  onDisconnect?: () => void
  onError?: (error: Event) => void
  onMessage?: (type: string, data: any) => void
}

class WebSocketService {
  private ws: WebSocket | null = null
  private projectId: string
  private reconnectAttempts = 0
  private maxReconnectAttempts = 5
  private reconnectDelay = 1000
  private pingInterval: ReturnType<typeof setInterval> | null = null
  private listeners: Map<string, Set<MessageHandler>> = new Map()
  private status: ConnectionStatus = 'disconnected'
  private statusListeners: Set<(status: ConnectionStatus) => void> = new Set()
  private onConnect?: () => void
  private onDisconnect?: () => void
  private onError?: (error: Event) => void
  private onMessage?: (type: string, data: any) => void

  constructor(options: WebSocketServiceOptions) {
    this.projectId = options.projectId
    this.onConnect = options.onConnect
    this.onDisconnect = options.onDisconnect
    this.onError = options.onError
    this.onMessage = options.onMessage
  }

  private setStatus(status: ConnectionStatus) {
    this.status = status
    this.statusListeners.forEach((listener) => listener(status))
  }

  connect() {
    if (this.ws?.readyState === WebSocket.OPEN) {
      return
    }

    this.setStatus('connecting')
    
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = window.location.host
    const wsUrl = `${protocol}//${host}/ws/${this.projectId}`

    try {
      this.ws = new WebSocket(wsUrl)

      this.ws.onopen = () => {
        this.setStatus('connected')
        this.reconnectAttempts = 0
        this.startPing()
        this.onConnect?.()
      }

      this.ws.onclose = () => {
        this.setStatus('disconnected')
        this.stopPing()
        this.onDisconnect?.()
        
        // 自动重连
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
          const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts)
          this.reconnectAttempts++
          console.log(`WebSocket reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`)
          setTimeout(() => this.connect(), delay)
        }
      }

      this.ws.onerror = (error) => {
        this.setStatus('error')
        this.onError?.(error)
      }

      this.ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data)
          this.handleMessage(message)
        } catch (e) {
          console.error('Failed to parse WebSocket message:', e)
        }
      }
    } catch (error) {
      console.error('WebSocket connection error:', error)
      this.setStatus('error')
    }
  }

  private handleMessage(message: any) {
    const { type, ...data } = message

    // 触发全局消息处理器
    this.onMessage?.(type, data)

    // 触发类型特定的监听器
    if (type) {
      const handlers = this.listeners.get(type)
      if (handlers) {
        handlers.forEach((handler) => handler(data))
      }
    }

    // 触发所有消息的监听器
    const allHandlers = this.listeners.get('*')
    if (allHandlers) {
      allHandlers.forEach((handler) => handler(message))
    }
  }

  private startPing() {
    this.pingInterval = setInterval(() => {
      this.send({ type: 'ping' })
    }, 25000) // 25秒 ping 一次
  }

  private stopPing() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval)
      this.pingInterval = null
    }
  }

  send(message: object) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message))
    }
  }

  subscribe(type: string, handler: MessageHandler) {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set())
    }
    this.listeners.get(type)!.add(handler)

    // 返回取消订阅函数
    return () => {
      this.listeners.get(type)?.delete(handler)
    }
  }

  onStatusChange(handler: (status: ConnectionStatus) => void) {
    this.statusListeners.add(handler)
    // 立即触发一次当前状态
    handler(this.status)
    
    return () => {
      this.statusListeners.delete(handler)
    }
  }

  getStatus(): ConnectionStatus {
    return this.status
  }

  disconnect() {
    this.stopPing()
    this.reconnectAttempts = this.maxReconnectAttempts // 防止自动重连
    this.ws?.close()
    this.ws = null
  }
}

// WebSocket 服务实例管理
let wsServiceInstance: WebSocketService | null = null

export function getWebSocketService(projectId: string): WebSocketService {
  if (wsServiceInstance) {
    if (wsServiceInstance['projectId'] !== projectId) {
      wsServiceInstance.disconnect()
      wsServiceInstance = new WebSocketService({ projectId })
    }
  } else {
    wsServiceInstance = new WebSocketService({ projectId })
  }
  return wsServiceInstance
}

export function disconnectWebSocket() {
  wsServiceInstance?.disconnect()
  wsServiceInstance = null
}

export type { WebSocketService, ConnectionStatus, WebSocketServiceOptions }
