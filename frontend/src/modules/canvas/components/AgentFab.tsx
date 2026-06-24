import { useEffect, useRef, useState, useCallback } from 'react'
import { Bot, Sparkles } from 'lucide-react'
import { useCanvasStore } from '../../../shared/store/canvasStore'
import { toast } from '../../../shared/components/Toast'

const FAB_SIZE = 72
const DEFAULT_RIGHT = 24
const DEFAULT_BOTTOM = 80

export function AgentFab() {
  const { agentContext, clearAgentContext } = useCanvasStore()
  const fabRef = useRef<HTMLButtonElement>(null)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [isPressed, setIsPressed] = useState(false)
  const [isInitialized, setIsInitialized] = useState(false)
  const dragStartRef = useRef({ x: 0, y: 0, fabX: 0, fabY: 0, moved: false })

  useEffect(() => {
    const updatePosition = () => {
      const x = window.innerWidth - FAB_SIZE - DEFAULT_RIGHT
      const y = window.innerHeight - FAB_SIZE - DEFAULT_BOTTOM
      setPosition({ x, y })
      setIsInitialized(true)
    }

    updatePosition()
    window.addEventListener('resize', updatePosition)
    return () => window.removeEventListener('resize', updatePosition)
  }, [])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    setIsPressed(true)
    setIsDragging(true)
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      fabX: position.x,
      fabY: position.y,
      moved: false,
    }
  }, [position])

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging) return

    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y

    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      dragStartRef.current.moved = true
    }

    let newX = dragStartRef.current.fabX + dx
    let newY = dragStartRef.current.fabY + dy

    newX = Math.max(8, Math.min(window.innerWidth - FAB_SIZE - 8, newX))
    newY = Math.max(8, Math.min(window.innerHeight - FAB_SIZE - 8, newY))

    setPosition({ x: newX, y: newY })
  }, [isDragging])

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
    setIsPressed(false)

    if (!dragStartRef.current.moved) {
      if (agentContext.length > 0) {
        toast.info(`Agent上下文已包含 ${agentContext.length} 个节点，聊天功能即将上线`)
      } else {
        toast.info('选中节点后点击"加入Agent"来添加到上下文')
      }
    }
  }, [agentContext.length])

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
      document.body.style.cursor = 'grabbing'
      document.body.style.userSelect = 'none'
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [isDragging, handleMouseMove, handleMouseUp])

  const handleClearContext = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    if (agentContext.length > 0) {
      clearAgentContext()
      toast.success('Agent上下文已清空')
    }
  }, [agentContext.length, clearAgentContext])

  if (!isInitialized) return null

  return (
    <div className="fixed z-[999] pointer-events-none" style={{ left: position.x, top: position.y }}>
      {agentContext.length > 0 && (
        <button
          onClick={handleClearContext}
          className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center text-xs font-bold shadow-lg hover:bg-red-600 transition-all pointer-events-auto hover:scale-110 z-10"
          title="清空上下文"
        >
          {agentContext.length}
        </button>
      )}

      <button
        ref={fabRef}
        onMouseDown={handleMouseDown}
        className={`relative pointer-events-auto rounded-full transition-all duration-200 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        style={{
          width: FAB_SIZE,
          height: FAB_SIZE,
          background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 50%, #ec4899 100%)',
          boxShadow: isPressed
            ? '0 0 40px rgba(139, 92, 246, 0.8), 0 0 80px rgba(139, 92, 246, 0.4), inset 0 2px 4px rgba(255, 255, 255, 0.3)'
            : '0 8px 32px rgba(139, 92, 246, 0.5), 0 0 60px rgba(139, 92, 246, 0.2), inset 0 2px 4px rgba(255, 255, 255, 0.3)',
          transform: isPressed ? 'scale(0.95)' : 'scale(1)',
          animation: !isDragging && !isPressed ? 'agentFabBreathe 3s ease-in-out infinite' : 'none',
        }}
      >
        <div
          className="absolute inset-1 rounded-full"
          style={{
            background: 'linear-gradient(180deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 50%)',
          }}
        />

        <div className="absolute inset-0 flex items-center justify-center">
          {agentContext.length > 0 ? (
            <Sparkles size={32} className="text-white animate-pulse" />
          ) : (
            <Bot size={32} className="text-white" />
          )}
        </div>

        <div
          className="absolute inset-0 rounded-full opacity-0 hover:opacity-100 transition-opacity duration-300"
          style={{
            background: 'radial-gradient(circle at center, rgba(255,255,255,0.3) 0%, transparent 70%)',
          }}
        />
      </button>

      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: FAB_SIZE + 20,
          height: FAB_SIZE + 20,
          left: -10,
          top: -10,
          background: 'radial-gradient(circle, rgba(139, 92, 246, 0.3) 0%, transparent 70%)',
          animation: !isDragging && !isPressed ? 'agentFabGlow 3s ease-in-out infinite' : 'none',
        }}
      />

      <style>{`
        @keyframes agentFabBreathe {
          0%, 100% {
            box-shadow: 0 8px 32px rgba(139, 92, 246, 0.5), 0 0 60px rgba(139, 92, 246, 0.2), inset 0 2px 4px rgba(255, 255, 255, 0.3);
          }
          50% {
            box-shadow: 0 12px 48px rgba(139, 92, 246, 0.7), 0 0 80px rgba(139, 92, 246, 0.4), inset 0 2px 4px rgba(255, 255, 255, 0.3);
          }
        }
        @keyframes agentFabGlow {
          0%, 100% {
            opacity: 0.5;
            transform: scale(1);
          }
          50% {
            opacity: 0.8;
            transform: scale(1.1);
          }
        }
      `}</style>
    </div>
  )
}
