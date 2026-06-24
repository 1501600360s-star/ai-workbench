import { useState, useRef, useEffect } from 'react'
import { Send, Bot, User, Loader2, Sparkles } from 'lucide-react'
import type { ChatMessage } from '../../../shared/types/screenwriting'

interface ChatAreaProps {
  messages: ChatMessage[]
  onSendMessage: (message: string) => void
  isLoading: boolean
  currentStepName: string
  onExtractToCard: (text: string, messageId: string) => void
}

function formatTime(timestamp: number): string {
  const date = new Date(timestamp * 1000)
  const hours = date.getHours().toString().padStart(2, '0')
  const minutes = date.getMinutes().toString().padStart(2, '0')
  return `${hours}:${minutes}`
}

function renderMarkdownSimple(content: string): string {
  let html = content
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code class="bg-muted px-1 py-0.5 rounded text-sm">$1</code>')
    .replace(/\n/g, '<br />')
  return html
}

export default function ChatArea({ messages, onSendMessage, isLoading, currentStepName, onExtractToCard }: ChatAreaProps) {
  const [inputValue, setInputValue] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const [selectionInfo, setSelectionInfo] = useState<{
    text: string
    x: number
    y: number
    messageId: string
  } | null>(null)
  const chatContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  const handleMouseUp = (_e: React.MouseEvent, messageId: string, role: string) => {
    if (role !== 'assistant') return

    setTimeout(() => {
      const selection = window.getSelection()
      const selectedText = selection?.toString().trim()

      if (selectedText && selectedText.length > 0) {
        const range = selection?.getRangeAt(0)
        if (range) {
          const rect = range.getBoundingClientRect()
          const chatRect = chatContainerRef.current?.getBoundingClientRect()
          if (chatRect) {
            setSelectionInfo({
              text: selectedText,
              x: rect.left - chatRect.left + rect.width / 2,
              y: rect.top - chatRect.top - 8,
              messageId,
            })
          }
        }
      }
    }, 0)
  }

  const handleExtractCard = () => {
    if (selectionInfo) {
      onExtractToCard(selectionInfo.text, selectionInfo.messageId)
      setSelectionInfo(null)
      window.getSelection()?.removeAllRanges()
    }
  }

  useEffect(() => {
    const handleClickOutside = () => {
      setSelectionInfo(null)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim() || isLoading) return
    onSendMessage(inputValue.trim())
    setInputValue('')
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="px-6 py-3 border-b border-border bg-card/50">
        <h2 className="text-lg font-semibold">
          <span className="text-orange-400">第 {currentStepName}</span> 步对话
        </h2>
        <p className="text-sm text-muted-foreground mt-0.5">
          与 AI 编剧助手交流，探索你的创意
        </p>
      </div>

      <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-6 space-y-6 relative">
        {selectionInfo && (
          <div
            className="absolute z-50 pointer-events-auto"
            style={{
              left: selectionInfo.x,
              top: selectionInfo.y,
              transform: 'translate(-50%, -100%)',
            }}
          >
            <div className="bg-card border border-border rounded-xl shadow-xl px-3 py-2 flex items-center gap-2 animate-in fade-in zoom-in-95 duration-150">
              <button
                onClick={handleExtractCard}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-orange-500 to-red-600 text-white text-xs font-medium hover:opacity-90 transition-opacity"
              >
                <Sparkles size={14} />
                提取为卡片
              </button>
            </div>
            <div className="absolute left-1/2 -translate-x-1/2 w-3 h-3 bg-card border-r border-b border-border rotate-45" style={{ bottom: -6 }} />
          </div>
        )}

        {messages.length === 0 && !isLoading && (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-orange-500/20 to-red-500/20 flex items-center justify-center mb-4">
              <Bot size={32} className="text-orange-400" />
            </div>
            <h3 className="text-lg font-medium mb-2">开始你的创作之旅</h3>
            <p className="text-sm max-w-md">
              在下方输入框中描述你的想法，AI 编剧助手将引导你完成「{currentStepName}」步骤
            </p>
          </div>
        )}

        {messages.map((message) => {
          const isStreaming =
            isLoading &&
            message.role === 'assistant' &&
            message.id.startsWith('ai_stream_')
          const showThinking = isStreaming && !message.content
          return (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`flex gap-3 max-w-[80%] ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div
                className={`
                  w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center
                  ${message.role === 'user'
                    ? 'bg-blue-500 text-white'
                    : 'bg-gradient-to-br from-orange-500 to-red-600 text-white'
                  }
                `}
              >
                {message.role === 'user' ? <User size={16} /> : <Bot size={16} />}
              </div>
              <div className="flex flex-col gap-1">
                <div
                  onMouseUp={(e) => handleMouseUp(e, message.id, message.role)}
                  className={`
                    px-4 py-3 rounded-2xl text-sm leading-relaxed select-text
                    ${message.role === 'user'
                      ? 'bg-blue-500/10 text-foreground rounded-tr-sm'
                      : 'bg-card border border-border rounded-tl-sm cursor-text'
                    }
                  `}
                >
                  {showThinking ? (
                    <div className="flex items-center gap-2">
                      <Loader2 size={16} className="animate-spin text-orange-400" />
                      <span className="text-sm text-muted-foreground">AI 正在思考中...</span>
                    </div>
                  ) : (
                    <>
                      <span
                        dangerouslySetInnerHTML={{ __html: renderMarkdownSimple(message.content) }}
                      />
                      {isStreaming && message.content && (
                        <span className="inline-block w-2 h-4 ml-0.5 bg-orange-400 animate-pulse align-middle" />
                      )}
                    </>
                  )}
                </div>
                <span className={`text-xs text-muted-foreground ${message.role === 'user' ? 'text-right' : ''}`}>
                  {formatTime(message.timestamp)}
                </span>
              </div>
            </div>
          </div>
          )
        })}

        {isLoading && !messages.some((m) => m.id.startsWith('ai_stream_')) && (
          <div className="flex justify-start">
            <div className="flex gap-3 max-w-[80%]">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-500 to-red-600 text-white flex-shrink-0 flex items-center justify-center">
                <Bot size={16} />
              </div>
              <div className="flex flex-col gap-1">
                <div className="px-4 py-3 rounded-2xl bg-card border border-border rounded-tl-sm">
                  <div className="flex items-center gap-2">
                    <Loader2 size={16} className="animate-spin text-orange-400" />
                    <span className="text-sm text-muted-foreground">AI 正在思考中...</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 border-t border-border bg-card/50">
        <form onSubmit={handleSubmit} className="flex gap-3">
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入你的想法...（Enter 发送，Shift+Enter 换行）"
            className="flex-1 px-4 py-3 bg-background border border-border rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500/50 text-sm"
            rows={2}
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!inputValue.trim() || isLoading}
            className="px-5 py-3 bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-xl hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-2 font-medium"
          >
            <Send size={18} />
            发送
          </button>
        </form>
      </div>
    </div>
  )
}
