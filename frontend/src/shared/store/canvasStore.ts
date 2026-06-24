import { create } from 'zustand'
import type { Editor } from 'tldraw'
import type { BaseNodeProps, ConnectionData, PortDataType } from '../types/canvas-node'

export type SelectedNodeShape = BaseNodeProps & { shapeId: string } & Record<string, any>

export interface AgentContextItem {
  id: string
  type: string
  title: string
  data: Record<string, any>
  addedAt: number
}

interface ConnectionState {
  fromNodeId: string | null
  fromPortId: string | null
  portType: PortDataType | null
  startPoint: { x: number; y: number } | null
  currentPoint: { x: number; y: number } | null
}

interface ContextMenuState {
  isOpen: boolean
  x: number
  y: number
  shapeId: string | null
  shapeType: string | null
  shapeProps: Record<string, any> | null
}

interface CanvasState {
  editor: Editor | null
  selectedNodeId: string | null
  selectedNodeData: SelectedNodeShape | null
  selectedConnectionId: string | null
  connections: ConnectionData[]
  isConnecting: boolean
  connectingPortType: PortDataType | null
  connectionState: ConnectionState
  contextMenu: ContextMenuState
  saveAsPromptModalOpen: boolean
  highlightedNodeIds: string[]
  shouldZoomToFit: boolean
  pendingJumpNodeId: string | null
  agentContext: AgentContextItem[]
  setEditor: (editor: Editor | null) => void
  setSelectedNode: (id: string | null, data: SelectedNodeShape | null) => void
  setSelectedConnection: (id: string | null) => void
  setConnections: (connections: ConnectionData[]) => void
  addConnection: (connection: ConnectionData) => void
  removeConnection: (id: string) => void
  startConnection: (nodeId: string, portId: string, portType: PortDataType, point: { x: number; y: number }) => void
  updateConnectionPoint: (point: { x: number; y: number }) => void
  endConnection: () => void
  cancelConnection: () => void
  openContextMenu: (x: number, y: number, shapeId: string, shapeType: string, shapeProps: Record<string, any>) => void
  closeContextMenu: () => void
  setSaveAsPromptModalOpen: (open: boolean) => void
  setHighlightedNodes: (nodeIds: string[]) => void
  clearHighlightedNodes: () => void
  setShouldZoomToFit: (should: boolean) => void
  zoomToFitNodes: (nodeIds: string[]) => void
  setPendingJumpNodeId: (nodeId: string | null) => void
  jumpToNode: (nodeId: string) => void
  flashHighlight: (nodeIds: string[]) => void
  addToAgentContext: (item: AgentContextItem) => void
  removeFromAgentContext: (id: string) => void
  clearAgentContext: () => void
}

