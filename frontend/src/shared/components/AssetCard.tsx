import { useState, useRef, useEffect } from 'react'
import {
  Image,
  Film,
  Music,
  File,
  MoreHorizontal,
  Pencil,
  Trash2,
  Download,
  Play,
  Layers,
} from 'lucide-react'
import type { Asset } from '../types/asset'
import { useAssetStore } from '../store/assetStore'
import { DRAG_TYPES } from '../constants/dnd'
import { useAppStore } from '../store/useAppStore'

interface AssetCardProps {
  asset: Asset
  viewMode: 'grid' | 'list'
}

export default function AssetCard({ asset, viewMode }: AssetCardProps) {
  const { updateAsset, deleteAsset } = useAssetStore()
  const { setActiveModule } = useAppStore()
  const [showMenu, setShowMenu] = useState(false)
  const [editingName, setEditingName] = useState(false)
  const [editName, setEditName] = useState(asset.name)
  const menuRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (editingName && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [editingName])

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const formatDuration = (seconds: number) => {
    if (!seconds) return ''
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const getTypeIcon = () => {
    switch (asset.type) {
      case 'image':
        return <Image size={16} />
      case 'video':
        return <Film size={16} />
      case 'audio':
        return <Music size={16} />
      default:
        return <File size={16} />
    }
  }

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData(DRAG_TYPES.ASSET, JSON.stringify(asset))
    e.dataTransfer.effectAllowed = 'copy'
  }

  const handleRename = () => {
    setEditingName(true)
    setShowMenu(false)
  }

  const handleRenameSubmit = async () => {
    if (editName.trim() && editName !== asset.name) {
      try {
        await updateAsset(asset.id, { name: editName.trim() })
      } catch (error) {
        console.error('Failed to rename asset:', error)
      }
    }
    setEditingName(false)
  }

  const handleDelete = async () => {
    if (confirm(`确定要删除 "${asset.name}" 吗？`)) {
      try {
        await deleteAsset(asset.id)
      } catch (error) {
        console.error('Failed to delete asset:', error)
      }
    }
    setShowMenu(false)
  }

  const handleDownload = () => {
    const link = document.createElement('a')
    link.href = asset.url
    link.download = asset.name
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setShowMenu(false)
  }

  const handleUseInCanvas = () => {
    setActiveModule('canvas')
    setShowMenu(false)
  }

  if (viewMode === 'list') {
    return (
      <div
        className="flex items-center gap-2 p-2 rounded-md hover:bg-sidebar-accent/50 cursor-pointer group transition-colors"
        draggable
        onDragStart={handleDragStart}
      >
        <div className="w-12 h-12 rounded overflow-hidden bg-muted flex items-center justify-center flex-shrink-0">
          {asset.type === 'image' && asset.thumbnail_url ? (
            <img
              src={asset.thumbnail_url}
              alt={asset.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="text-muted-foreground">{getTypeIcon()}</div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          {editingName ? (
            <input
              ref={inputRef}
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onBlur={handleRenameSubmit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleRenameSubmit()
                if (e.key === 'Escape') setEditingName(false)
              }}
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-background border border-input rounded px-1 py-0.5 text-sm outline-none"
            />
          ) : (
            <p className="text-sm truncate">{asset.name}</p>
          )}
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{formatFileSize(asset.size)}</span>
            {asset.duration > 0 && <span>· {formatDuration(asset.duration)}</span>}
          </div>
        </div>
        <div className="relative" ref={menuRef}>
          <button
            onClick={(e) => {
              e.stopPropagation()
              setShowMenu(!showMenu)
            }}
            className="p-1 rounded hover:bg-sidebar-accent opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <MoreHorizontal size={14} />
          </button>
          {showMenu && (
            <div className="absolute right-0 top-full mt-1 bg-popover border border-border rounded-md shadow-lg py-1 z-50 min-w-[140px]">
              <button
                onClick={handleRename}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-muted transition-colors"
              >
                <Pencil size={14} />
                重命名
              </button>
              <button
                onClick={handleDownload}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-muted transition-colors"
              >
                <Download size={14} />
                下载
              </button>
              <button
                onClick={handleUseInCanvas}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-muted transition-colors"
              >
                <Layers size={14} />
                在画布中使用
              </button>
              <button
                onClick={handleDelete}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-destructive hover:bg-destructive/10 transition-colors"
              >
                <Trash2 size={14} />
                删除
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div
      className="group relative rounded-lg overflow-hidden bg-card border border-border cursor-pointer hover:border-primary/50 transition-all"
      draggable
      onDragStart={handleDragStart}
    >
      <div className="aspect-square bg-muted flex items-center justify-center relative">
        {asset.type === 'image' && asset.thumbnail_url ? (
          <img
            src={asset.thumbnail_url}
            alt={asset.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="text-4xl text-muted-foreground">{getTypeIcon()}</div>
        )}
        {asset.type === 'video' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
            <Play size={32} className="text-white/80" />
          </div>
        )}
        <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="relative" ref={menuRef}>
            <button
              onClick={(e) => {
                e.stopPropagation()
                setShowMenu(!showMenu)
              }}
              className="p-1 rounded bg-black/50 text-white hover:bg-black/70 transition-colors"
            >
              <MoreHorizontal size={14} />
            </button>
            {showMenu && (
              <div className="absolute right-0 top-full mt-1 bg-popover border border-border rounded-md shadow-lg py-1 z-50 min-w-[140px]">
                <button
                  onClick={handleRename}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-muted transition-colors"
                >
                  <Pencil size={14} />
                  重命名
                </button>
                <button
                  onClick={handleDownload}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-muted transition-colors"
                >
                  <Download size={14} />
                  下载
                </button>
                <button
                  onClick={handleUseInCanvas}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-muted transition-colors"
                >
                  <Layers size={14} />
                  在画布中使用
                </button>
                <button
                  onClick={handleDelete}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                >
                  <Trash2 size={14} />
                  删除
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="p-2">
        {editingName ? (
          <input
            ref={inputRef}
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            onBlur={handleRenameSubmit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleRenameSubmit()
              if (e.key === 'Escape') setEditingName(false)
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-background border border-input rounded px-1 py-0.5 text-sm outline-none"
          />
        ) : (
          <p className="text-sm truncate">{asset.name}</p>
        )}
        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
          <span>{formatFileSize(asset.size)}</span>
          {asset.duration > 0 && <span>· {formatDuration(asset.duration)}</span>}
        </div>
      </div>
    </div>
  )
}
