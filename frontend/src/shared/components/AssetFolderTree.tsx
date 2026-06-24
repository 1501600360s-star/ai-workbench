import { useState, useRef, useEffect } from 'react'
import {
  ChevronRight,
  Folder,
  FolderOpen,
  MoreHorizontal,
  Plus,
  Pencil,
  Trash2,
} from 'lucide-react'
import type { AssetFolder } from '../types/asset'
import { useAssetStore } from '../store/assetStore'

interface AssetFolderTreeProps {
  folder: AssetFolder
  level: number
  allFolders: AssetFolder[]
}

export default function AssetFolderTree({
  folder,
  level,
  allFolders,
}: AssetFolderTreeProps) {
  const {
    currentFolderId,
    setCurrentFolder,
    expandedFolders,
    toggleFolderExpand,
    createFolder,
    updateFolder,
    deleteFolder,
  } = useAssetStore()
  const [showMenu, setShowMenu] = useState(false)
  const [editingName, setEditingName] = useState(false)
  const [editName, setEditName] = useState(folder.name)
  const [showNewFolder, setShowNewFolder] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')
  const menuRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const childFolders = allFolders.filter((f) => f.parent_id === folder.id)
  const hasChildren = childFolders.length > 0
  const isExpanded = expandedFolders.has(folder.id)
  const isSelected = currentFolderId === folder.id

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

  const handleFolderClick = () => {
    setCurrentFolder(folder.id)
  }

  const handleToggleExpand = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (hasChildren) {
      toggleFolderExpand(folder.id)
    }
  }

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setShowMenu(true)
  }

  const handleRename = () => {
    setEditingName(true)
    setShowMenu(false)
  }

  const handleRenameSubmit = async () => {
    if (editName.trim() && editName !== folder.name) {
      try {
        await updateFolder(folder.id, { name: editName.trim() })
      } catch (error) {
        console.error('Failed to rename folder:', error)
      }
    }
    setEditingName(false)
  }

  const handleNewFolder = () => {
    setShowNewFolder(true)
    setShowMenu(false)
    if (!isExpanded) {
      toggleFolderExpand(folder.id)
    }
  }

  const handleNewFolderSubmit = async () => {
    if (newFolderName.trim()) {
      try {
        await createFolder({ name: newFolderName.trim(), parent_id: folder.id })
      } catch (error) {
        console.error('Failed to create folder:', error)
      }
    }
    setShowNewFolder(false)
    setNewFolderName('')
  }

  const handleDelete = async () => {
    if (confirm(`确定要删除文件夹 "${folder.name}" 吗？子文件夹和资产也会被删除。`)) {
      try {
        await deleteFolder(folder.id)
      } catch (error) {
        console.error('Failed to delete folder:', error)
      }
    }
    setShowMenu(false)
  }

  return (
    <div>
      <div
        className={`flex items-center gap-1 px-2 py-1.5 rounded-md cursor-pointer transition-colors group ${
          isSelected
            ? 'bg-sidebar-accent text-sidebar-accent-foreground'
            : 'hover:bg-sidebar-accent/50'
        }`}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        onClick={handleFolderClick}
        onContextMenu={handleContextMenu}
      >
        <button
          onClick={handleToggleExpand}
          className="p-0.5 rounded hover:bg-sidebar-accent transition-colors"
        >
          {hasChildren ? (
            <ChevronRight
              size={14}
              className={`transition-transform ${isExpanded ? 'rotate-90' : ''}`}
            />
          ) : (
            <span className="w-3.5" />
          )}
        </button>
        {isExpanded ? <FolderOpen size={16} /> : <Folder size={16} />}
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
            className="flex-1 bg-background border border-input rounded px-1 py-0.5 text-sm outline-none"
          />
        ) : (
          <span className="flex-1 text-sm truncate">{folder.name}</span>
        )}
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
                onClick={handleNewFolder}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-muted transition-colors"
              >
                <Plus size={14} />
                新建子文件夹
              </button>
              <button
                onClick={handleRename}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-muted transition-colors"
              >
                <Pencil size={14} />
                重命名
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
      {showNewFolder && (
        <div
          className="flex items-center gap-1 px-2 py-1"
          style={{ paddingLeft: `${(level + 1) * 16 + 8}px` }}
        >
          <Folder size={16} className="text-muted-foreground" />
          <input
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            onBlur={handleNewFolderSubmit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleNewFolderSubmit()
              if (e.key === 'Escape') {
                setShowNewFolder(false)
                setNewFolderName('')
              }
            }}
            autoFocus
            placeholder="文件夹名称"
            className="flex-1 bg-background border border-input rounded px-1 py-0.5 text-sm outline-none"
          />
        </div>
      )}
      {isExpanded && hasChildren && (
        <div>
          {childFolders.map((child) => (
            <AssetFolderTree
              key={child.id}
              folder={child}
              level={level + 1}
              allFolders={allFolders}
            />
          ))}
        </div>
      )}
    </div>
  )
}
