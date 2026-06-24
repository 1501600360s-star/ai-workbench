import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Type, Info } from 'lucide-react'
import { useCanvasStore, type SelectedNodeShape } from '../../../../shared/store/canvasStore'
import { NodeStatus } from '../../../../shared/types/canvas-node'
import { DynamicForm, type FormSchema } from '../../../../shared/components/DynamicForm'
import { NodeConfigHeader } from './NodeConfigHeader'
import { NodeConfigSection } from './NodeConfigSection'

interface TextNodeConfigProps {
  nodeData: SelectedNodeShape
}

const statusOptions = [
  { value: NodeStatus.IDLE, label: '空闲', color: 'text-gray-400' },
  { value: NodeStatus.RUNNING, label: '运行中', color: 'text-blue-400' },
  { value: NodeStatus.SUCCESS, label: '成功', color: 'text-green-400' },
  { value: NodeStatus.ERROR, label: '错误', color: 'text-red-400' },
]

const defaultConfig = {
  title: '文本节点',
  status: NodeStatus.IDLE,
  positivePrompt: '',
  negativePrompt: '',
  tags: [] as string[],
  temperature: 0.7,
  maxTokens: 1024,
  topP: 0.9,
}

export const TextNodeConfig: React.FC<TextNodeConfigProps> = ({ nodeData }) => {
  const editor = useCanvasStore((state) => state.editor)
  const [formValues, setFormValues] = useState<Record<string, any>>({})
  const [copied, setCopied] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isInitializedRef = useRef(false)

  const formSchema: FormSchema = useMemo(() => [
    {
      title: '基本信息',
      description: '节点的基础配置',
      fields: [
        {
          name: 'title',
          label: '节点标题',
          type: 'text',
          placeholder: '输入节点标题...',
        },
        {
          name: 'status',
          label: '节点状态',
          type: 'select',
          options: statusOptions.map(opt => ({
            value: opt.value,
            label: opt.label,
          })),
        },
      ],
    },
    {
      title: '提示词配置',
      description: 'AI 生成提示词',
      fields: [
        {
          name: 'positivePrompt',
          label: '正面提示词',
          type: 'textarea',
          placeholder: '输入正面提示词，描述你想要生成的内容...',
          rows: 5,
        },
        {
          name: 'negativePrompt',
          label: '负面提示词',
          type: 'textarea',
          placeholder: '输入负面提示词，描述你不想要的内容...',
          rows: 3,
        },
      ],
    },
    {
      title: '标签',
      description: '用于分类和筛选',
      fields: [
        {
          name: 'tags',
          label: '节点标签',
          type: 'tags',
          placeholder: '输入标签后按回车添加...',
        },
      ],
    },
    {
      title: '高级设置',
      description: '调整生成参数',
      defaultCollapsed: true,
      fields: [
        {
          name: 'temperature',
          label: '温度 (Temperature)',
          type: 'slider',
          min: 0,
          max: 2,
          step: 0.1,
          hint: '控制生成的随机性，值越高越有创意',
        },
        {
          name: 'maxTokens',
          label: '最大 Token 数',
          type: 'number',
          min: 1,
          max: 8192,
          step: 1,
          hint: '生成内容的最大长度',
        },
        {
          name: 'topP',
          label: 'Top P',
          type: 'slider',
          min: 0,
          max: 1,
          step: 0.05,
          hint: '核采样参数，控制词汇多样性',
        },
      ],
    },
  ], [])

  useEffect(() => {
    setFormValues({
      title: nodeData.title,
      status: nodeData.status,
      positivePrompt: nodeData.config.positivePrompt || '',
      negativePrompt: nodeData.config.negativePrompt || '',
      tags: nodeData.config.tags || [],
      temperature: nodeData.config.temperature ?? 0.7,
      maxTokens: nodeData.config.maxTokens ?? 1024,
      topP: nodeData.config.topP ?? 0.9,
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
      type: 'text-node' as any,
      props: {
        ...(shape as any).props,
        ...updates,
      },
    } as any)
  }, [editor, nodeData.shapeId])

  const updateConfigField = useCallback((name: string, value: any) => {
    if (!editor) return
    const shapeId = nodeData.shapeId
    const shape = editor.getShape(shapeId as any)
    if (!shape) return
    const currentProps = (shape as any).props
    editor.updateShape({
      id: shapeId as any,
      type: 'text-node' as any,
      props: {
        ...currentProps,
        config: {
          ...currentProps.config,
          [name]: value,
        },
      },
    } as any)
  }, [editor, nodeData.shapeId])

  const handleFormChange = useCallback((values: Record<string, any>) => {
    setFormValues(values)
  }, [])

  const handleFieldChange = useCallback((name: string, value: any) => {
    if (!isInitializedRef.current) return

    setFormValues(prev => ({ ...prev, [name]: value }))

    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    debounceRef.current = setTimeout(() => {
      const topLevelFields = ['title', 'status']
      if (topLevelFields.includes(name)) {
        updateShapeProps({ [name]: value })
      } else {
        updateConfigField(name, value)
      }
    }, 300)
  }, [updateShapeProps, updateConfigField])

  const handleReset = useCallback(() => {
    setFormValues({
      title: defaultConfig.title,
      status: defaultConfig.status,
      positivePrompt: defaultConfig.positivePrompt,
      negativePrompt: defaultConfig.negativePrompt,
      tags: defaultConfig.tags,
      temperature: defaultConfig.temperature,
      maxTokens: defaultConfig.maxTokens,
      topP: defaultConfig.topP,
    })
    updateShapeProps({
      title: defaultConfig.title,
      status: defaultConfig.status,
      config: {
        positivePrompt: defaultConfig.positivePrompt,
        negativePrompt: defaultConfig.negativePrompt,
        tags: defaultConfig.tags,
        temperature: defaultConfig.temperature,
        maxTokens: defaultConfig.maxTokens,
        topP: defaultConfig.topP,
      },
    })
  }, [updateShapeProps])

  const handleCopy = useCallback(async () => {
    const positive = formValues.positivePrompt || ''
    const negative = formValues.negativePrompt || ''
    let text = positive
    if (negative) {
      text += `\n\n负面提示词:\n${negative}`
    }
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch (err) {
      console.error('复制失败:', err)
    }
  }, [formValues.positivePrompt, formValues.negativePrompt])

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
        icon={<Type size={18} />}
        iconBg="from-blue-500/20 to-purple-500/20"
        title="文本节点"
        nodeId={nodeData.nodeId}
        status={nodeData.status as NodeStatus}
        onReset={handleReset}
        onCopy={handleCopy}
        copied={copied}
      />

      <DynamicForm
        schema={formSchema}
        values={formValues}
        onChange={handleFormChange}
        onFieldChange={handleFieldChange}
      />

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

export default TextNodeConfig
