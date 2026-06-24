import React, { useState, useEffect } from 'react'
import { Play, Circle, CheckCircle, XCircle } from 'lucide-react'
import type { BaseNodeProps, NodePort, PortDataType } from '../../../../shared/types/canvas-node'
import { useCanvasStore } from '../../../../shared/store/canvasStore'

interface BaseNodeComponentProps {
  shape: {
    props: BaseNodeProps
    id: string
    x: number
    y: number
  }
  isSelected: boolean
  onDoubleClick?: () => void
  onPortMouseDown?: (port: NodePort, isOutput: boolean, e: React.MouseEvent) => void
  onPortMouseEnter?: (port: NodePort, isOutput: boolean) => void
  onPortMouseLeave?: () => void
  isConnecting?: boolean
  connectingPortType?: PortDataType | null
  isPromptDragOver?: boolean
  children?: React.ReactNode
}

const statusColors: Record<string, string> = {
  idle: 'border-white/20',
  running: 'border-blue-400',
  success: 'border-emerald-400',
  error: 'border-red-400',
}

const statusDotColors: Record<string, string> = {
  idle: 'bg-white/40',
  running: 'bg-blue-400',
  success: 'bg-emerald-400',
  error: 'bg-red-400',
}

const portTypeColors: Record<PortDataType, string> = {
  text: '#60a5fa',
  image: '#34d399',
  video: '#c084fc',
  audio: '#f97316',
  any: '#9ca3af',
}

const portTypeGlowColors: Record<PortDataType, string> = {
  text: 'rgba(96, 165, 250, 0.7)',
  image: 'rgba(52, 211, 153, 0.7)',
  video: 'rgba(192, 132, 252, 0.7)',
  audio: 'rgba(249, 115, 22, 0.7)',
  any: 'rgba(156, 163, 175, 0.6)',
}

interface PortDotProps {
  port: NodePort
  isOutput: boolean
  onMouseDown: (e: React.MouseEvent) => void
  onMouseEnter: () => void
  onMouseLeave: () => void
  isHovered: boolean
  isConnecting: boolean
  connectingPortType: PortDataType | null
}

const PortDot: React.FC<PortDotProps> = ({
  port,
  isOutput,
  onMouseDown,
  onMouseEnter,
  onMouseLeave,
  isHovered,
  isConnecting,
  connectingPortType,
}) => {
  const [showTooltip, setShowTooltip] = useState(false)
  const color = portTypeColors[port.dataType]
  const glowColor = portTypeGlowColors[port.dataType]
  
  const isCompatible = !isConnecting || 
    connectingPortType === 'any' || 
    port.dataType === 'any' || 
    connectingPortType === port.dataType

  const shouldHighlight = isHovered || (isConnecting && isCompatible && !isOutput)

  return (
    <div
      className="relative flex items-center justify-center"
      onMouseEnter={() => {
        setShowTooltip(true)
        onMouseEnter()
      }}
      onMouseLeave={() => {
        setShowTooltip(false)
        onMouseLeave()
      }}
    >
      <div
        className={`
          w-3.5 h-3.5 rounded-full border-2 cursor-crosshair
          transition-all duration-200 ease-out
          ${shouldHighlight ? 'scale-150' : 'scale-100'}
        `}
        style={{
          backgroundColor: shouldHighlight ? color : isOutput ? '#1a1a2e' : '#1a1a2e',
          borderColor: color,
          boxShadow: shouldHighlight ? `0 0 16px ${glowColor}, 0 0 6px ${color}` : `0 0 4px ${color}40`,
          pointerEvents: 'all',
        }}
        onMouseDown={onMouseDown}
      />
      
      {showTooltip && (
        <div
          className={`
            absolute z-[100] px-2.5 py-1.5 rounded-lg text-xs whitespace-nowrap
            bg-[#0f0f1a] border border-white/15 text-white/90
            shadow-xl pointer-events-none
            ${isOutput ? 'right-full mr-3' : 'left-full ml-3'}
          `}
          style={{ pointerEvents: 'none' }}
        >
          <div className="font-medium">{port.label}</div>
          <div className="text-[10px] text-white/40 flex items-center gap-1 mt-0.5">
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: color }}
            />
            {port.dataType} · {isOutput ? '输出' : '输入'}
          </div>
        </div>
      )}
    </div>
  )
}

