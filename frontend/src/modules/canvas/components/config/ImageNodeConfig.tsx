import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Image, Info, Play, Loader2 } from 'lucide-react'
import { useCanvasStore, type SelectedNodeShape } from '../../../../shared/store/canvasStore'
import { NodeStatus } from '../../../../shared/types/canvas-node'
import { NodeConfigHeader } from './NodeConfigHeader'
import { NodeConfigSection } from './NodeConfigSection'
import { useProviderStore } from '../../../../shared/store/providerStore'
import { submitImageTask, pollTaskStatus } from '../../../../shared/services/taskApi'

interface ImageNodeConfigProps {
  nodeData: SelectedNodeShape
}

const statusOptions = [
  { value: NodeStatus.IDLE, label: '空闲', color: 'text-gray-400' },
  { value: NodeStatus.RUNNING, label: '运行中', color: 'text-blue-400' },
  { value: NodeStatus.SUCCESS, label: '成功', color: 'text-green-400' },
  { value: NodeStatus.ERROR, label: '错误', color: 'text-red-400' },
]

const sizePresets = [
  { label: '1:1 方形 (1024x1024)', width: 1024, height: 1024 },
  { label: '9:16 竖屏 (768x1344)', width: 768, height: 1344 },
  { label: '16:9 横屏 (1344x768)', width: 1344, height: 768 },
  { label: '4:3 (1152x896)', width: 1152, height: 896 },
  { label: '3:4 (896x1152)', width: 896, height: 1152 },
]

const defaultConfig = {
  title: '图片节点',
  status: NodeStatus.IDLE,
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
}

