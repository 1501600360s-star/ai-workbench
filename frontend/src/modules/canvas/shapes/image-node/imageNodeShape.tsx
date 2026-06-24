import { BaseBoxShapeUtil, HTMLContainer, useEditor, T } from 'tldraw'
import { useState, useCallback, useEffect } from 'react'
import { ImageNodeComponent } from './ImageNodeComponent'
import { NodeStatus } from '../../../../shared/types/canvas-node'
import { useCanvasStore } from '../../../../shared/store/canvasStore'
import type { NodePort, PortDataType } from '../../../../shared/types/canvas-node'
import { DRAG_TYPES } from '../../../../shared/constants/dnd'
import type { PromptItem } from '../../../../shared/types/prompt'
import { updateImageNodeWithPrompt } from '../../../../shared/utils/node-prompt'

export class ImageNodeShapeUtil extends BaseBoxShapeUtil<any> {
  static override type = 'image-node' as const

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
    return {
      w: 300,
      h: 380,
      nodeId: crypto.randomUUID(),
      nodeType: 'image-node',
      title: '图片节点',
      status: NodeStatus.IDLE,
      config: {
        providerId: 'openai_compatible',
        model: 'dall-e-3',
        positivePrompt: '',
        negativePrompt: '',
        width: 1024,
        height: 1024,
        steps: 30,
        cfgScale: 7,
        sampler: '',
        seed: -1,
        images: [],
        currentTaskId: '',
      },
      inputPorts: [
        { id: 'input-1', label: '提示词输入', type: 'input', dataType: 'text' as PortDataType },
        { id: 'input-2', label: '参考图输入', type: 'input', dataType: 'image' as PortDataType },
      ],
      outputPorts: [
        { id: 'output-1', label: '图片输出', type: 'output', dataType: 'image' as PortDataType },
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
    return <ImageNodeShapeInner shape={shape} />
  }
}

function ImageNodeShapeInner({ shape }: { shape: any }) {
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

    const newConfig = updateImageNodeWithPrompt(shape.props.config, prompt)
    editor.updateShape({
      id: shape.id,
      type: 'image-node' as any,
      props: {
        ...shape.props,
        title: prompt.title,
        config: newConfig,
      },
    } as any)

    editor.select(shape.id)
  }, [editor, shape.id, shape.props, isPromptDrag, getPromptFromDragEvent])

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    editor.select(shape.id)
    openContextMenu(e.clientX, e.clientY, shape.id, 'image-node', shape.props)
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
        <ImageNodeComponent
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
