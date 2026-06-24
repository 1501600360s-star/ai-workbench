import { useEffect, useRef, useState, useLayoutEffect } from 'react'
import { Copy, Trash2, BookmarkPlus, RotateCcw, Film, Check, Loader2 } from 'lucide-react'
import { useCanvasStore } from '../../../shared/store/canvasStore'
import { useEditor } from 'tldraw'
import { useProjectStore } from '../../../shared/store/projectStore'
import { useTimelineStore } from '../../timeline/store/timelineStore'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../../../shared/store/useAppStore'
import { toast } from '../../../shared/components/Toast'

type UpdateStatus = 'idle' | 'updating' | 'success' | 'error'

export function NodeContextMenu() {
  const editor = useEditor()
  const navigate = useNavigate()
  const { currentProjectId } = useProjectStore()
  const { updateAssetFromNode } = useTimelineStore()
  const { setActiveModule } = useAppStore()
  const { contextMenu, closeContextMenu, setSaveAsPromptModalOpen } = useCanvasStore()
  const menuRef = useRef<HTMLDivElement>(null)
  const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 })
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus>('idle')

  const { isOpen, x, y, shapeType, shapeId, shapeProps } = contextMenu

  useLayoutEffect(() => {
    if (isOpen && menuRef.current) {
      const menuWidth = 220
      const menuHeight = 300
      const padding = 10
      
      let posX = x
      let posY = y
      
      if (posX + menuWidth > window.innerWidth - padding) {
        posX = window.innerWidth - menuWidth - padding
      }
      if (posY + menuHeight > window.innerHeight - padding) {
        posY = window.innerHeight - menuHeight - padding
      }
      if (posX < padding) posX = padding
      if (posY < padding) posY = padding
      
      setMenuPosition({ x: posX, y: posY })
    }
  }, [isOpen, x, y])

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeContextMenu()
      }
    }

    const handleMouseDown = (e: MouseEvent) => {
      if (isOpen && menuRef.current && !menuRef.current.contains(e.target as Node)) {
        closeContextMenu()
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleMouseDown, true)
      document.addEventListener('keydown', handleEscape, true)
      setUpdateStatus('idle')
    }

    return () => {
      document.removeEventListener('mousedown', handleMouseDown, true)
      document.removeEventListener('keydown', handleEscape, true)
    }
  }, [isOpen, closeContextMenu])

  const handleCopy = () => {
    if (!shapeId || !editor) return
    editor.select(shapeId as any)
    document.execCommand('copy')
    closeContextMenu()
  }

  const handleDelete = () => {
    if (!shapeId || !editor) return
    editor.select(shapeId as any)
    editor.deleteShapes([shapeId as any])
    closeContextMenu()
  }

  const handleSaveAsPrompt = () => {
    closeContextMenu()
    setSaveAsPromptModalOpen(true)
  }

  const handleRegenerate = () => {
    if (!shapeId || !editor || !shapeProps) return
    const isVideo = shapeType === 'video-node'
    const isAudio = shapeType === 'audio-node'
    const isScript = shapeType === 'script-generator-node'
    editor.updateShape({
      id: shapeId,
      type: shapeType as any,
      props: {
        ...shapeProps,
        status: 'idle',
        config: {
          ...shapeProps.config,
          images: isVideo || isAudio || isScript ? undefined : [],
          videos: isVideo ? [] : undefined,
          audioUrl: isAudio ? '' : undefined,
          generatedScript: isScript ? '' : undefined,
          currentTaskId: '',
        },
      },
    } as any)
    closeContextMenu()
  }

  const handleUpdateToTimeline = async () => {
    if (!shapeProps || !currentProjectId) return

    setUpdateStatus('updating')

    try {
      const nodeId = shapeProps.nodeId || shapeId
      const nodeTitle = shapeProps.title || '未命名'
      const config = shapeProps.config || {}

      let url = ''
      let thumbnailUrl = ''
      let duration = 3.0
      let width = 512
      let height = 512
      let cellId = ''
      const metadata: Record<string, any> = {
        nodeStatus: shapeProps.status || 'success',
      }

      if (shapeType === 'image-node') {
        const images = config.images || []
        if (images.length > 0) {
          url = images[images.length - 1]
          thumbnailUrl = url
        }
        width = config.width || 512
        height = config.height || 512
      } else if (shapeType === 'video-node') {
        const videos = config.videos || []
        if (videos.length > 0) {
          url = videos[videos.length - 1]
        }
        duration = config.duration || 5.0
        width = config.width || 512
        height = config.height || 512
      } else if (shapeType === 'storyboard-node') {
        const cells = config.cells || []
        if (cells.length > 0) {
          const cell = cells[0]
          url = cell.imageUrl || ''
          thumbnailUrl = url
          duration = cell.duration || 3.0
          cellId = cell.id || ''
          metadata.cellIndex = cell.index || 0
          metadata.cellDescription = cell.description || ''
        }
        width = config.width || 512
        height = config.height || 512
      }

      if (!url) {
        setUpdateStatus('error')
        setTimeout(() => setUpdateStatus('idle'), 2000)
        return
      }

      const result = await updateAssetFromNode(currentProjectId, {
        node_id: nodeId,
        node_type: shapeType as string,
        node_title: nodeTitle,
        url,
        thumbnail_url: thumbnailUrl,
        duration,
        width,
        height,
        cell_id: cellId,
        metadata,
      })

      if (result) {
        setUpdateStatus('success')
        toast.success('已更新到分镜素材库')
        setTimeout(() => {
          setUpdateStatus('idle')
          closeContextMenu()
        }, 1500)
      } else {
        setUpdateStatus('error')
        toast.error('更新到分镜素材库失败')
        setTimeout(() => setUpdateStatus('idle'), 2000)
      }
    } catch (error) {
      console.error('Failed to update to timeline:', error)
      setUpdateStatus('error')
      toast.error('更新到分镜素材库失败')
      setTimeout(() => setUpdateStatus('idle'), 2000)
    }
  }

  const handleGoToTimeline = () => {
    setActiveModule('timeline')
    navigate('/timeline')
    closeContextMenu()
  }

  if (!isOpen) return null

  const menuItems = []

  if (shapeType === 'text-node' || shapeType === 'image-node' || shapeType === 'video-node' || shapeType === 'audio-node' || shapeType === 'script-generator-node') {
    menuItems.push({
      key: 'copy',
      label: '复制节点',
      icon: Copy,
      onClick: handleCopy,
    })
  }

  if (shapeType === 'text-node') {
    menuItems.push({
      key: 'save-as-prompt',
      label: '存为提示词模板',
      icon: BookmarkPlus,
      onClick: handleSaveAsPrompt,
    })
  }

  if (shapeType === 'image-node' || shapeType === 'video-node' || shapeType === 'storyboard-node') {
    const hasResult = shapeProps?.config?.images?.length > 0 ||
      shapeProps?.config?.videos?.length > 0 ||
      (shapeProps?.config?.cells || []).some((c: any) => c.imageUrl)

    if (hasResult) {
      menuItems.push({
        key: 'update-to-timeline',
        label: updateStatus === 'success' ? '已更新到分镜' : updateStatus === 'error' ? '更新失败' : '更新到分镜',
        icon: updateStatus === 'updating' ? Loader2 : updateStatus === 'success' ? Check : Film,
        onClick: handleUpdateToTimeline,
        disabled: updateStatus === 'updating' || updateStatus === 'success',
        iconClass: updateStatus === 'updating' ? 'animate-spin' : '',
        success: updateStatus === 'success',
        error: updateStatus === 'error',
      })
      menuItems.push({
        key: 'go-to-timeline',
        label: '跳转到分镜编排',
        icon: Film,
        onClick: handleGoToTimeline,
      })
      menuItems.push({ type: 'divider' })
    }
  }

  if (shapeType === 'image-node' || shapeType === 'video-node' || shapeType === 'audio-node' || shapeType === 'script-generator-node') {
    menuItems.push({
      key: 'regenerate',
      label: '重新生成',
      icon: RotateCcw,
      onClick: handleRegenerate,
    })
    menuItems.push({
      key: 'save-as-prompt',
      label: '存为提示词模板',
      icon: BookmarkPlus,
      onClick: handleSaveAsPrompt,
    })
  }

  if (shapeType === 'text-node' || shapeType === 'image-node' || shapeType === 'video-node' || shapeType === 'audio-node' || shapeType === 'script-generator-node') {
    menuItems.push({
      key: 'delete',
      label: '删除节点',
      icon: Trash2,
      onClick: handleDelete,
      danger: true,
    })
  }

  return (
    <div
      ref={menuRef}
      className="fixed z-[9999] min-w-[200px] rounded-xl border border-white/10 bg-[#1a1a2e] shadow-2xl overflow-hidden context-menu-animate"
      style={{
        left: menuPosition.x,
        top: menuPosition.y,
        backdropFilter: 'blur(12px)',
      }}
    >
      <div className="py-1.5">
        {menuItems.map((item, index) => {
          if ((item as any).type === 'divider') {
            return <div key={`divider-${index}`} className="h-px bg-white/10 my-1 mx-2" />
          }
          const menuItem = item as any
          return (
            <button
              key={menuItem.key}
              onClick={menuItem.onClick}
              disabled={menuItem.disabled}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-all ${
                menuItem.disabled
                  ? 'opacity-40 cursor-not-allowed text-white/30'
                  : menuItem.danger
                  ? 'text-red-400 hover:bg-red-500/15'
                  : menuItem.success
                  ? 'text-green-400 hover:bg-green-500/15'
                  : menuItem.error
                  ? 'text-red-400 hover:bg-red-500/15'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <menuItem.icon size={16} className={menuItem.iconClass || ''} />
              <span>{menuItem.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
