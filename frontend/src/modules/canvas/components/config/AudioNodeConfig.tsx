import React, { useState, useEffect, useCallback, useRef } from 'react'
import { Volume2, Info, Play, Loader2 } from 'lucide-react'
import { useCanvasStore, type SelectedNodeShape } from '../../../../shared/store/canvasStore'
import { NodeStatus } from '../../../../shared/types/canvas-node'
import { NodeConfigHeader } from './NodeConfigHeader'
import { NodeConfigSection } from './NodeConfigSection'

interface AudioNodeConfigProps {
  nodeData: SelectedNodeShape
}

const statusOptions = [
  { value: NodeStatus.IDLE, label: '空闲', color: 'text-gray-400' },
  { value: NodeStatus.RUNNING, label: '运行中', color: 'text-blue-400' },
  { value: NodeStatus.SUCCESS, label: '成功', color: 'text-green-400' },
  { value: NodeStatus.ERROR, label: '错误', color: 'text-red-400' },
]

const voiceTypeOptions = [
  { value: '', label: '选择语音类型' },
  { value: 'male', label: '男声' },
  { value: 'female', label: '女声' },
  { value: 'child', label: '童声' },
  { value: 'neutral', label: '中性' },
]

const durationOptions = [
  { value: 3, label: '3秒' },
  { value: 5, label: '5秒' },
  { value: 10, label: '10秒' },
  { value: 15, label: '15秒' },
  { value: 30, label: '30秒' },
]

const defaultConfig = {
  title: '音频节点',
  status: NodeStatus.IDLE,
  providerId: '',
  model: '',
  text: '',
  voiceType: '',
  duration: 5,
  audioUrl: '',
  currentTaskId: '',
}

