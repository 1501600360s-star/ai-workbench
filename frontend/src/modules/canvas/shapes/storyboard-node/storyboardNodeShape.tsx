import { BaseBoxShapeUtil, HTMLContainer, useEditor, T } from 'tldraw'
import { useState, useCallback, useEffect } from 'react'
import { StoryboardNodeComponent } from './StoryboardNodeComponent'
import { NodeStatus } from '../../../../shared/types/canvas-node'
import { useCanvasStore } from '../../../../shared/store/canvasStore'
import type { NodePort, PortDataType, StoryboardCell } from '../../../../shared/types/canvas-node'
import { DRAG_TYPES } from '../../../../shared/constants/dnd'
import type { PromptItem } from '../../../../shared/types/prompt'

const createInitialCells = (count: number): StoryboardCell[] => {
  return Array.from({ length: count }, (_, i) => ({
    id: crypto.randomUUID(),
    index: i + 1,
    description: '',
    duration: 2,
    imageUrl: '',
    status: 'draft' as const,
    referenceImage: '',
    cameraMovement: '',
    notes: '',
  }))
}

const calculateNodeHeight = (cellCount: number): number => {
  const rows = Math.ceil((cellCount + 1) / 3)
  const headerHeight = 40
  const footerHeight = 40
  const cellHeight = 130
  const gap = 8
  const padding = 12
  return headerHeight + footerHeight + padding * 2 + rows * cellHeight + (rows - 1) * gap
}

export class StoryboardNodeShapeUtil extends BaseBoxShapeUtil<any> {
  static override type = 'storyboard-node' as const

  static override props = {
    w: T.number,
    h: T.number,
    nodeId: T.string,
    nodeType: T.string,
    title: T.string,
    status: T.string,
    config: T.jsonValue,
    inputPorts: T.jsonValue,
    outputPorts: T.jsonValue,
  }

  static override migrations = undefined as any

  override getDefaultProps() {
    const initialCells = createInitialCells(3)
    return {
      w: 720,
      h: calculateNodeHeight(3),
      nodeId: crypto.randomUUID(),
      nodeType: 'storyboard-node',
      title: '分镜序列',
      status: NodeStatus.IDLE,
      config: {
        providerId: 'openai_compatible',
        model: 'dall-e-3',
        width: 1024,
        height: 576,
        styleReference: '',
        cells: initialCells,
        currentTaskId: '',
        batchProgress: 0,
      },
      inputPorts: [
        { id: 'input-1', label: '批量输入', type: 'input', dataType: 'any' as PortDataType },
      ],
      outputPorts: [
        { id: 'output-1', label: '分镜序列', type: 'output', dataType: 'image' as PortDataType },
      ],
    }
  }

  override canEdit() {
    return true
  }

  override getIndicatorPath(shape: any) {
    const { w, h } = shape.props
    const rect = new Path2D()
    rect.roundRect(0, 0, w, h, 12)
    return rect as any
  }

  override component(shape: any) {
    return <StoryboardNodeShapeInner shape={shape} />
  }
}

function StoryboardNodeShapeInner({ shape }: { shape: any }) {
  const editor = useEditor()
  const [isPromptDragOver, setIsPromptDragOver] = useState(false)
  const { setSelectedNode, isConnecting, connectingPortType, startConnection, openContextMenu } = useCanvasStore()

  const selectedIds = editor.getSelectedShapeIds()
  const isSelected = selectedIds.includes(shape.id)

  useEffect(() => {
    if (isSelected) {
      setSelectedNode(shape.id, {
        ...shape.props,
        shapeId: shape.id,
      })
    } else {
      const currentSelectedId = useCanvasStore.getState().selectedNodeId
      if (currentSelectedId === shape.id) {
        setSelectedNode(null, null)
      }
    }
  }, [isSelected, shape.id, shape.props, setSelectedNode])

  const handlePortMouseDown = useCallback((port: NodePort, isOutput: boolean, e: React.MouseEvent) => {
    if (!isOutput) return
    const screenPoint = { x: e.clientX, y: e.clientY }
    const pagePoint = editor.screenToPage(screenPoint as any)
    startConnection(shape.id, port.id, port.dataType, { x: pagePoint.x, y: pagePoint.y })
  }, [editor, shape.id, startConnection])

  const handlePortMouseEnter = useCallback((_port: NodePort, _isOutput: boolean) => {
  }, [])

  const handlePortMouseLeave = useCallback(() => {
  }, [])

  const isPromptDrag = useCallback((e: React.DragEvent) => {
    return Array.from(e.dataTransfer.types).includes(DRAG_TYPES.PROMPT)
  }, [])

  const getPromptFromDragEvent = useCallback((e: React.DragEvent): PromptItem | null => {
    const data = e.dataTransfer.getData(DRAG_TYPES.PROMPT)
    if (!data) return null
    try {
      return JSON.parse(data)
    } catch {
      return null
    }
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    if (!isPromptDrag(e)) return
    e.preventDefault()
    e.stopPropagation()
    e.dataTransfer.dropEffect = 'copy'
    setIsPromptDragOver(true)
  }, [isPromptDrag])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    if (!isPromptDrag(e)) return
    e.stopPropagation()
    setIsPromptDragOver(false)
  }, [isPromptDrag])

  const handleDrop = useCallback((e: React.DragEvent) => {
    if (!isPromptDrag(e)) return
    e.preventDefault()
    e.stopPropagation()
    setIsPromptDragOver(false)

    const prompt = getPromptFromDragEvent(e)
    if (!prompt) return

    const cells = shape.props.config.cells || []
    const firstCell = cells[0]
    if (firstCell) {
      const newCells = [...cells]
      newCells[0] = {
        ...firstCell,
        description: prompt.positive_prompt || prompt.title || '',
      }
      const newHeight = calculateNodeHeight(newCells.length)
      editor.updateShape({
        id: shape.id,
        type: 'storyboard-node' as any,
        props: {
          ...shape.props,
          title: prompt.title,
          h: newHeight,
          config: {
            ...shape.props.config,
            cells: newCells,
          },
        },
      } as any)
    }

    editor.select(shape.id)
  }, [editor, shape.id, shape.props, isPromptDrag, getPromptFromDragEvent])

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    editor.select(shape.id)
    openContextMenu(e.clientX, e.clientY, shape.id, 'storyboard-node', shape.props)
  }, [editor, shape.id, shape.props, openContextMenu])

  return (
    <HTMLContainer
      style={{
        width: shape.props.w,
        height: shape.props.h,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{ width: '100%', height: '100%', pointerEvents: 'all' }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onContextMenu={handleContextMenu}
      >
        <StoryboardNodeComponent
          shape={shape}
          isSelected={isSelected}
          onPortMouseDown={handlePortMouseDown}
          onPortMouseEnter={handlePortMouseEnter}
          onPortMouseLeave={handlePortMouseLeave}
          isConnecting={isConnecting}
          connectingPortType={connectingPortType}
          isPromptDragOver={isPromptDragOver}
        />
      </div>
    </HTMLContainer>
  )
}
