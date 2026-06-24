import React from 'react'
import { ArrowRight, Circle, Trash2 } from 'lucide-react'
import { useCanvasStore } from '../../../../shared/store/canvasStore'
import type { ConnectionData, PortDataType } from '../../../../shared/types/canvas-node'
import { NodeConfigSection } from './NodeConfigSection'

const portTypeColors: Record<PortDataType, string> = {
  text: 'text-blue-400 bg-blue-500/20',
  image: 'text-green-400 bg-green-500/20',
  video: 'text-purple-400 bg-purple-500/20',
  audio: 'text-orange-400 bg-orange-500/20',
  any: 'text-gray-400 bg-gray-500/20',
}

const portTypeLabels: Record<PortDataType, string> = {
  text: '文本',
  image: '图像',
  video: '视频',
  audio: '音频',
  any: '任意',
}

export interface ConnectionConfigProps {
  connection: ConnectionData
}

export const ConnectionConfig: React.FC<ConnectionConfigProps> = ({ connection }) => {
  const { removeConnection, editor } = useCanvasStore()

  const getNodeTitle = (nodeId: string): string => {
    if (!editor) return nodeId.slice(0, 8)
    try {
      const shape = editor.getShape(nodeId as any)
      if (shape) {
        return (shape as any).props?.title || nodeId.slice(0, 8)
      }
    } catch (e) {
      // ignore
    }
    return nodeId.slice(0, 8)
  }

  const handleDelete = () => {
    removeConnection(connection.id)
  }

  const typeColorClass = portTypeColors[connection.type] || portTypeColors.any

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
          <ArrowRight size={18} className="text-purple-400" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-foreground">连线</h3>
          <p className="text-xs text-muted-foreground font-mono">
            ID: {connection.id.slice(0, 12)}
          </p>
        </div>
      </div>

      <NodeConfigSection title="基本信息">
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">数据类型</label>
            <div className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md ${typeColorClass.split(' ')[1]}`}>
              <Circle size={8} className={`${typeColorClass.split(' ')[0]} fill-current`} />
              <span className={`text-xs font-medium ${typeColorClass.split(' ')[0]}`}>
                {portTypeLabels[connection.type] || '未知'}
              </span>
            </div>
          </div>
        </div>
      </NodeConfigSection>

      <NodeConfigSection title="连接信息">
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">源节点</label>
            <div className="px-3 py-2 rounded-md bg-background border border-border">
              <div className="flex items-center justify-between">
                <span className="text-sm text-foreground truncate">
                  {getNodeTitle(connection.fromNodeId)}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono ml-2 shrink-0">
                  {connection.fromPort.slice(0, 8)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-center">
            <ArrowRight size={16} className="text-muted-foreground" />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">目标节点</label>
            <div className="px-3 py-2 rounded-md bg-background border border-border">
              <div className="flex items-center justify-between">
                <span className="text-sm text-foreground truncate">
                  {getNodeTitle(connection.toNodeId)}
                </span>
                <span className="text-[10px] text-muted-foreground font-mono ml-2 shrink-0">
                  {connection.toPort.slice(0, 8)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </NodeConfigSection>

      <button
        onClick={handleDelete}
        className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-md bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors text-sm font-medium"
      >
        <Trash2 size={14} />
        删除连线
      </button>
    </div>
  )
}

export default ConnectionConfig
