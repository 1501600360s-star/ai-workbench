import { useEffect, useRef, useState, useCallback } from 'react'
import { Tldraw, getSnapshot, loadSnapshot, Editor } from 'tldraw'
import 'tldraw/tldraw.css'
import { Palette, Save, Check, Loader2 } from 'lucide-react'
import { useProjectStore } from '../../shared/store/projectStore'
import { useCanvasStore } from '../../shared/store/canvasStore'
import { useAppStore } from '../../shared/store/useAppStore'
import canvasApi from '../../shared/services/canvasApi'
import { AddNodeMenu } from './components/AddNodeMenu'
import { ConnectionLayer } from './components/ConnectionLayer'
import { NodeContextMenu } from './components/NodeContextMenu'
import { NodeFloatingToolbar } from './components/NodeFloatingToolbar'
import { AgentFab } from './components/AgentFab'
import { SaveAsPromptModal } from './components/SaveAsPromptModal'
import CanvasErrorBoundary from './CanvasErrorBoundary'
import { TextNodeShapeUtil } from './shapes/text-node/textNodeShape'
import { ImageNodeShapeUtil } from './shapes/image-node/imageNodeShape'
import { VideoNodeShapeUtil } from './shapes/video-node/videoNodeShape'
import { StoryboardNodeShapeUtil } from './shapes/storyboard-node/storyboardNodeShape'
import { AudioNodeShapeUtil } from './shapes/audio-node/audioNodeShape'
import { ScriptGeneratorNodeShapeUtil } from './shapes/script-generator-node/scriptGeneratorNodeShape'
import type { ConnectionData, ImageNodeConfig, VideoNodeConfig } from '../../shared/types/canvas-node'
import { NodeStatus } from '../../shared/types/canvas-node'
import { DRAG_TYPES } from '../../shared/constants/dnd'
import type { PromptItem } from '../../shared/types/prompt'
import type { Asset } from '../../shared/types/asset'
import { createTextNodePropsFromPrompt } from '../../shared/utils/node-prompt'

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

const customShapeUtils = [TextNodeShapeUtil, ImageNodeShapeUtil, VideoNodeShapeUtil, StoryboardNodeShapeUtil, AudioNodeShapeUtil, ScriptGeneratorNodeShapeUtil]

