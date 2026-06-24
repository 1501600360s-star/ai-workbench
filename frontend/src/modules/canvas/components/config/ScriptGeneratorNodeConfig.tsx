import React, { useState, useEffect, useCallback, useRef } from 'react'
import { FileText, Info, Play, Loader2 } from 'lucide-react'
import { useCanvasStore, type SelectedNodeShape } from '../../../../shared/store/canvasStore'
import { NodeStatus } from '../../../../shared/types/canvas-node'
import { NodeConfigHeader } from './NodeConfigHeader'
import { NodeConfigSection } from './NodeConfigSection'

interface ScriptGeneratorNodeConfigProps {
  nodeData: SelectedNodeShape
}

const statusOptions = [
  { value: NodeStatus.IDLE, label: '空闲', color: 'text-gray-400' },
  { value: NodeStatus.RUNNING, label: '运行中', color: 'text-blue-400' },
  { value: NodeStatus.SUCCESS, label: '成功', color: 'text-green-400' },
  { value: NodeStatus.ERROR, label: '错误', color: 'text-red-400' },
]

const styleOptions = [
  { value: '', label: '默认风格' },
  { value: 'narrative', label: '叙事风格' },
  { value: 'documentary', label: '纪录片风格' },
  { value: 'commercial', label: '广告风格' },
  { value: 'cinematic', label: '电影风格' },
  { value: 'vlog', label: 'Vlog风格' },
  { value: 'educational', label: '教育风格' },
]

const lengthOptions = [
  { value: 'short', label: '短篇 (1-2分钟)' },
  { value: 'medium', label: '中篇 (3-5分钟)' },
  { value: 'long', label: '长篇 (5-10分钟)' },
]

const defaultConfig = {
  title: '脚本生成',
  status: NodeStatus.IDLE,
  creativeInput: '',
  style: '',
  length: 'short',
  generatedScript: '',
  currentTaskId: '',
}

export const ScriptGeneratorNodeConfig: React.FC<ScriptGeneratorNodeConfigProps> = ({ nodeData }) => {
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
      creativeInput: nodeData.config.creativeInput || '',
      style: nodeData.config.style || '',
      length: nodeData.config.length || 'short',
      generatedScript: nodeData.config.generatedScript || '',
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
      type: 'script-generator-node' as any,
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
      type: 'script-generator-node' as any,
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
    if (!formValues.creativeInput?.trim()) {
      return
    }

    setIsGenerating(true)
    setProgress(0)
    updateShapeProps({ status: NodeStatus.RUNNING })

    try {
      await new Promise(resolve => setTimeout(resolve, 2000))
      const mockScript = `# 视频脚本\n\n## 创意主题\n${formValues.creativeInput}\n\n## 风格设定\n${styleOptions.find(s => s.value === formValues.style)?.label || '默认风格'}\n\n## 时长\n${lengthOptions.find(l => l.value === formValues.length)?.label || '短篇'}\n\n---\n\n### 开场 (0-10秒)\n[镜头] 全景展示主题场景\n[旁白] 引入主题，吸引观众注意力\n\n### 主体内容 (10秒-结束)\n[镜头] 多角度展示关键内容\n[旁白] 详细阐述核心信息\n\n### 结尾\n[镜头] 总结画面\n[旁白] 总结要点，引导行动\n\n---\n*本脚本由AI自动生成，可根据需要进行调整*`
      updateConfig({ generatedScript: mockScript })
      updateShapeProps({ status: NodeStatus.SUCCESS })
    } catch (error: any) {
      updateShapeProps({ status: NodeStatus.ERROR })
      console.error('Script generation failed:', error)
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
        creativeInput: defaultConfig.creativeInput,
        style: defaultConfig.style,
        length: defaultConfig.length,
        generatedScript: defaultConfig.generatedScript,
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
        icon={<FileText size={18} />}
        iconBg="from-cyan-500/20 to-teal-500/20"
        title="脚本生成节点"
        nodeId={nodeData.nodeId}
        status={nodeData.status as NodeStatus}
        onReset={handleReset}
      />

      <div className="space-y-3">
        <button
          onClick={handleGenerate}
          disabled={isGenerating || !formValues.creativeInput?.trim()}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-cyan-500 to-teal-500 text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-cyan-500/20"
        >
          {isGenerating ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              生成中 {progress}%
            </>
          ) : (
            <>
              <Play size={18} />
              生成脚本
            </>
          )}
        </button>
        {isGenerating && (
          <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-teal-500 rounded-full transition-all duration-300"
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
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">节点状态</label>
            <select
              value={formValues.status || ''}
              onChange={(e) => handleFieldChange('status', e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50"
            >
              {statusOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </div>
      </NodeConfigSection>

      <NodeConfigSection
        title="生成设置"
        description="配置脚本生成参数"
      >
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">脚本风格</label>
            <select
              value={formValues.style || ''}
              onChange={(e) => handleFieldChange('style', e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50"
            >
              {styleOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">脚本长度</label>
            <select
              value={formValues.length || 'short'}
              onChange={(e) => handleFieldChange('length', e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50"
            >
              {lengthOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </div>
      </NodeConfigSection>

      <NodeConfigSection
        title="创意输入"
        description="描述你的视频创意"
      >
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-cyan-400/80 mb-1 block">创意描述</label>
            <textarea
              value={formValues.creativeInput || ''}
              onChange={(e) => handleFieldChange('creativeInput', e.target.value)}
              placeholder="描述你想要的视频内容、主题、风格等..."
              rows={5}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 resize-none"
            />
          </div>
        </div>
      </NodeConfigSection>

      {formValues.generatedScript && (
        <NodeConfigSection
          title="生成结果"
          description="生成的脚本内容"
        >
          <div className="rounded-lg bg-background border border-border p-3 max-h-64 overflow-y-auto">
            <pre className="text-xs text-white/80 whitespace-pre-wrap font-mono leading-relaxed">
              {formValues.generatedScript}
            </pre>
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
            <div key={port.id} className="flex items-center justify-between pl-3 border-l-2 border-cyan-500/50">
              <span className="text-muted-foreground">{port.label}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-400">
                {port.dataType}
              </span>
            </div>
          ))}
        </div>
      </NodeConfigSection>
    </div>
  )
}

export default ScriptGeneratorNodeConfig