export const AudioNodeConfig: React.FC<AudioNodeConfigProps> = ({ nodeData }) => {
  const editor = useCanvasStore((state) => state.editor)
  const [formValues, setFormValues] = useState<Record<string, any>>({})
  const [isGenerating, setIsGenerating] = useState(false)
  const [progress, setProgress] = useState(0)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isInitializedRef = useRef(false)

  useEffect(() => {
    setFormValues({
      title: nodeData.title,
      status: nodeData.status,
      providerId: nodeData.config.providerId || '',
      model: nodeData.config.model || '',
      text: nodeData.config.text || '',
      voiceType: nodeData.config.voiceType || '',
      duration: nodeData.config.duration || 5,
      audioUrl: nodeData.config.audioUrl || '',
      currentTaskId: nodeData.config.currentTaskId || '',
    })
    isInitializedRef.current = true
  }, [nodeData])

  const updateShapeProps = useCallback((updates: Record<string, any>) => {
    if (!editor) return
    const shapeId = nodeData.shapeId
    const shape = editor.getShape(shapeId as any)
    if (!shape) return

    editor.updateShape({
      id: shapeId as any,
      type: 'audio-node' as any,
      props: {
        ...(shape as any).props,
        ...updates,
      },
    } as any)
  }, [editor, nodeData.shapeId])

  const updateConfig = useCallback((configUpdates: Record<string, any>) => {
    if (!editor) return
    const shapeId = nodeData.shapeId
    const shape = editor.getShape(shapeId as any)
    if (!shape) return
    const currentProps = (shape as any).props
    editor.updateShape({
      id: shapeId as any,
      type: 'audio-node' as any,
      props: {
        ...currentProps,
        config: {
          ...currentProps.config,
          ...configUpdates,
        },
      },
    } as any)
  }, [editor, nodeData.shapeId])

  const handleFieldChange = useCallback((name: string, value: any) => {
    if (!isInitializedRef.current) return

    setFormValues((prev) => ({ ...prev, [name]: value }))

    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    debounceRef.current = setTimeout(() => {
      const topLevelFields = ['title', 'status']
      if (topLevelFields.includes(name)) {
        updateShapeProps({ [name]: value })
      } else {
        updateConfig({ [name]: value })
      }
    }, 300)
  }, [updateShapeProps, updateConfig])

  const handleGenerate = useCallback(async () => {
    if (isGenerating) return
    if (!formValues.text?.trim()) {
      return
    }

    setIsGenerating(true)
    setProgress(0)
    updateShapeProps({ status: NodeStatus.RUNNING })

    try {
      await new Promise(resolve => setTimeout(resolve, 2000))
      updateConfig({ audioUrl: '' })
      updateShapeProps({ status: NodeStatus.SUCCESS })
    } catch (error: any) {
      updateShapeProps({ status: NodeStatus.ERROR })
      console.error('Audio generation failed:', error)
    } finally {
      setIsGenerating(false)
    }
  }, [isGenerating, formValues, updateShapeProps, updateConfig])

  const handleReset = useCallback(() => {
    setFormValues({
      ...defaultConfig,
    })
    updateShapeProps({
      title: defaultConfig.title,
      status: defaultConfig.status,
      config: {
        providerId: defaultConfig.providerId,
        model: defaultConfig.model,
        text: defaultConfig.text,
        voiceType: defaultConfig.voiceType,
        duration: defaultConfig.duration,
        audioUrl: defaultConfig.audioUrl,
        currentTaskId: defaultConfig.currentTaskId,
      },
    })
  }, [updateShapeProps])

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }
    }
  }, [])

  return (
    <div className="space-y-4">
      <NodeConfigHeader
        icon={<Volume2 size={18} />}
        iconBg="from-orange-500/20 to-amber-500/20"
        title="音频节点"
        nodeId={nodeData.nodeId}
        status={nodeData.status as NodeStatus}
        onReset={handleReset}
      />

      <div className="space-y-3">
        <button
          onClick={handleGenerate}
          disabled={isGenerating || !formValues.text?.trim()}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-orange-500/20"
        >
          {isGenerating ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              生成中 {progress}%
            </>
          ) : (
            <>
              <Play size={18} />
              生成音频
            </>
          )}
        </button>
        {isGenerating && (
          <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-orange-500 to-amber-500 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>

      <NodeConfigSection
        title="基本信息"
        description="节点的基础配置"
      >
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">节点标题</label>
            <input
              type="text"
              value={formValues.title || ''}
              onChange={(e) => handleFieldChange('title', e.target.value)}
              placeholder="输入节点标题..."
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">节点状态</label>
            <select
              value={formValues.status || ''}
              onChange={(e) => handleFieldChange('status', e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50"
            >
              {statusOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </div>
      </NodeConfigSection>

      <NodeConfigSection
        title="模型设置"
        description="选择语音合成模型"
      >
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">语音类型</label>
            <select
              value={formValues.voiceType || ''}
              onChange={(e) => handleFieldChange('voiceType', e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50"
            >
              {voiceTypeOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">时长</label>
            <select
              value={formValues.duration || 5}
              onChange={(e) => handleFieldChange('duration', parseInt(e.target.value))}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50"
            >
              {durationOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </div>
      </NodeConfigSection>

      <NodeConfigSection
        title="文本内容"
        description="输入要转换为语音的文本"
      >
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-orange-400/80 mb-1 block">转换文本</label>
            <textarea
              value={formValues.text || ''}
              onChange={(e) => handleFieldChange('text', e.target.value)}
              placeholder="输入要转换为语音的文本内容..."
              rows={5}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 resize-none"
            />
          </div>
        </div>
      </NodeConfigSection>

      {formValues.audioUrl && (
        <NodeConfigSection
          title="生成结果"
          description="音频预览"
        >
          <div className="rounded-lg overflow-hidden bg-background border border-border p-3">
            <audio controls src={formValues.audioUrl} className="w-full" />
          </div>
        </NodeConfigSection>
      )}

      <NodeConfigSection
        title="端口信息"
        icon={<Info size={14} />}
      >
        <div className="space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-muted-foreground">输入端口</span>
            <span className="text-foreground">{nodeData.inputPorts?.length || 0} 个</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">输出端口</span>
            <span className="text-foreground">{nodeData.outputPorts?.length || 0} 个</span>
          </div>
          {nodeData.inputPorts?.map((port: any) => (
            <div key={port.id} className="flex items-center justify-between pl-3 border-l-2 border-blue-500/50">
              <span className="text-muted-foreground">{port.label}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400">
                {port.dataType}
              </span>
            </div>
          ))}
          {nodeData.outputPorts?.map((port: any) => (
            <div key={port.id} className="flex items-center justify-between pl-3 border-l-2 border-orange-500/50">
              <span className="text-muted-foreground">{port.label}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-400">
                {port.dataType}
              </span>
            </div>
          ))}
        </div>
      </NodeConfigSection>
    </div>
  )
}

export default AudioNodeConfig