export default function Canvas() {
  const { currentProjectId } = useProjectStore()
  const { canvasJumpParams, setCanvasJumpParams, pendingCanvasImage, setPendingCanvasImage, setActiveModule } = useAppStore()
  const {
    setEditor,
    setSelectedNode,
    setConnections,
    connections,
    highlightedNodeIds,
    shouldZoomToFit,
    setShouldZoomToFit,
    clearHighlightedNodes,
    zoomToFitNodes,
    jumpToNode,
  } = useCanvasStore()

  useEffect(() => {
    setActiveModule('canvas')
  }, [setActiveModule])
  const editorRef = useRef<Editor | null>(null)
  const canvasContainerRef = useRef<HTMLDivElement>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [isLoading, setIsLoading] = useState(true)
  const [shapeCount, setShapeCount] = useState(0)
  const [zoomLevel, setZoomLevel] = useState(1)
  const [isPromptDragOver, setIsPromptDragOver] = useState(false)
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isInitialLoadRef = useRef(true)
  const hasLoadedRef = useRef(false)
  const connectionsRef = useRef<ConnectionData[]>([])

  useEffect(() => {
    connectionsRef.current = connections
  }, [connections])

  // 5 秒超时兜底：如果 tldraw 未 mount，强制关闭 loading 状态，避免画布黑屏
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 5000)
    return () => clearTimeout(timer)
  }, [])

  const loadCanvasData = useCallback(async (editor: Editor) => {
    if (!currentProjectId) return

    try {
      const response = await canvasApi.getCanvas(currentProjectId)
      const canvasData = (response.canvas || {}) as any

      // 验证是否为有效的 tldraw snapshot 数据
      const isValidSnapshot = (data: any): boolean => {
        if (!data || typeof data !== 'object') return false
        // 有效的 snapshot 应该有 schema 和 document 字段
        if (data.schema && data.document) return true
        // 或者直接有 document 字段且 document 中包含 store
        if (data.document && data.document.store) return true
        return false
      }

      let loaded = false
      if (Object.keys(canvasData).length > 0) {
        if (isValidSnapshot(canvasData)) {
          // 有效的 snapshot 数据
          loadSnapshot(editor.store, canvasData)
          loaded = true
        } else if (canvasData.document && isValidSnapshot(canvasData.document)) {
          // 嵌套在 document 字段中的 snapshot
          loadSnapshot(editor.store, canvasData.document)
          loaded = true
        } else {
          // 无效数据，不加载，使用空白画布
          console.warn('画布数据格式无效，使用空白画布')
        }

        // 加载连线数据（独立存储的）
        if (canvasData.connections && Array.isArray(canvasData.connections)) {
          setConnections(canvasData.connections)
        }
      }

      // 数据无效或为空时，自动生成空白 snapshot 并保存到后端，确保下次加载时有有效数据
      if (!loaded) {
        try {
          const emptySnapshot = getSnapshot(editor.store)
          const saveData = {
            document: emptySnapshot,
            connections: [],
          }
          await canvasApi.saveCanvas(currentProjectId, saveData as any)
        } catch (saveError) {
          console.error('保存空白画布数据失败:', saveError)
        }
      }
    } catch (error) {
      console.error('加载画布数据失败:', error)
    } finally {
      setTimeout(() => {
        isInitialLoadRef.current = false
      }, 100)
    }
  }, [currentProjectId, setConnections])

  const saveCanvas = useCallback(async () => {
    if (!editorRef.current || !currentProjectId) return

    setSaveStatus('saving')
    try {
      const snapshot = getSnapshot(editorRef.current.store)
      const saveData = {
        document: snapshot,
        connections: connectionsRef.current,
      }
      await canvasApi.saveCanvas(currentProjectId, saveData as any)
      setSaveStatus('saved')
      setTimeout(() => setSaveStatus('idle'), 2000)
    } catch (error) {
      console.error('保存画布失败:', error)
      setSaveStatus('error')
      setTimeout(() => setSaveStatus('idle'), 3000)
    }
  }, [currentProjectId])

  const debouncedSave = useCallback(() => {
    if (isInitialLoadRef.current) return

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }
    saveTimeoutRef.current = setTimeout(() => {
      saveCanvas()
    }, 2000)
  }, [saveCanvas])

  const handleMount = useCallback((editor: Editor) => {
    editorRef.current = editor
    setEditor(editor)

    const syncSelectedNode = () => {
      const selectedIds = editor.getSelectedShapeIds()
      if (selectedIds.length === 1) {
        const shape = editor.getShape(selectedIds[0])
        const shapeType = shape?.type as string
        if (shape && (shapeType === 'text-node' || shapeType === 'image-node' || shapeType === 'video-node' || shapeType === 'storyboard-node' || shapeType === 'audio-node' || shapeType === 'script-generator-node')) {
          const props = (shape as any).props
          setSelectedNode(shape.id, {
            ...props,
            shapeId: shape.id,
          })
        } else {
          setSelectedNode(null, null)
        }
      } else {
        setSelectedNode(null, null)
      }
    }

    editor.store.listen(
      (event: any) => {
        const shapes = editor.getCurrentPageShapes()
        setShapeCount(shapes.length)
        debouncedSave()

        syncSelectedNode()

        if (event.changes?.shape) {
          const removed = event.changes.shape.removed
          if (removed && Object.keys(removed).length > 0) {
            const removedIds = Object.keys(removed)
            const currentConnections = useCanvasStore.getState().connections
            const remainingConnections = currentConnections.filter(
              (conn) =>
                !removedIds.includes(conn.fromNodeId) &&
                !removedIds.includes(conn.toNodeId)
            )
            if (remainingConnections.length !== currentConnections.length) {
              useCanvasStore.getState().setConnections(remainingConnections)
            }
          }
        }
      },
      { scope: 'document' }
    )

    editor.store.listen(
      () => {
        syncSelectedNode()
        const camera = editor.getCamera()
        setZoomLevel(camera.z)
      },
      { scope: 'session' }
    )

    setIsLoading(false)

    if (currentProjectId && !hasLoadedRef.current) {
      hasLoadedRef.current = true
      loadCanvasData(editor)
    }
  }, [currentProjectId, debouncedSave, loadCanvasData, setEditor, setSelectedNode])

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
      setEditor(null)
      setSelectedNode(null, null)
    }
  }, [setEditor, setSelectedNode])

  useEffect(() => {
    if (!isInitialLoadRef.current) {
      debouncedSave()
    }
  }, [connections, debouncedSave])

  useEffect(() => {
    if (shouldZoomToFit && highlightedNodeIds.length > 0 && !isLoading) {
      const timer = setTimeout(() => {
        zoomToFitNodes(highlightedNodeIds)
        setShouldZoomToFit(false)

        setTimeout(() => {
          clearHighlightedNodes()
        }, 3000)
      }, 300)

      return () => clearTimeout(timer)
    }
  }, [shouldZoomToFit, highlightedNodeIds, isLoading, zoomToFitNodes, setShouldZoomToFit, clearHighlightedNodes])

  useEffect(() => {
    if (canvasJumpParams?.nodeId && !isLoading && editorRef.current) {
      const timer = setTimeout(() => {
        jumpToNode(canvasJumpParams.nodeId)
        setCanvasJumpParams(null)
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [canvasJumpParams, isLoading, jumpToNode, setCanvasJumpParams])

  // 监听待推送到画布的图片：画布加载完成后在视口中心创建图片节点
  useEffect(() => {
    if (!pendingCanvasImage || !editorRef.current || isLoading) return
    const editor = editorRef.current

    // 延迟一帧执行，确保画布 mount 流程完全结束
    const timer = setTimeout(() => {
      const viewportCenter = editor.getViewportScreenCenter()
      const pageCenter = editor.screenToPage(viewportCenter)

      const imageNodeConfig: ImageNodeConfig = {
        providerId: '',
        model: pendingCanvasImage.model || '',
        positivePrompt: pendingCanvasImage.prompt,
        negativePrompt: pendingCanvasImage.negativePrompt || '',
        width: pendingCanvasImage.width,
        height: pendingCanvasImage.height,
        steps: 20,
        cfgScale: 7,
        sampler: 'Euler a',
        seed: -1,
        images: [pendingCanvasImage.url],
        currentTaskId: '',
      }

      const newShape = editor.createShape({
        type: 'image-node' as any,
        x: pageCenter.x - 150,
        y: pageCenter.y - 190,
        props: {
          w: 300,
          h: 380,
          nodeId: crypto.randomUUID(),
          nodeType: 'image-node',
          title: '生图结果',
          status: NodeStatus.SUCCESS,
          config: imageNodeConfig,
          inputPorts: [
            { id: 'input-1', label: '提示词输入', type: 'input', dataType: 'text' },
            { id: 'input-2', label: '参考图输入', type: 'input', dataType: 'image' },
          ],
          outputPorts: [
            { id: 'output-1', label: '图片输出', type: 'output', dataType: 'image' },
          ],
        } as any,
      })

      editor.select(newShape.id as any)
      // 消费后清空待处理状态
      setPendingCanvasImage(null)
    }, 300)

    return () => clearTimeout(timer)
  }, [pendingCanvasImage, isLoading, setPendingCanvasImage])

  const isPromptDrag = useCallback((e: React.DragEvent | DragEvent) => {
    if (!e.dataTransfer) return false
    return Array.from(e.dataTransfer.types).includes(DRAG_TYPES.PROMPT)
  }, [])

  const isAssetDrag = useCallback((e: React.DragEvent | DragEvent) => {
    if (!e.dataTransfer) return false
    return Array.from(e.dataTransfer.types).includes(DRAG_TYPES.ASSET)
  }, [])

  const getPromptFromDragEvent = useCallback((e: React.DragEvent | DragEvent): PromptItem | null => {
    if (!e.dataTransfer) return null
    const data = e.dataTransfer.getData(DRAG_TYPES.PROMPT)
    if (!data) return null
    try {
      return JSON.parse(data)
    } catch {
      return null
    }
  }, [])

  const getAssetFromDragEvent = useCallback((e: React.DragEvent | DragEvent): Asset | null => {
    if (!e.dataTransfer) return null
    const data = e.dataTransfer.getData(DRAG_TYPES.ASSET)
    if (!data) return null
    try {
      return JSON.parse(data)
    } catch {
      return null
    }
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    if (!isPromptDrag(e) && !isAssetDrag(e)) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
    setIsPromptDragOver(true)
  }, [isPromptDrag, isAssetDrag])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    if (!isPromptDrag(e) && !isAssetDrag(e)) return
    const rect = canvasContainerRef.current?.getBoundingClientRect()
    if (!rect) return
    const { clientX, clientY } = e
    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      setIsPromptDragOver(false)
    }
  }, [isPromptDrag, isAssetDrag])

  const handleDrop = useCallback((e: React.DragEvent) => {
    if (!editorRef.current) return
    e.preventDefault()
    setIsPromptDragOver(false)

    // 处理提示词拖拽
    if (isPromptDrag(e)) {
      const prompt = getPromptFromDragEvent(e)
      if (!prompt) return

      const editor = editorRef.current
      const clientPoint = { x: e.clientX, y: e.clientY }
      const pagePoint = editor.screenToPage(clientPoint as any)

      const targetShape = editor.getShapesAtPoint(pagePoint as any)[0]

      if (targetShape) {
        const shapeType = targetShape.type as string
        if (shapeType === 'text-node' || shapeType === 'image-node') {
          return
        }
      }

      const nodeProps = createTextNodePropsFromPrompt(prompt)
      const newShape = editor.createShape({
        type: 'text-node' as any,
        x: pagePoint.x - nodeProps.w / 2,
        y: pagePoint.y - nodeProps.h / 2,
        props: nodeProps as any,
      })

      editor.select(newShape.id as any)
      return
    }

    // 处理资产拖拽
    if (isAssetDrag(e)) {
      const asset = getAssetFromDragEvent(e)
      if (!asset) return

      const editor = editorRef.current
      const clientPoint = { x: e.clientX, y: e.clientY }
      const pagePoint = editor.screenToPage(clientPoint as any)

      // 根据资产类型创建对应节点
      if (asset.type === 'image') {
        // 创建图片节点
        const imageNodeConfig: ImageNodeConfig = {
          providerId: '',
          model: '',
          positivePrompt: '',
          negativePrompt: '',
          width: 512,
          height: 512,
          steps: 20,
          cfgScale: 7,
          sampler: 'Euler a',
          seed: -1,
          images: [asset.url],
          currentTaskId: '',
        }
        const imageNodeProps = {
          title: asset.name.replace(/\.[^/.]+$/, ''), // 去除扩展名
          status: NodeStatus.SUCCESS,
          config: imageNodeConfig,
        }
        const newShape = editor.createShape({
          type: 'image-node' as any,
          x: pagePoint.x - 300 / 2,
          y: pagePoint.y - 320 / 2,
          props: imageNodeProps as any,
        })
        editor.select(newShape.id as any)
      } else if (asset.type === 'video') {
        // 创建视频节点
        const videoNodeConfig: VideoNodeConfig = {
          providerId: '',
          model: '',
          positivePrompt: '',
          negativePrompt: '',
          duration: 5,
          fps: 24,
          width: 720,
          height: 1280,
          seed: -1,
          referenceImageUrl: '',
          referenceImage2Url: '',
          motionScale: 1.0,
          videos: [asset.url],
          currentTaskId: '',
        }
        const videoNodeProps = {
          w: 320,
          h: 420,
          nodeId: crypto.randomUUID(),
          nodeType: 'video-node',
          title: asset.name.replace(/\.[^/.]+$/, ''),
          status: NodeStatus.SUCCESS,
          config: videoNodeConfig,
          inputPorts: [
            { id: 'input-1', label: '提示词输入', type: 'input', dataType: 'text' },
            { id: 'input-2', label: '首图/参考图输入', type: 'input', dataType: 'image' },
            { id: 'input-3', label: '尾图输入', type: 'input', dataType: 'image' },
          ],
          outputPorts: [
            { id: 'output-1', label: '视频输出', type: 'output', dataType: 'video' },
          ],
        }
        const newShape = editor.createShape({
          type: 'video-node' as any,
          x: pagePoint.x - 320 / 2,
          y: pagePoint.y - 420 / 2,
          props: videoNodeProps as any,
        })
        editor.select(newShape.id as any)
      }
    }
  }, [isPromptDrag, isAssetDrag, getPromptFromDragEvent, getAssetFromDragEvent])

  const handleManualSave = () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }
    saveCanvas()
  }

  if (!currentProjectId) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-pink-500/20 to-rose-500/20 flex items-center justify-center mx-auto mb-4">
            <Palette size={40} className="text-pink-500" />
          </div>
          <h2 className="text-xl font-semibold mb-2">请先选择或创建项目</h2>
          <p className="text-muted-foreground">画布数据将保存在项目中</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-[#0f0f1a]">
      <div className="h-12 border-b border-white/10 flex items-center justify-between px-4 shrink-0 bg-[#16162a]/80 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg shadow-violet-500/20">
            <Palette className="text-white" size={16} />
          </div>
          <div>
            <h1 className="font-semibold text-sm text-white/90">智能画布</h1>
            <p className="text-xs text-white/40">可视化创意空间</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 text-sm text-white/50 mr-2">
            {saveStatus === 'saving' && (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>保存中...</span>
              </>
            )}
            {saveStatus === 'saved' && (
              <>
                <Check size={14} className="text-green-400" />
                <span className="text-green-400">已保存</span>
              </>
            )}
            {saveStatus === 'error' && (
              <span className="text-red-400">保存失败</span>
            )}
            {saveStatus === 'idle' && (
              <span className="text-white/30">自动保存</span>
            )}
          </div>
          <button
            onClick={handleManualSave}
            disabled={saveStatus === 'saving'}
            className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-gradient-to-r from-violet-500 to-purple-600 text-white text-sm hover:from-violet-600 hover:to-purple-700 transition-all shadow-lg shadow-violet-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save size={14} />
            保存
          </button>
        </div>
      </div>

      {/* flex-1 撑满剩余高度，min-h-0 允许在 flex column 中正确收缩，relative 作为绝对定位子元素的定位上下文 */}
      <div
        ref={canvasContainerRef}
        className={`canvas-dark-container flex-1 min-h-0 relative overflow-hidden transition-all duration-200 ${
          isPromptDragOver ? 'ring-2 ring-inset ring-violet-500 ring-offset-0' : ''
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0f0f1a] z-10">
            <div className="text-center">
              <Loader2 size={32} className="animate-spin mx-auto mb-3 text-violet-400" />
              <p className="text-white/50">加载画布中...</p>
            </div>
          </div>
        ) : null}
        {isPromptDragOver && (
          <div className="absolute inset-0 bg-violet-500/10 pointer-events-none z-30 flex items-center justify-center">
            <div className="px-6 py-3 bg-[#1a1a2e] border border-violet-500/50 rounded-xl shadow-2xl shadow-violet-500/20">
              <p className="text-sm font-medium text-violet-300">释放创建文本节点</p>
            </div>
          </div>
        )}
        {/* absolute inset-0 + h-full w-full 确保包裹 div 撑满 canvasContainerRef，为 tldraw 提供明确高度 */}
        <div className="absolute inset-0 h-full w-full">
          <CanvasErrorBoundary projectId={currentProjectId}>
            <Tldraw
              onMount={handleMount}
              shapeUtils={customShapeUtils}
            >
              <ConnectionLayer />
              <NodeContextMenu />
              <NodeFloatingToolbar />
            </Tldraw>
          </CanvasErrorBoundary>
        </div>

        <AgentFab />
      </div>

      <div className="h-12 border-t border-white/10 flex items-center justify-between px-4 shrink-0 bg-[#16162a]/80 backdrop-blur-sm">
        <div className="flex items-center gap-4">
          <AddNodeMenu editor={editorRef.current} />
          <div className="h-6 w-px bg-white/10" />
          <div className="flex items-center gap-4 text-xs text-white/50">
            <span>节点数: {shapeCount}</span>
            <span>连线数: {connections.length}</span>
            <span>缩放: {Math.round(zoomLevel * 100)}%</span>
          </div>
        </div>
        <div className="text-xs text-white/40">
          空格键拖拽平移 · 滚轮缩放 · Delete 删除 · Ctrl+Z 撤销 · 从输出端口拖拽创建连线 · 右键节点查看更多操作
        </div>
      </div>

      <SaveAsPromptModal />
    </div>
  )
}
