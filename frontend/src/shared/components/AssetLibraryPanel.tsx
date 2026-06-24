import { useEffect, useState } from 'react'
import {
  Search,
  FolderPlus,
  Grid,
  List,
  Image,
  Film,
  Music,
  Layers,
} from 'lucide-react'
import { useAssetStore } from '../store/assetStore'
import { useProjectStore } from '../store/projectStore'
import AssetFolderTree from './AssetFolderTree'
import AssetCard from './AssetCard'
import AssetUploader from './AssetUploader'

export default function AssetLibraryPanel() {
  const { currentProjectId } = useProjectStore()
  const {
    folders,
    assets,
    currentFolderId,
    searchQuery,
    typeFilter,
    viewMode,
    loading,
    fetchFolders,
    fetchAssets,
    setCurrentFolder,
    setSearchQuery,
    setTypeFilter,
    setViewMode,
    createFolder,
  } = useAssetStore()

  const [showNewRootFolder, setShowNewRootFolder] = useState(false)
  const [newRootFolderName, setNewRootFolderName] = useState('')

  useEffect(() => {
    if (currentProjectId) {
      fetchFolders()
      fetchAssets()
    }
  }, [currentProjectId])

  const rootFolders = folders.filter((f) => f.parent_id === null)

  const handleAllAssetsClick = () => {
    setCurrentFolder(null)
  }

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

  const typeFilters = [
    { value: null, label: '全部', icon: Layers },
    { value: 'image', label: '图片', icon: Image },
    { value: 'video', label: '视频', icon: Film },
    { value: 'audio', label: '音频', icon: Music },
  ]

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-sidebar-border">
        <div className="relative mb-3">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索资产..."
            className="w-full bg-background border border-border rounded-md pl-9 pr-3 py-2 text-sm outline-none focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-1">
            {typeFilters.map((filter) => (
              <button
                key={filter.value || 'all'}
                onClick={() => setTypeFilter(filter.value)}
                className={`flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-xs transition-colors ${
                  typeFilter === filter.value
                    ? 'bg-primary text-primary-foreground'
                    : 'hover:bg-sidebar-accent text-muted-foreground hover:text-foreground'
                }`}
                title={filter.label}
              >
                <filter.icon size={14} />
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 border-l border-sidebar-border pl-2">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'grid'
                  ? 'bg-sidebar-accent text-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/50'
              }`}
              title="网格视图"
            >
              <Grid size={16} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'list'
                  ? 'bg-sidebar-accent text-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/50'
              }`}
              title="列表视图"
            >
              <List size={16} />
            </button>
          </div>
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
            onClick={handleAllAssetsClick}
            className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-sm transition-colors ${
              !currentFolderId && !searchQuery
                ? 'bg-sidebar-accent'
                : 'hover:bg-sidebar-accent/50'
            }`}
          >
            <Layers size={14} />
            <span>全部资产</span>
            <span className="ml-auto text-xs text-muted-foreground bg-sidebar-accent px-1.5 py-0.5 rounded-full">
              {assets.length}
            </span>
          </button>
          <div className="space-y-0.5 mt-1">
            {rootFolders.map((folder) => (
              <AssetFolderTree
                key={folder.id}
                folder={folder}
                level={0}
                allFolders={folders}
              />
            ))}
          </div>
        </div>

        <div className="p-3 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-muted-foreground">
              {currentFolderId
                ? folders.find((f) => f.id === currentFolderId)?.name || '资产列表'
                : searchQuery
                ? `搜索结果 (${assets.length})`
                : '全部资产'}
            </span>
          </div>

          {loading ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin mx-auto mb-2" />
              <p>加载中...</p>
            </div>
          ) : assets.length > 0 ? (
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-2 gap-2'
                  : 'space-y-1'
              }
            >
              {assets.map((asset) => (
                <AssetCard key={asset.id} asset={asset} viewMode={viewMode} />
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground text-sm">
              <div className="text-3xl mb-2">📦</div>
              <p>暂无资产</p>
              <p className="text-xs mt-1">上传文件到资产库</p>
            </div>
          )}
        </div>
      </div>

      <div className="p-3 border-t border-sidebar-border">
        <AssetUploader folderId={currentFolderId || undefined} />
      </div>
    </div>
  )
}
