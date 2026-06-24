import { useRef, useState, useEffect } from 'react'
import { Search, Image, Video, Music, RefreshCw, Plus, Trash2, ExternalLink, Copy, Check, Loader2, AlertCircle } from 'lucide-react'
import { useTimelineStore } from '../store/timelineStore'
import type { TimelineAsset, AssetFilterType } from '../../../shared/types/timeline'
import canvasApi from '../../../shared/services/canvasApi'

interface AssetLibraryProps {
  projectId: string
}

interface ContextMenuState {
  isOpen: boolean
  x: number
  y: number
  asset: TimelineAsset | null
}

export default function AssetLibrary({ projectId }: AssetLibraryProps) {
  const {
    assetFilter,
    setAssetFilter,
    searchQuery,
    setSearchQuery,
    getFilteredAssets,
    syncCanvasAssets,
    removeAsset,
    navigateToCanvasNode,
  } = useTimelineStore()

  const [isSyncing, setIsSyncing] = useState(false)
  const dragAssetRef = useRef<TimelineAsset | null>(null)
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    isOpen: false,
    x: 0,
    y: 0,
    asset: null,
  })
  const [copied, setCopied] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const assets = getFilteredAssets()

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setContextMenu({ isOpen: false, x: 0, y: 0, asset: null })
      }
    }

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setContextMenu({ isOpen: false, x: 0, y: 0, asset: null })
      }
    }

    if (contextMenu.isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleEscape)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [contextMenu.isOpen])

  const handleSyncCanvas = async () => {
    setIsSyncing(true)
    try {
      const canvas = await canvasApi.getCanvas(projectId)
      await syncCanvasAssets(projectId, canvas.canvas)
    } catch (error) {
      console.error('Failed to sync canvas:', error)
    } finally {
      setIsSyncing(false)
    }
  }

  const handleDragStart = (e: React.DragEvent, asset: TimelineAsset) => {
    dragAssetRef.current = asset
    e.dataTransfer.effectAllowed = 'copy'
    e.dataTransfer.setData('application/x-timeline-asset', asset.id)
  }

  const handleDragEnd = () => {
    dragAssetRef.current = null
  }

  const handleDoubleClick = (asset: TimelineAsset) => {
    if (asset.source_node_id) {
      navigateToCanvasNode(asset.source_node_id)
    }
  }

  const handleContextMenu = (e: React.MouseEvent, asset: TimelineAsset) => {
    e.preventDefault()
    e.stopPropagation()
    setContextMenu({
      isOpen: true,
      x: e.clientX,
      y: e.clientY,
      asset,
    })
  }

  const handleJumpToSource = () => {
    if (contextMenu.asset?.source_node_id) {
      navigateToCanvasNode(contextMenu.asset.source_node_id)
    }
    setContextMenu({ isOpen: false, x: 0, y: 0, asset: null })
  }

  const handleOpenInCanvas = () => {
    if (contextMenu.asset?.source_node_id) {
      navigateToCanvasNode(contextMenu.asset.source_node_id)
    }
    setContextMenu({ isOpen: false, x: 0, y: 0, asset: null })
  }

  const handleCopyPath = async () => {
    if (contextMenu.asset?.url) {
      try {
        await navigator.clipboard.writeText(contextMenu.asset.url)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      } catch (err) {
        console.error('Failed to copy:', err)
      }
    }
    setContextMenu({ isOpen: false, x: 0, y: 0, asset: null })
  }

  const handleDelete = () => {
    if (contextMenu.asset?.id) {
      removeAsset(projectId, contextMenu.asset.id)
    }
    setContextMenu({ isOpen: false, x: 0, y: 0, asset: null })
  }

  const filters: { type: AssetFilterType; label: string; icon: typeof Image }[] = [
    { type: 'all', label: '全部', icon: Plus },
    { type: 'image', label: '图片', icon: Image },
    { type: 'video', label: '视频', icon: Video },
    { type: 'audio', label: '音频', icon: Music },
  ]

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const getStatusIcon = (asset: TimelineAsset) => {
    const status = asset.metadata?.nodeStatus || 'success'
    if (status === 'running') {
      return <Loader2 size={12} className="animate-spin text-blue-500" />
    } else if (status === 'error') {
      return <AlertCircle size={12} className="text-red-500" />
    }
    return <div className="w-2 h-2 rounded-full bg-green-500" />
  }

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="p-3 border-b border-border">
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
          <input
            type="text"
            placeholder="搜索素材..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-border bg-muted/50 focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex gap-1">
          {filters.map((filter) => {
            const Icon = filter.icon
            return (
              <button
                key={filter.type}
                onClick={() => setAssetFilter(filter.type)}
                className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-md text-xs transition-colors ${
                  assetFilter === filter.type
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                }`}
              >
                <Icon size={12} />
                {filter.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="px-3 py-2 border-b border-border">
        <button
          onClick={handleSyncCanvas}
          disabled={isSyncing}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-md bg-violet-500/10 text-violet-600 text-sm hover:bg-violet-500/20 transition-colors disabled:opacity-50"
        >
          <RefreshCw size={14} className={isSyncing ? 'animate-spin' : ''} />
          从画布同步
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {assets.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground">
            <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mb-3">
              <Image size={24} className="opacity-50" />
            </div>
            <p className="text-sm">暂无素材</p>
            <p className="text-xs mt-1">点击"从画布同步"添加素材</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {assets.map((asset) => (
              <div
                key={asset.id}
                draggable
                onDragStart={(e) => handleDragStart(e, asset)}
                onDragEnd={handleDragEnd}
                onDoubleClick={() => handleDoubleClick(asset)}
                onContextMenu={(e) => handleContextMenu(e, asset)}
                className="group relative rounded-lg border border-border overflow-hidden cursor-grab active:cursor-grabbing hover:border-primary/50 transition-colors"
              >
                <div className="aspect-video bg-muted relative overflow-hidden">
                  {asset.type === 'image' && asset.thumbnail_url ? (
                    <img
                      src={asset.thumbnail_url}
                      alt={asset.name}
                      className="w-full h-full object-cover"
                    />
                  ) : asset.type === 'video' ? (
                    <div className="w-full h-full flex items-center justify-center">
                      <Video size={24} className="text-muted-foreground" />
                    </div>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Music size={24} className="text-muted-foreground" />
                    </div>
                  )}

                  {asset.duration > 0 && (
                    <div className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/70 text-white text-xs">
                      {formatDuration(asset.duration)}
                    </div>
                  )}

                  {asset.source_node_id && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        navigateToCanvasNode(asset.source_node_id)
                      }}
                      className="absolute top-1 left-1 p-1 rounded bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-violet-500"
                      title="跳转到源节点"
                    >
                      <ExternalLink size={12} />
                    </button>
                  )}

                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      removeAsset(projectId, asset.id)
                    }}
                    className="absolute top-1 right-1 p-1 rounded bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"
                  >
                    <Trash2 size={12} />
                  </button>

                  {asset.version > 1 && (
                    <div className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-violet-500/80 text-white text-xs font-medium">
                      v{asset.version}
                    </div>
                  )}
                </div>

                <div className="p-2">
                  <div className="flex items-center gap-1.5">
                    {asset.source_node_id && (
                      <span className="flex-shrink-0">
                        {getStatusIcon(asset)}
                      </span>
                    )}
                    <p className="text-xs font-medium truncate flex-1">{asset.name}</p>
                  </div>
                  <p className="text-[10px] text-muted-foreground capitalize mt-0.5">
                    {asset.type}
                    {asset.source_node_type && ` · ${asset.source_node_type.replace('-node', '')}`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {contextMenu.isOpen && (
        <div
          ref={menuRef}
          className="fixed z-[1000] min-w-[180px] rounded-lg border border-border bg-popover shadow-xl overflow-hidden"
          style={{
            left: contextMenu.x,
            top: contextMenu.y,
          }}
        >
          <div className="py-1">
            {contextMenu.asset?.source_node_id && (
              <>
                <button
                  onClick={handleJumpToSource}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-popover-foreground hover:bg-accent transition-colors"
                >
                  <ExternalLink size={16} />
                  <span>跳转到源节点</span>
                </button>
                <button
                  onClick={handleOpenInCanvas}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-popover-foreground hover:bg-accent transition-colors"
                >
                  <Image size={16} />
                  <span>在画布中打开</span>
                </button>
                <div className="h-px bg-border my-1" />
              </>
            )}
            <button
              onClick={handleCopyPath}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-popover-foreground hover:bg-accent transition-colors"
            >
              {copied ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
              <span>{copied ? '已复制' : '复制素材路径'}</span>
            </button>
            <button
              onClick={handleDelete}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
            >
              <Trash2 size={16} />
              <span>删除素材</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
