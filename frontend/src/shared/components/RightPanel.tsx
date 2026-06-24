import { useState } from 'react'
import { Settings, HelpCircle, User, Layers, History, Box, MousePointerClick } from 'lucide-react'
import PromptDetail from './PromptDetail'
import { usePromptStore } from '../store/promptStore'
import { useCanvasStore } from '../store/canvasStore'
import { useAppStore } from '../store/useAppStore'
import { NodeConfigPanel, ConnectionConfig } from '../../modules/canvas/components/config'

type RightPanelTab = 'properties' | 'assets' | 'history'

export default function RightPanel() {
  const { currentPromptId } = usePromptStore()
  const { selectedNodeData, selectedNodeId, selectedConnectionId, connections } = useCanvasStore()
  const { activeModule } = useAppStore()
  const [activeTab, setActiveTab] = useState<RightPanelTab>('properties')

  const showPromptDetail = !!currentPromptId
  const isCanvasModule = activeModule === 'canvas'
  const hasSelectedNode = isCanvasModule && !!selectedNodeId && !!selectedNodeData
  const hasSelectedConnection = isCanvasModule && !!selectedConnectionId

  const selectedConnection = connections.find((c) => c.id === selectedConnectionId)

  const panelTitle = showPromptDetail
    ? '提示词详情'
    : hasSelectedNode
    ? '节点属性'
    : hasSelectedConnection
    ? '连线属性'
    : '属性面板'

  const tabs: { id: RightPanelTab; label: string; icon: React.ReactNode }[] = [
    { id: 'properties', label: '属性', icon: <Box size={14} /> },
    { id: 'assets', label: '资产', icon: <Layers size={14} /> },
    { id: 'history', label: '历史', icon: <History size={14} /> },
  ]

  return (
    <aside className="w-72 border-l border-border bg-background flex flex-col shrink-0">
      <div className="h-12 flex items-center justify-between px-4 border-b border-border">
        <span className="font-medium text-sm">{panelTitle}</span>
        <div className="flex items-center gap-1">
          <button className="p-1.5 rounded-md hover:bg-muted transition-colors" title="设置">
            <Settings size={16} />
          </button>
          <button className="p-1.5 rounded-md hover:bg-muted transition-colors" title="帮助">
            <HelpCircle size={16} />
          </button>
        </div>
      </div>

      {isCanvasModule && !showPromptDetail && (
        <div className="flex items-center border-b border-border px-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 px-2 py-2 text-xs font-medium transition-colors relative ${
                activeTab === tab.id
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-2 right-2 h-0.5 bg-blue-500 rounded-full" />
              )}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-hidden">
        {showPromptDetail ? (
          <PromptDetail />
        ) : isCanvasModule ? (
          activeTab === 'properties' ? (
            <div className="h-full overflow-y-auto p-4">
              {hasSelectedNode && selectedNodeData ? (
                <NodeConfigPanel nodeData={selectedNodeData} />
              ) : hasSelectedConnection && selectedConnection ? (
                <ConnectionConfig connection={selectedConnection} />
              ) : (
                <EmptySelectionState />
              )}
            </div>
          ) : activeTab === 'assets' ? (
            <div className="h-full overflow-y-auto p-4">
              <EmptyState
                icon={<Layers size={32} />}
                title="暂无资产"
                description="资产面板将在后续版本中推出"
              />
            </div>
          ) : (
            <div className="h-full overflow-y-auto p-4">
              <EmptyState
                icon={<History size={32} />}
                title="暂无历史记录"
                description="操作历史将在此显示"
              />
            </div>
          )
        ) : (
          <div className="h-full overflow-y-auto p-4">
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-medium mb-3">当前选中</h3>
                <div className="rounded-lg border border-border p-4 text-sm text-muted-foreground text-center">
                  未选中任何元素
                </div>
              </div>

              <div>
                <h3 className="text-sm font-medium mb-3">图层</h3>
                <div className="rounded-lg border border-border p-4 text-sm text-muted-foreground text-center">
                  暂无图层
                </div>
              </div>

              <div>
                <h3 className="text-sm font-medium mb-3">历史记录</h3>
                <div className="rounded-lg border border-border p-4 text-sm text-muted-foreground text-center">
                  暂无历史记录
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-border p-3">
        <div className="flex items-center gap-3 px-2 py-2 rounded-md hover:bg-muted transition-colors cursor-pointer">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-blue-500 flex items-center justify-center">
            <User size={16} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">用户</p>
            <p className="text-xs text-muted-foreground truncate">免费版</p>
          </div>
        </div>
      </div>
    </aside>
  )
}

function EmptySelectionState() {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center py-12">
      <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
        <MousePointerClick size={28} className="text-muted-foreground" />
      </div>
      <h3 className="text-sm font-medium text-foreground mb-1.5">选择节点查看属性</h3>
      <p className="text-xs text-muted-foreground max-w-[180px]">
        点击画布中的节点或连线，在此查看和编辑其属性
      </p>
    </div>
  )
}

interface EmptyStateProps {
  icon: React.ReactNode
  title: string
  description: string
}

function EmptyState({ icon, title, description }: EmptyStateProps) {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center py-12">
      <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4 text-muted-foreground">
        {icon}
      </div>
      <h3 className="text-sm font-medium text-foreground mb-1.5">{title}</h3>
      <p className="text-xs text-muted-foreground max-w-[180px]">{description}</p>
    </div>
  )
}
