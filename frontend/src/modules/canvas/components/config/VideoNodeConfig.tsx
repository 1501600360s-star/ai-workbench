import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Video, Info, Play, Loader2 } from 'lucide-react'
import { useCanvasStore, type SelectedNodeShape } from '../../../../shared/store/canvasStore'
import { NodeStatus } from '../../../../shared/types/canvas-node'
import { NodeConfigHeader } from './NodeConfigHeader'
import { NodeConfigSection } from './NodeConfigSection'
import { useProviderStore } from '../../../../shared/store/providerStore'
import { submitVideoTask, pollTaskStatus } from '../../../../shared/services/taskApi'

interface VideoNodeConfigProps {
  nodeData: SelectedNodeShape
}

const statusOptions = [
  { value: NodeStatus.IDLE, label: '空闲', color: 'text-gray-400' },
  { value: NodeStatus.RUNNING, label: '运行中', color: 'text-blue-400' },
  { value: NodeStatus.SUCCESS, label: '成功', color: 'text-green-400' },
  { value: NodeStatus.ERROR, label: '错误', color: 'text-red-400' },
]

const durationOptions = [
  { label: '2 秒', value: 2 },
  { label: '4 秒', value: 4 },
  { label: '5 秒', value: 5 },
  { label: '10 秒', value: 10 },
]

const resolutionOptions = [
  { label: '720x1280 (竖屏 9:16)', width: 720, height: 1280 },
  { label: '1280x720 (横屏 16:9)', width: 1280, height: 720 },
  { label: '1024x1024 (方形 1:1)', width: 1024, height: 1024 },
  { label: '480x832 (竖屏 9:16)', width: 480, height: 832 },
  { label: '832x480 (横屏 16:9)', width: 832, height: 480 },
]

const fpsOptions = [
  { label: '12 FPS', value: 12 },
  { label: '16 FPS', value: 16 },
  { label: '24 FPS', value: 24 },
  { label: '30 FPS', value: 30 },
]

const motionOptions = [
  { label: '低', value: 0.5 },
  { label: '中', value: 1.0 },
  { label: '高', value: 2.0 },
]

const defaultConfig = {
  title: '视频节点',
  status: NodeStatus.IDLE,
  providerId: 'openai_compatible',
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
  videos: [],
  currentTaskId: '',
}

