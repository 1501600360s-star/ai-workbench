import React from 'react'
import { Type, Play, Circle, CheckCircle, XCircle, RotateCcw, Copy, Check } from 'lucide-react'
import { NodeStatus } from '../../../../shared/types/canvas-node'

export interface NodeConfigHeaderProps {
  icon?: React.ReactNode
  iconBg?: string
  title: string
  nodeId: string
  status: NodeStatus
  onReset?: () => void
  onCopy?: () => void
  copied?: boolean
}

const statusConfig: Record<NodeStatus, { label: string; icon: React.ReactNode; color: string; bg: string }> = {
  [NodeStatus.IDLE]: {
    label: '空闲',
    icon: <Circle size={12} />,
    color: 'text-gray-400',
    bg: 'bg-gray-500/20',
  },
  [NodeStatus.RUNNING]: {
    label: '运行中',
    icon: <Play size={12} />,
    color: 'text-blue-400',
    bg: 'bg-blue-500/20',
  },
  [NodeStatus.SUCCESS]: {
    label: '成功',
    icon: <CheckCircle size={12} />,
    color: 'text-green-400',
    bg: 'bg-green-500/20',
  },
  [NodeStatus.ERROR]: {
    label: '错误',
    icon: <XCircle size={12} />,
    color: 'text-red-400',
    bg: 'bg-red-500/20',
  },
}

export const NodeConfigHeader: React.FC<NodeConfigHeaderProps> = ({
  icon,
  iconBg = 'from-blue-500/20 to-purple-500/20',
  title,
  nodeId,
  status,
  onReset,
  onCopy,
  copied = false,
}) => {
  const statusInfo = statusConfig[status] || statusConfig[NodeStatus.IDLE]

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2.5">
          <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${iconBg} flex items-center justify-center text-blue-400`}>
            {icon || <Type size={18} />}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">{title}</h3>
            <p className="text-xs text-muted-foreground font-mono">
              ID: {nodeId.slice(0, 8)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {onCopy && (
            <button
              type="button"
              onClick={onCopy}
              className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
              title="复制提示词"
            >
              {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
            </button>
          )}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
              title="重置为默认值"
            >
              <RotateCcw size={14} />
            </button>
          )}
        </div>
      </div>

      <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full ${statusInfo.bg}`}>
        <span className={statusInfo.color}>{statusInfo.icon}</span>
        <span className={`text-xs font-medium ${statusInfo.color}`}>{statusInfo.label}</span>
      </div>
    </div>
  )
}

export default NodeConfigHeader