export const useCanvasStore = create<CanvasState>((set, get) => ({
  editor: null,
  selectedNodeId: null,
  selectedNodeData: null,
  selectedConnectionId: null,
  connections: [],
  isConnecting: false,
  connectingPortType: null,
  connectionState: {
    fromNodeId: null,
    fromPortId: null,
    portType: null,
    startPoint: null,
    currentPoint: null,
  },
  contextMenu: {
    isOpen: false,
    x: 0,
    y: 0,
    shapeId: null,
    shapeType: null,
    shapeProps: null,
  },
  saveAsPromptModalOpen: false,
  highlightedNodeIds: [],
  shouldZoomToFit: false,
  pendingJumpNodeId: null,
  agentContext: [],
  setEditor: (editor) => set({ editor }),
  setSelectedNode: (id, data) => set({ selectedNodeId: id, selectedNodeData: data }),
  setSelectedConnection: (id) => set({ selectedConnectionId: id }),
  setConnections: (connections) => set({ connections }),
  addConnection: (connection) =>
    set((state) => ({
      connections: [...state.connections, connection],
    })),
  removeConnection: (id) =>
    set((state) => ({
      connections: state.connections.filter((c) => c.id !== id),
      selectedConnectionId: state.selectedConnectionId === id ? null : state.selectedConnectionId,
    })),
  startConnection: (nodeId, portId, portType, point) =>
    set({
      isConnecting: true,
      connectingPortType: portType,
      connectionState: {
        fromNodeId: nodeId,
        fromPortId: portId,
        portType,
        startPoint: point,
        currentPoint: point,
      },
    }),
  updateConnectionPoint: (point) =>
    set((state) => ({
      connectionState: {
        ...state.connectionState,
        currentPoint: point,
      },
    })),
  endConnection: () =>
    set({
      isConnecting: false,
      connectingPortType: null,
      connectionState: {
        fromNodeId: null,
        fromPortId: null,
        portType: null,
        startPoint: null,
        currentPoint: null,
      },
    }),
  cancelConnection: () =>
    set({
      isConnecting: false,
      connectingPortType: null,
      connectionState: {
        fromNodeId: null,
        fromPortId: null,
        portType: null,
        startPoint: null,
        currentPoint: null,
      },
    }),
  openContextMenu: (x, y, shapeId, shapeType, shapeProps) =>
    set({
      contextMenu: {
        isOpen: true,
        x,
        y,
        shapeId,
        shapeType,
        shapeProps,
      },
    }),
  closeContextMenu: () =>
    set({
      contextMenu: {
        isOpen: false,
        x: 0,
        y: 0,
        shapeId: null,
        shapeType: null,
        shapeProps: null,
      },
    }),
  setSaveAsPromptModalOpen: (open) => set({ saveAsPromptModalOpen: open }),
  setHighlightedNodes: (nodeIds) => set({ highlightedNodeIds: nodeIds }),
  clearHighlightedNodes: () => set({ highlightedNodeIds: [] }),
  setShouldZoomToFit: (should) => set({ shouldZoomToFit: should }),
  zoomToFitNodes: (nodeIds) => {
    const { editor } = get()
    if (!editor || nodeIds.length === 0) return

    const shapes = nodeIds
      .map((id) => editor.getShape(id as any))
      .filter((s): s is NonNullable<typeof s> => s !== undefined && s !== null)

    if (shapes.length === 0) return

    const bounds = (editor as any).getShapePageBounds(shapes[0])
    if (!bounds) return

    let minX = bounds.x
    let minY = bounds.y
    let maxX = bounds.x + bounds.w
    let maxY = bounds.y + bounds.h

    for (let i = 1; i < shapes.length; i++) {
      const b = (editor as any).getShapePageBounds(shapes[i])
      if (b) {
        minX = Math.min(minX, b.x)
        minY = Math.min(minY, b.y)
        maxX = Math.max(maxX, b.x + b.w)
        maxY = Math.max(maxY, b.y + b.h)
      }
    }

    const padding = 100
    const targetBounds = {
      x: minX - padding,
      y: minY - padding,
      w: maxX - minX + padding * 2,
      h: maxY - minY + padding * 2,
    }

    ;(editor as any).zoomToBounds(targetBounds, {
      inset: 0,
      targetZoom: undefined,
    })
  },

  setPendingJumpNodeId: (nodeId) => set({ pendingJumpNodeId: nodeId }),

  jumpToNode: (nodeId) => {
    const { editor, setSelectedNode, setHighlightedNodes, setShouldZoomToFit } = get()
    if (!editor) return

    const allShapes = editor.getCurrentPageShapes()
    const targetShape = allShapes.find((shape: any) => {
      const props = shape.props as any
      return props.nodeId === nodeId
    })

    if (!targetShape) return

    editor.select(targetShape.id as any)

    const props = (targetShape as any).props
    setSelectedNode(targetShape.id, {
      ...props,
      shapeId: targetShape.id,
    })

    setHighlightedNodes([nodeId])
    setShouldZoomToFit(true)
  },

  flashHighlight: (nodeIds) => {
    const { setHighlightedNodes, clearHighlightedNodes } = get()
    setHighlightedNodes(nodeIds)
    setTimeout(() => {
      clearHighlightedNodes()
    }, 2500)
  },

  addToAgentContext: (item) =>
    set((state) => {
      const exists = state.agentContext.some((c) => c.id === item.id)
      if (exists) return state
      return {
        agentContext: [...state.agentContext, item],
      }
    }),

  removeFromAgentContext: (id) =>
    set((state) => ({
      agentContext: state.agentContext.filter((c) => c.id !== id),
    })),

  clearAgentContext: () => set({ agentContext: [] }),
}))
