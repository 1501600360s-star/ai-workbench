import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, BookMarked, Search, Plus, FolderPlus } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { usePromptStore } from '../store/promptStore'
import FolderTree from './FolderTree'
import PromptCard from './PromptCard'
import CreatePromptModal from './CreatePromptModal'

export default function Sidebar() {
  const { sidebarCollapsed, promptLibraryOpen, toggleSidebar } = useAppStore()
  const {
    folders,
    prompts,
    currentFolderId,
    searchQuery,
    setSearchQuery,
    fetchFolders,
    fetchPrompts,
    createFolder,
  } = usePromptStore()
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showNewRootFolder, setShowNewRootFolder] = useState(false)
  const [newRootFolderName, setNewRootFolderName] = useState('')

  useEffect(() => {
    if (promptLibraryOpen && !sidebarCollapsed) {
      fetchFolders()
      fetchPrompts()
    }
  }, [promptLibraryOpen, sidebarCollapsed])

  useEffect(() => {
    if (searchQuery) {
      fetchPrompts(undefined, searchQuery)
    } else if (currentFolderId) {
      fetchPrompts(currentFolderId)
    } else {
      fetchPrompts()
    }
  }, [searchQuery, currentFolderId])

  const rootFolders = folders.filter((f) => f.parent_id === null)

  const handleCreateRootFolder = async () => {
    if (newRootFolderName.trim()) {
      try {
        await createFolder({ name: newRootFolderName.trim(), parent_id: null })
      } catch (error) {
        console.error('Failed to create folder:', error)
      }
    }
    setShowNewRootFolder(false)
    setNewRootFolderName('')
  }

  const handleAllPromptsClick = () => {
    usePromptStore.getState().setCurrentFolder(null)
    fetchPrompts()
  }

  if (!promptLibraryOpen || sidebarCollapsed) {
    return (
      <aside className="w-12 border-r border-sidebar-border bg-sidebar flex flex-col items-center py-2 shrink-0">
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-md hover:bg-sidebar-accent transition-colors mb-4"
          title="展开侧边栏"
        >
          <ChevronRight size={18} />
        </button>
        <div className="flex flex-col gap-2">
          <button
            className="p-2 rounded-md hover:bg-sidebar-accent transition-colors"
            title="提示词库"
          >
            <BookMarked size={18} />
          </button>
        </div>
      </aside>
    )
  }

  return (
    <aside className="w-80 border-r border-sidebar-border bg-sidebar flex flex-col shrink-0">
      <div className="h-12 flex items-center justify-between px-3 border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <BookMarked size={18} />
          <span className="font-medium text-sm">提示词库</span>
        </div>
        <button
          onClick={toggleSidebar}
          className="p-1.5 rounded-md hover:bg-sidebar-accent transition-colors"
          title="收起侧边栏"
        >
          <ChevronLeft size={16} />
        </button>
      </div>

      <div className="p-3 border-b border-sidebar-border">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索提示词..."
            className="w-full bg-background border border-border rounded-md pl-9 pr-3 py-2 text-sm outline-none focus:border-primary"
          />
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="p-2 border-b border-sidebar-border">
          <div className="flex items-center justify-between mb-1 px-2">
            <span className="text-xs font-medium text-muted-foreground">文件夹</span>
            <button
              onClick={() => setShowNewRootFolder(true)}
              className="p-1 rounded hover:bg-sidebar-accent transition-colors text-muted-foreground hover:text-foreground"
              title="新建文件夹"
            >
              <FolderPlus size={14} />
            </button>
          </div>
          {showNewRootFolder && (
            <div className="flex items-center gap-1 px-2 py-1">
              <input
                type="text"
                value={newRootFolderName}
                onChange={(e) => setNewRootFolderName(e.target.value)}
                onBlur={handleCreateRootFolder}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreateRootFolder()
                  if (e.key === 'Escape') {
                    setShowNewRootFolder(false)
                    setNewRootFolderName('')
                  }
                }}
                autoFocus
                placeholder="文件夹名称"
                className="flex-1 bg-background border border-input rounded px-2 py-1 text-sm outline-none"
              />
            </div>
          )}
          <button
            onClick={handleAllPromptsClick}
            className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-sm transition-colors ${
              !currentFolderId && !searchQuery ? 'bg-sidebar-accent' : 'hover:bg-sidebar-accent/50'
            }`}
          >
            <BookMarked size={14} />
            <span>全部提示词</span>
            <span className="ml-auto text-xs text-muted-foreground bg-sidebar-accent px-1.5 py-0.5 rounded-full">
              {prompts.length}
            </span>
          </button>
          <div className="space-y-0.5 mt-1">
            {rootFolders.map((folder) => (
              <FolderTree key={folder.id} folder={folder} level={0} allFolders={folders} />
            ))}
          </div>
        </div>

        <div className="p-3 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-muted-foreground">
              {currentFolderId
                ? folders.find((f) => f.id === currentFolderId)?.name || '提示词列表'
                : searchQuery
                ? `搜索结果 (${prompts.length})`
                : '全部提示词'}
            </span>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors"
            >
              <Plus size={14} />
              新建
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {prompts.length > 0 ? (
              prompts.map((prompt) => (
                <PromptCard key={prompt.id} prompt={prompt} />
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground text-sm">
                <div className="text-3xl mb-2">📭</div>
                <p>暂无提示词</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <CreatePromptModal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} />
    </aside>
  )
}