export const BaseNodeComponent: React.FC<BaseNodeComponentProps> = ({
  shape,
  isSelected,
  onDoubleClick,
  onPortMouseDown,
  onPortMouseEnter,
  onPortMouseLeave,
  isConnecting = false,
  connectingPortType = null,
  isPromptDragOver = false,
  children,
}) => {
  const { props } = shape
  const { title, status, inputPorts, outputPorts } = props
  const [hoveredInputPort, setHoveredInputPort] = useState<string | null>(null)
  const [hoveredOutputPort, setHoveredOutputPort] = useState<string | null>(null)
  const { highlightedNodeIds } = useCanvasStore()
  const [isHighlighted, setIsHighlighted] = useState(false)

  useEffect(() => {
    const nodeId = props.nodeId
    if (highlightedNodeIds.includes(nodeId)) {
      setIsHighlighted(true)
      const timer = setTimeout(() => {
        setIsHighlighted(false)
      }, 2500)
      return () => clearTimeout(timer)
    }
  }, [highlightedNodeIds, props.nodeId])

  const StatusIcon = status === 'running' ? Circle : status === 'success' ? CheckCircle : status === 'error' ? XCircle : Circle

  const handlePortMouseDown = (port: NodePort, isOutput: boolean, e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    onPortMouseDown?.(port, isOutput, e)
  }

  return (
    <div
      className={`
        relative w-full h-full rounded-[12px] bg-[#1a1a2e] border border-white/10
        ${statusColors[status] || statusColors.idle}
        ${isSelected ? 'ring-2 ring-violet-400 ring-offset-2 ring-offset-[#0f0f1a]' : ''}
        ${isPromptDragOver ? 'ring-2 ring-violet-400 ring-offset-2 ring-offset-[#0f0f1a] scale-[1.02]' : ''}
        ${isHighlighted ? 'ring-2 ring-violet-400 ring-offset-2 ring-offset-[#0f0f1a]' : ''}
        shadow-xl shadow-black/40
        overflow-hidden
        transition-all duration-200
        ${status === 'running' ? 'animate-pulse' : ''}
      `}
      onDoubleClick={onDoubleClick}
      style={{
        pointerEvents: 'all',
        backdropFilter: 'blur(8px)',
        boxShadow: isSelected
          ? '0 8px 32px rgba(139, 92, 246, 0.25), 0 0 0 1px rgba(139, 92, 246, 0.3)'
          : isHighlighted
          ? '0 0 40px rgba(139, 92, 246, 0.5), 0 0 80px rgba(139, 92, 246, 0.25)'
          : '0 4px 20px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
        animation: isHighlighted ? 'nodeHighlight 1s ease-in-out 2' : undefined,
      }}
    >
      <div className="absolute top-0 left-0 right-0 h-10 px-3 flex items-center justify-between bg-gradient-to-r from-[#20203a] to-[#1a1a2e] border-b border-white/5">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className={`w-2 h-2 rounded-full ${statusDotColors[status] || statusDotColors.idle} ${status === 'running' ? 'animate-ping' : ''}`} />
          <span className="text-sm font-medium text-white/90 truncate">{title}</span>
        </div>
        <div className="flex items-center gap-1">
          <StatusIcon size={14} className={`${statusDotColors[status] || statusDotColors.idle} text-current`} />
        </div>
      </div>

      <div className="absolute top-10 bottom-10 left-0 right-0 overflow-hidden bg-[#131325]">
        {children}
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-10 px-3 flex items-center justify-between bg-[#16162a] border-t border-white/5">
        <button
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gradient-to-r from-violet-500/20 to-purple-500/20 text-violet-300 text-xs hover:from-violet-500/30 hover:to-purple-500/30 transition-all border border-violet-500/20"
          style={{ pointerEvents: 'all' }}
        >
          <Play size={12} />
          运行
        </button>
        <div className="flex items-center gap-1 text-xs text-white/40">
          <div className="w-16 h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-violet-500 to-purple-500 rounded-full transition-all duration-500" style={{ width: status === 'running' ? '60%' : status === 'success' ? '100%' : '0%' }} />
          </div>
        </div>
      </div>

      <div className="absolute left-0 top-10 bottom-10 w-4 flex flex-col justify-center gap-3 -ml-2">
        {inputPorts.map((port) => (
          <PortDot
            key={port.id}
            port={port}
            isOutput={false}
            isHovered={hoveredInputPort === port.id}
            isConnecting={isConnecting}
            connectingPortType={connectingPortType}
            onMouseDown={(e) => handlePortMouseDown(port, false, e)}
            onMouseEnter={() => {
              setHoveredInputPort(port.id)
              onPortMouseEnter?.(port, false)
            }}
            onMouseLeave={() => {
              setHoveredInputPort(null)
              onPortMouseLeave?.()
            }}
          />
        ))}
      </div>

      <div className="absolute right-0 top-10 bottom-10 w-4 flex flex-col justify-center gap-3 -mr-2">
        {outputPorts.map((port) => (
          <PortDot
            key={port.id}
            port={port}
            isOutput={true}
            isHovered={hoveredOutputPort === port.id}
            isConnecting={isConnecting}
            connectingPortType={connectingPortType}
            onMouseDown={(e) => handlePortMouseDown(port, true, e)}
            onMouseEnter={() => {
              setHoveredOutputPort(port.id)
              onPortMouseEnter?.(port, true)
            }}
            onMouseLeave={() => {
              setHoveredOutputPort(null)
              onPortMouseLeave?.()
            }}
          />
        ))}
      </div>
    </div>
  )
}