export const ImageNodeConfig: React.FC<ImageNodeConfigProps> = ({ nodeData }) => {
  const editor = useCanvasStore((state) => state.editor)
  const { providers, fetchProviders, models, fetchModels, selectedProviderId } = useProviderStore()
  const [formValues, setFormValues] = useState<Record<string, any>>({})
  const [isGenerating, setIsGenerating] = useState(false)
  const [progress, setProgress] = useState(0)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isInitializedRef = useRef(false)

  useEffect(() => {
    fetchProviders()
  }, [fetchProviders])

  useEffect(() => {
    if (selectedProviderId) {
      fetchModels(selectedProviderId)
    }
  }, [selectedProviderId, fetchModels])

  const imageModels = useMemo(() => {
    return models.filter(m => m.type === 'image')
  }, [models])

  useEffect(() => {
    setFormValues({
      title: nodeData.title,
      status: nodeData.status,
      providerId: nodeData.config.providerId || 'openai_compatible',
      model: nodeData.config.model || 'dall-e-3',
      positivePrompt: nodeData.config.positivePrompt || '',
      negativePrompt: nodeData.config.negativePrompt || '',
      width: nodeData.config.width || 1024,
      height: nodeData.config.height || 1024,
      steps: nodeData.config.steps || 30,
      cfgScale: nodeData.config.cfgScale ?? 7,
      sampler: nodeData.config.sampler || '',
      seed: nodeData.config.seed ?? -1,
      images: nodeData.config.images || [],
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
      type: 'image-node' as any,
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
      type: 'image-node' as any,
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

  const handleSizePresetChange = useCallback((width: number, height: number) => {
    handleFieldChange('width', width)
    handleFieldChange('height', height)
  }, [handleFieldChange])

  const handleGenerate = useCallback(async () => {
    if (isGenerating) return
    if (!formValues.positivePrompt?.trim()) {
      return
    }

    setIsGenerating(true)
    setProgress(0)
    updateShapeProps({ status: NodeStatus.RUNNING })

    try {
      const result = await submitImageTask({
        provider_id: formValues.providerId,
        model: formValues.model,
        prompt: formValues.positivePrompt,
        negative_prompt: formValues.negativePrompt,
        width: formValues.width,
        height: formValues.height,
        steps: formValues.steps,
        cfg_scale: formValues.cfgScale,
        sampler: formValues.sampler,
        seed: formValues.seed,
        n: 1,
      })

      updateConfig({ currentTaskId: result.task_id })

      await pollTaskStatus(
        result.task_id,
        (status) => {
          setProgress(status.progress)
          if (status.status === 'success' && status.result.images) {
            updateConfig({ images: status.result.images })
            updateShapeProps({ status: NodeStatus.SUCCESS })
          }
        },
        2000,
        300000
      )
    } catch (error: any) {
      updateShapeProps({ status: NodeStatus.ERROR })
      console.error('Image generation failed:', error)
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
        positivePrompt: defaultConfig.positivePrompt,
        negativePrompt: defaultConfig.negativePrompt,
        width: defaultConfig.width,
        height: defaultConfig.height,
        steps: defaultConfig.steps,
        cfgScale: defaultConfig.cfgScale,
        sampler: defaultConfig.sampler,
        seed: defaultConfig.seed,
        images: defaultConfig.images,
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

  const images = formValues.images || []

  return (
    <div className="space-y-4">
      <NodeConfigHeader
        icon={<Image size={18} />}
        iconBg="from-purple-500/20 to-pink-500/20"
        title="图片节点"
        nodeId={nodeData.nodeId}
        status={nodeData.status as NodeStatus}
        onReset={handleReset}
      />

      <div className="space-y-3">
        <button
          onClick={handleGenerate}
          disabled={isGenerating || !formValues.positivePrompt?.trim()}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-purple-500/20"
        >
          {isGenerating ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              生成中 {progress}%
            </>
          ) : (
            <>
              <Play size={18} />
              生成图片
            </>
          )}
        </button>
        {isGenerating && (
          <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full transition-all duration-300"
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
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">节点状态</label>
            <select
              value={formValues.status || ''}
              onChange={(e) => handleFieldChange('status', e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50"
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
        description="选择生成模型和提供商"
      >
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">提供商</label>
            <select
              value={formValues.providerId || ''}
              onChange={(e) => handleFieldChange('providerId', e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50"
            >
              {providers.map(p => (
                <option key={p.provider_id} value={p.provider_id}>{p.provider_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">模型</label>
            <select
              value={formValues.model || ''}
              onChange={(e) => handleFieldChange('model', e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50"
            >
              <option value="">选择模型...</option>
              {imageModels.map(m => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
        </div>
      </NodeConfigSection>

      <NodeConfigSection
        title="提示词"
        description="AI 生成提示词"
      >
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-green-400/80 mb-1 block">正面提示词</label>
            <textarea
              value={formValues.positivePrompt || ''}
              onChange={(e) => handleFieldChange('positivePrompt', e.target.value)}
              placeholder="描述你想要生成的内容..."
              rows={5}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 resize-none"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-red-400/80 mb-1 block">负面提示词</label>
            <textarea
              value={formValues.negativePrompt || ''}
              onChange={(e) => handleFieldChange('negativePrompt', e.target.value)}
              placeholder="描述你不想要的内容..."
              rows={3}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 resize-none"
            />
          </div>
        </div>
      </NodeConfigSection>

      <NodeConfigSection
        title="参数设置"
        description="调整生成参数"
        defaultCollapsed={true}
      >
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-2 block">尺寸预设</label>
            <div className="grid grid-cols-2 gap-1.5">
              {sizePresets.map((preset, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSizePresetChange(preset.width, preset.height)}
                  className={`px-2 py-1.5 rounded text-xs transition-colors ${
                    formValues.width === preset.width && formValues.height === preset.height
                      ? 'bg-purple-500/20 text-purple-400 border border-purple-500/50'
                      : 'bg-background text-muted-foreground border border-border hover:border-purple-500/30'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">宽度</label>
              <input
                type="number"
                value={formValues.width || 1024}
                onChange={(e) => handleFieldChange('width', parseInt(e.target.value) || 1024)}
                min={256}
                max={2048}
                className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">高度</label>
              <input
                type="number"
                value={formValues.height || 1024}
                onChange={(e) => handleFieldChange('height', parseInt(e.target.value) || 1024)}
                min={256}
                max={2048}
                className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center justify-between">
              <span>步数 (Steps)</span>
              <span className="text-purple-400">{formValues.steps || 30}</span>
            </label>
            <input
              type="range"
              value={formValues.steps || 30}
              onChange={(e) => handleFieldChange('steps', parseInt(e.target.value))}
              min={1}
              max={100}
              className="w-full accent-purple-500"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center justify-between">
              <span>CFG Scale</span>
              <span className="text-purple-400">{formValues.cfgScale ?? 7}</span>
            </label>
            <input
              type="range"
              value={formValues.cfgScale ?? 7}
              onChange={(e) => handleFieldChange('cfgScale', parseFloat(e.target.value))}
              min={1}
              max={20}
              step={0.5}
              className="w-full accent-purple-500"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">采样器</label>
            <input
              type="text"
              value={formValues.sampler || ''}
              onChange={(e) => handleFieldChange('sampler', e.target.value)}
              placeholder="可选，如 Euler, DPM++ 等"
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">种子 (Seed)</label>
            <input
              type="number"
              value={formValues.seed ?? -1}
              onChange={(e) => handleFieldChange('seed', parseInt(e.target.value))}
              placeholder="-1 表示随机"
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50"
            />
          </div>
        </div>
      </NodeConfigSection>

      {images.length > 0 && (
        <NodeConfigSection
          title="生成结果"
          description={`共 ${images.length} 张图片`}
        >
          <div className="grid grid-cols-2 gap-2">
            {images.map((img: string, idx: number) => (
              <div key={idx} className="relative aspect-square rounded-lg overflow-hidden bg-background border border-border">
                <img
                  src={img}
                  alt={`Generated ${idx + 1}`}
                  className="w-full h-full object-contain"
                />
              </div>
            ))}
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
            <div key={port.id} className="flex items-center justify-between pl-3 border-l-2 border-purple-500/50">
              <span className="text-muted-foreground">{port.label}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400">
                {port.dataType}
              </span>
            </div>
          ))}
          {nodeData.outputPorts?.map((port: any) => (
            <div key={port.id} className="flex items-center justify-between pl-3 border-l-2 border-green-500/50">
              <span className="text-muted-foreground">{port.label}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-green-500/20 text-green-400">
                {port.dataType}
              </span>
            </div>
          ))}
        </div>
      </NodeConfigSection>
    </div>
  )
}

export default ImageNodeConfig