export const VideoNodeConfig: React.FC<VideoNodeConfigProps> = ({ nodeData }) => {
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

  const videoModels = useMemo(() => {
    return models.filter(m => m.type === 'video')
  }, [models])

  useEffect(() => {
    setFormValues({
      title: nodeData.title,
      status: nodeData.status,
      providerId: nodeData.config.providerId || 'openai_compatible',
      model: nodeData.config.model || '',
      positivePrompt: nodeData.config.positivePrompt || '',
      negativePrompt: nodeData.config.negativePrompt || '',
      duration: nodeData.config.duration ?? 5,
      fps: nodeData.config.fps ?? 24,
      width: nodeData.config.width || 720,
      height: nodeData.config.height || 1280,
      seed: nodeData.config.seed ?? -1,
      referenceImageUrl: nodeData.config.referenceImageUrl || '',
      referenceImage2Url: nodeData.config.referenceImage2Url || '',
      motionScale: nodeData.config.motionScale ?? 1.0,
      videos: nodeData.config.videos || [],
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
      type: 'video-node' as any,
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
      type: 'video-node' as any,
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

  const handleDurationChange = useCallback((duration: number) => {
    handleFieldChange('duration', duration)
  }, [handleFieldChange])

  const handleResolutionChange = useCallback((width: number, height: number) => {
    handleFieldChange('width', width)
    handleFieldChange('height', height)
  }, [handleFieldChange])

  const handleFpsChange = useCallback((fps: number) => {
    handleFieldChange('fps', fps)
  }, [handleFieldChange])

  const handleMotionChange = useCallback((motionScale: number) => {
    handleFieldChange('motionScale', motionScale)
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
      const result = await submitVideoTask({
        provider_id: formValues.providerId,
        model: formValues.model,
        prompt: formValues.positivePrompt,
        negative_prompt: formValues.negativePrompt,
        duration: formValues.duration,
        fps: formValues.fps,
        width: formValues.width,
        height: formValues.height,
        seed: formValues.seed,
        reference_image_url: formValues.referenceImageUrl,
        reference_image2_url: formValues.referenceImage2Url,
        motion_scale: formValues.motionScale,
      })

      updateConfig({ currentTaskId: result.task_id })

      await pollTaskStatus(
        result.task_id,
        (status) => {
          setProgress(status.progress)
          if (status.status === 'success' && status.result.videos) {
            updateConfig({ videos: status.result.videos })
            updateShapeProps({ status: NodeStatus.SUCCESS })
          }
        },
        2000,
        600000
      )
    } catch (error: any) {
      updateShapeProps({ status: NodeStatus.ERROR })
      console.error('Video generation failed:', error)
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
        duration: defaultConfig.duration,
        fps: defaultConfig.fps,
        width: defaultConfig.width,
        height: defaultConfig.height,
        seed: defaultConfig.seed,
        referenceImageUrl: defaultConfig.referenceImageUrl,
        referenceImage2Url: defaultConfig.referenceImage2Url,
        motionScale: defaultConfig.motionScale,
        videos: defaultConfig.videos,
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

  const videos = formValues.videos || []

  return (
    <div className="space-y-4">
      <NodeConfigHeader
        icon={<Video size={18} />}
        iconBg="from-violet-500/20 to-purple-500/20"
        title="视频节点"
        nodeId={nodeData.nodeId}
        status={nodeData.status as NodeStatus}
        onReset={handleReset}
      />

      <div className="space-y-3">
        <button
          onClick={handleGenerate}
          disabled={isGenerating || !formValues.positivePrompt?.trim()}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-violet-500 to-purple-500 text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-violet-500/20"
        >
          {isGenerating ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              生成中 {progress}%
            </>
          ) : (
            <>
              <Play size={18} />
              生成视频
            </>
          )}
        </button>
        {isGenerating && (
          <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-500 to-purple-500 rounded-full transition-all duration-300"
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
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">节点状态</label>
            <select
              value={formValues.status || ''}
              onChange={(e) => handleFieldChange('status', e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50"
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
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50"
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
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50"
            >
              <option value="">选择模型...</option>
              {videoModels.map(m => (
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
              placeholder="描述你想要生成的视频内容..."
              rows={5}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50 resize-none"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-red-400/80 mb-1 block">负面提示词</label>
            <textarea
              value={formValues.negativePrompt || ''}
              onChange={(e) => handleFieldChange('negativePrompt', e.target.value)}
              placeholder="描述你不想要的内容..."
              rows={3}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50 resize-none"
            />
          </div>
        </div>
      </NodeConfigSection>

      <NodeConfigSection
        title="参数设置"
        description="调整视频生成参数"
        defaultCollapsed={true}
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-2 block">视频时长</label>
            <div className="grid grid-cols-4 gap-1.5">
              {durationOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => handleDurationChange(opt.value)}
                  className={`px-2 py-1.5 rounded text-xs transition-colors ${
                    formValues.duration === opt.value
                      ? 'bg-violet-500/20 text-violet-400 border border-violet-500/50'
                      : 'bg-background text-muted-foreground border border-border hover:border-violet-500/30'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-2 block">分辨率</label>
            <div className="grid grid-cols-1 gap-1.5">
              {resolutionOptions.map((opt, idx) => (
                <button
                  key={idx}
                  onClick={() => handleResolutionChange(opt.width, opt.height)}
                  className={`px-2 py-1.5 rounded text-xs transition-colors text-left ${
                    formValues.width === opt.width && formValues.height === opt.height
                      ? 'bg-violet-500/20 text-violet-400 border border-violet-500/50'
                      : 'bg-background text-muted-foreground border border-border hover:border-violet-500/30'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-2 block">帧率 (FPS)</label>
            <div className="grid grid-cols-4 gap-1.5">
              {fpsOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => handleFpsChange(opt.value)}
                  className={`px-2 py-1.5 rounded text-xs transition-colors ${
                    formValues.fps === opt.value
                      ? 'bg-violet-500/20 text-violet-400 border border-violet-500/50'
                      : 'bg-background text-muted-foreground border border-border hover:border-violet-500/30'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">种子 (Seed)</label>
            <input
              type="number"
              value={formValues.seed ?? -1}
              onChange={(e) => handleFieldChange('seed', parseInt(e.target.value))}
              placeholder="-1 表示随机"
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-2 block">运动幅度</label>
            <div className="grid grid-cols-3 gap-1.5">
              {motionOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => handleMotionChange(opt.value)}
                  className={`px-2 py-1.5 rounded text-xs transition-colors ${
                    formValues.motionScale === opt.value
                      ? 'bg-violet-500/20 text-violet-400 border border-violet-500/50'
                      : 'bg-background text-muted-foreground border border-border hover:border-violet-500/30'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">参考图 URL (首图)</label>
            <input
              type="text"
              value={formValues.referenceImageUrl || ''}
              onChange={(e) => handleFieldChange('referenceImageUrl', e.target.value)}
              placeholder="可选，输入首图参考图 URL..."
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">尾图 URL</label>
            <input
              type="text"
              value={formValues.referenceImage2Url || ''}
              onChange={(e) => handleFieldChange('referenceImage2Url', e.target.value)}
              placeholder="可选，输入尾图参考图 URL..."
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50"
            />
          </div>
        </div>
      </NodeConfigSection>

      {videos.length > 0 && (
        <NodeConfigSection
          title="生成结果"
          description={`共 ${videos.length} 个视频`}
        >
          <div className="space-y-2">
            {videos.map((video: string, idx: number) => (
              <div key={idx} className="relative rounded-lg overflow-hidden bg-background border border-border">
                <video
                  src={video}
                  controls
                  className="w-full aspect-video object-contain"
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
            <div key={port.id} className="flex items-center justify-between pl-3 border-l-2 border-violet-500/50">
              <span className="text-muted-foreground">{port.label}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-400">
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

export default VideoNodeConfig
