import { useEffect, useRef, useState, useCallback } from 'react'
import { Play, Copy, Trash2, Sparkles, Loader2 } from 'lucide-react'
import { useEditor } from 'tldraw'
import { useCanvasStore } from '../../../shared/store/canvasStore'
import { toast } from '../../../shared/components/Toast'

const CUSTOM_NODE_TYPES = [
  'text-node',
  'image-node',
  'video-node',
  'storyboard-node',
  'audio-node',
  'script-generator-node',
] as const

const RUNNABLE_TYPES = ['image-node', 'video-node', 'audio-node', 'script-generator-node']

interface ToolbarPosition {
  x: number
  y: number
  visible: boolean
}

export function NodeFloatingToolbar() {
  const editor = useEditor()
  const { selectedNodeId, selectedNodeData } = useCanvasStore()
  const toolbarRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<ToolbarPosition>({ x: 0, y: 0, visible: false })
  const [isRunning, setIsRunning] = useState(false)
  const rafRef = useRef<number | null>(null)

  const updatePosition = useCallback(() => {
    if (!editor || !selectedNodeId) {
      setPosition(prev => prev.visible ? { ...prev, visible: false } : prev)
      return
    }

    const shape = editor.getShape(selectedNodeId as any)
    if (!shape) {
      setPosition(prev => prev.visible ? { ...prev, visible: false } : prev)
      return
    }

    const bounds = (editor as any).getShapePageBounds(shape)
    if (!bounds) {
      setPosition(prev => prev.visible ? { ...prev, visible: false } : prev)
      return
    }

    const camera = editor.getCamera()
    const screenX = bounds.x * camera.z + camera.x
    const screenY = bounds.y * camera.z + camera.y
    const screenW = bounds.w * camera.z

    const toolbarWidth = toolbarRef.current?.offsetWidth || 240
    const toolbarHeight = toolbarRef.current?.offsetHeight || 48

    const x = screenX + screenW / 2 - toolbarWidth / 2
    const y = screenY - toolbarHeight - 12

    setPosition({ x, y, visible: true })
  }, [editor, selectedNodeId])

  useEffect(() => {
    if (!selectedNodeId || !CUSTOM_NODE_TYPES.includes(selectedNodeData?.nodeType as any)) {
      setPosition(prev => prev.visible ? { ...prev, visible: false } : prev)
      return
    }

    updatePosition()

    const handleCameraChange = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      rafRef.current = requestAnimationFrame(updatePosition)
    }

    const unsubscribe = editor.store.listen(handleCameraChange, { scope: 'session' })

    const handleResize = () => updatePosition()
    window.addEventListener('resize', handleResize)

    return () => {
      unsubscribe()
      window.removeEventListener('resize', handleResize)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [editor, selectedNodeId, selectedNodeData, updatePosition])

  useEffect(() => {
    const timer = setTimeout(updatePosition, 50)
    return () => clearTimeout(timer)
  }, [updatePosition, selectedNodeId])

  const handleRun = useCallback(() => {
    if (!selectedNodeId || !editor || !selectedNodeData) return

    setIsRunning(true)

    editor.updateShape({
      id: selectedNodeId as any,
      type: selectedNodeData.nodeType as any,
      props: {
        ...selectedNodeData,
        status: 'running',
        config: {
          ...selectedNodeData.config,
          currentTaskId: '',
        },
      },
    } as any)

    setTimeout(() => {
      setIsRunning(false)
      toast.success('节点已开始运行')
    }, 1000)
  }, [editor, selectedNodeId, selectedNodeData])

  const handleCopy = useCallback(() => {
    if (!selectedNodeId || !editor) return
    editor.select(selectedNodeId as any)
    document.execCommand('copy')
    toast.success('节点已复制')
  }, [editor, selectedNodeId])

  const handleDelete = useCallback(() => {
    if (!selectedNodeId || !editor) return
    editor.deleteShapes([selectedNodeId as any])
    toast.success('节点已删除')
  }, [editor, selectedNodeId])

  const handleAddToAgent = useCallback(() => {
    if (!selectedNodeData) return
    const { addToAgentContext } = useCanvasStore.getState()
    addToAgentContext({
      id: selectedNodeData.shapeId || selectedNodeData.nodeId,
      type: selectedNodeData.nodeType,
      title: selectedNodeData.title,
      data: selectedNodeData,
      addedAt: Date.now(),
    })
    toast.success('已加入Agent上下文')
  }, [selectedNodeData])

  const isRunnable = selectedNodeData && RUNNABLE_TYPES.includes(selectedNodeData.nodeType)

  if (!position.visible || !selectedNodeData) return null

  return (
    <div
      ref={toolbarRef}
      className="fixed z-[1000] flex items-center gap-1 px-2 py-1.5 rounded-xl shadow-2xl floating-toolbar-animate"
      style={{
        left: position.x,
        top: position.y,
        background: 'rgba(20, 20, 40, 0.85)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(139, 92, 246, 0.1)',
      }}
    >
      {isRunnable && (
        <button
          onClick={handleRun}
          disabled={isRunning}
          className="flex items-center justify-center w-9 h-9 rounded-lg transition-all duration-200 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed group"
          title="运行节点"
        >
          {isRunning ? (
            <Loader2 size={18} className="text-green-400 animate-spin" />
          ) : (
            <Play size={18} className="text-green-400 fill-green-400 group-hover:scale-110 transition-transform" />
          )}
        </button>
      )}

      <button
        onClick={handleCopy}
        className="flex items-center justify-center w-9 h-9 rounded-lg transition-all duration-200 hover:bg-white/10 group"
        title="复制节点"
      >
        <Copy size={18} className="text-white/70 group-hover:text-white group-hover:scale-110 transition-all" />
      </button>

      <button
        onClick={handleDelete}
        className="flex items-center justify-center w-9 h-9 rounded-lg transition-all duration-200 hover:bg-red-500/20 group"
        title="删除节点"
      >
        <Trash2 size={18} className="text-white/70 group-hover:text-red-400 group-hover:scale-110 transition-all" />
      </button>

      <div className="w-px h-6 bg-white/10 mx-1" />

      <button
        onClick={handleAddToAgent}
        className="flex items-center gap-1.5 h-9 px-3 rounded-lg transition-all duration-200 hover:scale-105 active:scale-95"
        style={{
          background: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 50%, #a855f7 100%)',
          boxShadow: '0 4px 12px rgba(139, 92, 246, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
        }}
        title="加入Agent"
      >
        <Sparkles size={16} className="text-white" />
        <span className="text-sm font-medium text-white">加入Agent</span>
      </button>

      <style>{`
        @keyframes floatingToolbarIn {
          from {
            opacity: 0;
            transform: translateY(8px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .floating-toolbar-animate {
          animation: floatingToolbarIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>
    </div>
  )
}
