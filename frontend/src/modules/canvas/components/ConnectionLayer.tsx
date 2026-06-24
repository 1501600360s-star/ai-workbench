import React, { useRef, useEffect, useCallback, useState } from 'react'
import { useEditor } from 'tldraw'
import { useCanvasStore } from '../../../shared/store/canvasStore'
import type { PortDataType, ConnectionData } from '../../../shared/types/canvas-node'
import { Trash2 } from 'lucide-react'

const NODE_TYPES = ['text-node', 'image-node', 'video-node', 'storyboard-node', 'audio-node', 'script-generator-node'] as const

const portTypeColors: Record<PortDataType, string> = {
  text: '#60a5fa',
  image: '#34d399',
  video: '#c084fc',
  audio: '#f97316',
  any: '#9ca3af',
}

interface ConnectionLayerProps {}

interface ContextMenuState {
  visible: boolean
  x: number
  y: number
  connectionId: string | null
}

export const ConnectionLayer: React.FC<ConnectionLayerProps> = () => {
  const editor = useEditor()
  const svgRef = useRef<SVGSVGElement>(null)
  const {
    connections,
    isConnecting,
    connectionState,
    selectedConnectionId,
    setSelectedConnection,
    removeConnection,
    cancelConnection,
    addConnection,
    endConnection,
    updateConnectionPoint,
  } = useCanvasStore()

  const [hoveredConnection, setHoveredConnection] = useState<string | null>(null)
  const [cameraZ, setCameraZ] = useState(1)
  const [cameraX, setCameraX] = useState(0)
  const [cameraY, setCameraY] = useState(0)
  const [, forceUpdate] = useState(0)
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    visible: false,
    x: 0,
    y: 0,
    connectionId: null,
  })

  useEffect(() => {
    if (!editor) return

    const updateCamera = () => {
      const camera = editor.getCamera()
      setCameraZ(camera.z)
      setCameraX(camera.x)
      setCameraY(camera.y)
      forceUpdate((n) => n + 1)
    }

    updateCamera()

    const unsubscribe = editor.store.listen(
      () => {
        updateCamera()
      },
      { scope: 'session' }
    )

    return unsubscribe
  }, [editor])

  useEffect(() => {
    if (!editor) return

    const unsubscribe = editor.store.listen(
      () => {
        forceUpdate((n) => n + 1)
      },
      { source: 'user', scope: 'document' }
    )

    return unsubscribe
  }, [editor])

  const getPortPosition = useCallback((nodeId: string, portId: string, isOutput: boolean) => {
    if (!editor) return null

    const shape = editor.getShape(nodeId as any)
    if (!shape) return null

    const shapeType = shape.type as string
    if (!NODE_TYPES.includes(shapeType as any)) return null

    const shapeProps = (shape as any).props
    const ports = isOutput ? shapeProps.outputPorts : shapeProps.inputPorts
    if (!ports || !Array.isArray(ports)) return null

    const portIndex = ports.findIndex((p: any) => p.id === portId)
    if (portIndex === -1) return null

    const w = shapeProps.w
    const h = shapeProps.h
    const portCount = ports.length

    const x = shape.x + (isOutput ? w : 0)
    const portY = h / 2 + 12 * (1 - portCount + 2 * portIndex)
    const y = shape.y + portY

    return { x, y }
  }, [editor])

  const createBezierPath = useCallback((start: { x: number; y: number }, end: { x: number; y: number }) => {
    const dx = end.x - start.x
    const controlOffset = Math.max(Math.abs(dx) * 0.5, 50)
    
    const cp1x = start.x + controlOffset
    const cp1y = start.y
    const cp2x = end.x - controlOffset
    const cp2y = end.y

    return `M ${start.x} ${start.y} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${end.x} ${end.y}`
  }, [])

  const findTargetPort = useCallback((pageX: number, pageY: number) => {
    if (!editor) return null

    const shapes = editor.getCurrentPageShapes()
    const snapDistance = 20 / cameraZ

    for (const shape of shapes) {
      const shapeType = shape.type as string
      if (!NODE_TYPES.includes(shapeType as any)) continue

      const shapeProps = (shape as any).props
      const inputPorts = shapeProps.inputPorts
      if (!inputPorts || !Array.isArray(inputPorts)) continue

      for (let i = 0; i < inputPorts.length; i++) {
        const port = inputPorts[i]
        const portPos = getPortPosition(shape.id as string, port.id, false)
        if (!portPos) continue

        const dist = Math.sqrt(
          Math.pow(pageX - portPos.x, 2) +
          Math.pow(pageY - portPos.y, 2)
        )

        if (dist < snapDistance) {
          return {
            nodeId: shape.id as string,
            portId: port.id,
            port,
            position: portPos,
          }
        }
      }
    }

    return null
  }, [editor, getPortPosition, cameraZ])

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isConnecting || !editor) return
    
    const svgRect = svgRef.current?.getBoundingClientRect()
    if (!svgRect) return

    const x = (e.clientX - svgRect.left) / cameraZ - cameraX
    const y = (e.clientY - svgRect.top) / cameraZ - cameraY
    
    updateConnectionPoint({ x, y })
  }, [isConnecting, editor, cameraZ, cameraX, cameraY, updateConnectionPoint])

  const handleMouseUp = useCallback((e: MouseEvent) => {
    if (!isConnecting || !editor) return

    const svgRect = svgRef.current?.getBoundingClientRect()
    if (!svgRect) return

    const x = (e.clientX - svgRect.left) / cameraZ - cameraX
    const y = (e.clientY - svgRect.top) / cameraZ - cameraY

    const target = findTargetPort(x, y)

    if (target && target.nodeId !== connectionState.fromNodeId) {
      const targetPortType = target.port.dataType
      const sourceType = connectionState.portType
      
      const isCompatible = 
        sourceType === 'any' || 
        targetPortType === 'any' || 
        sourceType === targetPortType

      if (isCompatible) {
        const newConnection: ConnectionData = {
          id: `conn-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          fromNodeId: connectionState.fromNodeId!,
          fromPort: connectionState.fromPortId!,
          toNodeId: target.nodeId,
          toPort: target.portId,
          type: sourceType || 'any',
        }
        addConnection(newConnection)
      }
    }

    endConnection()
  }, [isConnecting, editor, cameraZ, cameraX, cameraY, connectionState, findTargetPort, addConnection, endConnection])

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (selectedConnectionId) {
        removeConnection(selectedConnectionId)
        setContextMenu({ visible: false, x: 0, y: 0, connectionId: null })
      }
    }
    if (e.key === 'Escape') {
      if (isConnecting) {
        cancelConnection()
      }
      if (selectedConnectionId) {
        setSelectedConnection(null)
      }
      setContextMenu({ visible: false, x: 0, y: 0, connectionId: null })
    }
  }, [selectedConnectionId, removeConnection, isConnecting, cancelConnection, setSelectedConnection])

  const handleContextMenu = useCallback((e: React.MouseEvent, connectionId: string) => {
    e.preventDefault()
    e.stopPropagation()
    setSelectedConnection(connectionId)
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      connectionId,
    })
  }, [setSelectedConnection])

  const handleDeleteConnection = useCallback(() => {
    if (contextMenu.connectionId) {
      removeConnection(contextMenu.connectionId)
    }
    setContextMenu({ visible: false, x: 0, y: 0, connectionId: null })
  }, [contextMenu.connectionId, removeConnection])

  useEffect(() => {
    const handleClickOutside = () => {
      if (contextMenu.visible) {
        setContextMenu({ visible: false, x: 0, y: 0, connectionId: null })
      }
    }

    window.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('scroll', handleClickOutside)

    return () => {
      window.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('scroll', handleClickOutside)
    }
  }, [handleMouseMove, handleMouseUp, handleKeyDown, contextMenu.visible])

  const renderConnection = (connection: ConnectionData) => {
    const startPos = getPortPosition(connection.fromNodeId, connection.fromPort, true)
    const endPos = getPortPosition(connection.toNodeId, connection.toPort, false)
    
    if (!startPos || !endPos) return null

    const path = createBezierPath(startPos, endPos)
    const color = portTypeColors[connection.type]
    const isSelected = selectedConnectionId === connection.id
    const isHovered = hoveredConnection === connection.id

    return (
      <g key={connection.id}>
        <path
          d={path}
          stroke="transparent"
          strokeWidth={24 / cameraZ}
          fill="none"
          style={{ cursor: 'pointer', pointerEvents: 'stroke' }}
          onMouseDown={(e) => {
            e.stopPropagation()
            setSelectedConnection(connection.id)
          }}
          onContextMenu={(e) => handleContextMenu(e, connection.id)}
          onMouseEnter={() => setHoveredConnection(connection.id)}
          onMouseLeave={() => setHoveredConnection(null)}
        />
        <path
          d={path}
          stroke={color}
          strokeWidth={(isSelected ? 3.5 : isHovered ? 3 : 2.5) / cameraZ}
          fill="none"
          strokeLinecap="round"
          style={{
            pointerEvents: 'none',
            filter: isSelected 
              ? `drop-shadow(0 0 ${10 / cameraZ}px ${color})` 
              : isHovered
              ? `drop-shadow(0 0 ${6 / cameraZ}px ${color}80)`
              : `drop-shadow(0 0 ${4 / cameraZ}px ${color}60)`,
          }}
        />
        {(isSelected || isHovered) && (
          <>
            <circle 
              cx={startPos.x} 
              cy={startPos.y} 
              r={7 / cameraZ} 
              fill={color} 
              stroke={color}
              strokeWidth={3 / cameraZ} 
              style={{ filter: `drop-shadow(0 0 ${4 / cameraZ}px ${color})` }}
            />
            <circle 
              cx={endPos.x} 
              cy={endPos.y} 
              r={7 / cameraZ} 
              fill={color} 
              stroke={color}
              strokeWidth={3 / cameraZ} 
              style={{ filter: `drop-shadow(0 0 ${4 / cameraZ}px ${color})` }}
            />
          </>
        )}
      </g>
    )
  }

  const renderPreviewLine = () => {
    if (!isConnecting || !connectionState.currentPoint) return null

    const startPos = getPortPosition(
      connectionState.fromNodeId!,
      connectionState.fromPortId!,
      true
    )
    
    if (!startPos) return null

    const endPos = connectionState.currentPoint
    const path = createBezierPath(startPos, endPos)
    const color = portTypeColors[connectionState.portType || 'any']

    const target = findTargetPort(endPos.x, endPos.y)
    const isValidTarget = target && target.nodeId !== connectionState.fromNodeId && (
      connectionState.portType === 'any' ||
      target.port.dataType === 'any' ||
      connectionState.portType === target.port.dataType
    )

    return (
      <g style={{ pointerEvents: 'none' }}>
        <path
          d={path}
          stroke={isValidTarget ? color : '#666'}
          strokeWidth={2 / cameraZ}
          strokeDasharray={`${8 / cameraZ} ${4 / cameraZ}`}
          fill="none"
          strokeLinecap="round"
          opacity={0.8}
        />
        <circle
          cx={startPos.x}
          cy={startPos.y}
          r={6 / cameraZ}
          fill={color}
          opacity={0.8}
        />
        {isValidTarget && target && (
          <circle
            cx={target.position.x}
            cy={target.position.y}
            r={8 / cameraZ}
            fill="none"
            stroke={color}
            strokeWidth={2 / cameraZ}
            opacity={0.8}
          >
            <animate
              attributeName="r"
              values={`${6 / cameraZ};${10 / cameraZ};${6 / cameraZ}`}
              dur="1s"
              repeatCount="indefinite"
            />
          </circle>
        )}
      </g>
    )
  }

  return (
    <>
      <svg
        ref={svgRef}
        className="absolute inset-0 w-full h-full"
        style={{ 
          zIndex: 100,
          overflow: 'visible',
          pointerEvents: 'none',
        }}
      >
        <g
          style={{
            transform: `translate(${cameraX}px, ${cameraY}px) scale(${cameraZ})`,
            transformOrigin: '0 0',
            pointerEvents: 'none',
          }}
        >
          <g style={{ pointerEvents: 'auto' }}>
            {connections.map(renderConnection)}
          </g>
          {renderPreviewLine()}
        </g>
      </svg>

      {contextMenu.visible && (
        <div
          className="fixed z-50 min-w-32 rounded-lg border border-white/10 bg-[#1a1a2e] shadow-xl overflow-hidden"
          style={{
            left: contextMenu.x,
            top: contextMenu.y,
          }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <button
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-white/80 hover:bg-white/10 transition-colors text-left"
            onClick={handleDeleteConnection}
          >
            <Trash2 size={14} className="text-red-400" />
            删除连线
          </button>
        </div>
      )}
    </>
  )
}
