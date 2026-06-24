import React, { useState, useCallback } from 'react'
import { BaseNodeComponent } from '../base/BaseNodeComponent'
import type { ScriptGeneratorNodeProps, NodePort, PortDataType } from '../../../../shared/types/canvas-node'
import { NodeStatus } from '../../../../shared/types/canvas-node'
import { FileText, Play, Loader2, RotateCcw, AlertCircle, ScrollText } from 'lucide-react'
import { useEditor } from 'tldraw'

interface ScriptGeneratorNodeComponentProps {
  shape: {
    props: ScriptGeneratorNodeProps
    id: string
    x: number
    y: number
  }
  isSelected: boolean
  onPortMouseDown?: (port: NodePort, isOutput: boolean, e: React.MouseEvent) => void
  onPortMouseEnter?: (port: NodePort, isOutput: boolean) => void
  onPortMouseLeave?: () => void
  isConnecting?: boolean
  connectingPortType?: PortDataType | null
  isPromptDragOver?: boolean
}

export const ScriptGeneratorNodeComponent: React.FC<ScriptGeneratorNodeComponentProps> = ({
  shape,
  isSelected,
  onPortMouseDown,
  onPortMouseEnter,
  onPortMouseLeave,
  isConnecting,
  connectingPortType,
  isPromptDragOver = false,
}) => {
  const editor = useEditor()
  const { config, status } = shape.props
  const { creativeInput, generatedScript, style, length } = config
  const [isRunning, setIsRunning] = useState(false)
  const [progress, setProgress] = useState(0)

  const updateShapeProps = useCallback((updates: Record<string, any>) => {
    editor.updateShape({
      id: shape.id,
      type: 'script-generator-node' as any,
      props: {
        ...shape.props,
        ...updates,
      },
    } as any)
  }, [editor, shape.id, shape.props])

  const updateConfig = useCallback((configUpdates: Record<string, any>) => {
    updateShapeProps({
      config: {
        ...shape.props.config,
        ...configUpdates,
      },
    })
  }, [updateShapeProps, shape.props.config])

  const handleRun = useCallback(async () => {
    if (isRunning) return
    if (!creativeInput.trim()) {
      return
    }

    setIsRunning(true)
    setProgress(0)
    updateShapeProps({ status: NodeStatus.RUNNING })

    try {
      await new Promise(resolve => setTimeout(resolve, 2000))
      const mockScript = `# 脚本内容\n\n基于创意："${creativeInput}"\n\n风格：${style || '默认'}\n长度：${length}\n\n这是一个自动生成的脚本示例。在实际应用中，这里会显示AI生成的完整脚本内容，包含场景描述、对话、镜头指示等。`
      updateConfig({ generatedScript: mockScript })
      updateShapeProps({ status: NodeStatus.SUCCESS })
    } catch (error) {
      updateShapeProps({ status: NodeStatus.ERROR })
      console.error('Script generation failed:', error)
    } finally {
      setIsRunning(false)
    }
  }, [isRunning, creativeInput, style, length, updateShapeProps, updateConfig])

  const handleRetry = useCallback(() => {
    updateShapeProps({ status: NodeStatus.IDLE })
    handleRun()
  }, [updateShapeProps, handleRun])

  const renderContent = () => {
    if (status === NodeStatus.RUNNING || isRunning) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-full border-4 border-cyan-500/20 border-t-cyan-500 animate-spin" />
            <Loader2 size={24} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-cyan-400 animate-spin" />
          </div>
          <div className="text-center">
            <p className="text-sm text-white/80 font-medium">生成脚本中...</p>
            <p className="text-xs text-white/50 mt-1">{progress}%</p>
          </div>
          <div className="w-full max-w-[200px] h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-teal-500 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )
    }

    if (status === NodeStatus.ERROR) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-4">
          <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center">
            <AlertCircle size={32} className="text-red-400" />
          </div>
          <div className="text-center">
            <p className="text-sm text-red-400 font-medium">生成失败</p>
            <p className="text-xs text-white/50 mt-1">请检查配置后重试</p>
          </div>
          <button
            onClick={handleRetry}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-red-500/20 text-red-400 text-xs hover:bg-red-500/30 transition-colors"
            style={{ pointerEvents: 'all' }}
          >
            <RotateCcw size={12} />
            重试
          </button>
        </div>
      )
    }

    if (status === NodeStatus.SUCCESS && generatedScript) {
      return (
        <div className="w-full h-full p-3 flex flex-col gap-2">
          <div className="flex items-center gap-1.5 text-xs text-cyan-400/80">
            <ScrollText size={14} />
            <span>脚本预览</span>
          </div>
          <div className="flex-1 overflow-y-auto text-xs text-white/70 leading-relaxed bg-[#0f0f1a] rounded-md p-2 whitespace-pre-wrap">
            {generatedScript}
          </div>
        </div>
      )
    }

    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center gap-3 p-4 cursor-pointer"
        style={{ pointerEvents: 'all' }}
        onClick={handleRun}
      >
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-cyan-500/20 to-teal-500/20 flex items-center justify-center">
          <FileText size={32} className="text-cyan-400" />
        </div>
        <div className="text-center flex-1 overflow-hidden">
          <p className="text-sm text-white/80 font-medium">点击运行生成</p>
          <p className="text-xs text-white/50 mt-1 line-clamp-2">
            {creativeInput ? creativeInput.slice(0, 50) + (creativeInput.length > 50 ? '...' : '') : '请先输入创意描述'}
          </p>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation()
            handleRun()
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-gradient-to-r from-cyan-500 to-teal-500 text-white text-sm hover:opacity-90 transition-opacity shadow-lg shadow-cyan-500/20"
          style={{ pointerEvents: 'all' }}
        >
          <Play size={14} />
          生成脚本
        </button>
      </div>
    )
  }

  return (
    <BaseNodeComponent
      shape={shape}
      isSelected={isSelected}
      onPortMouseDown={onPortMouseDown}
      onPortMouseEnter={onPortMouseEnter}
      onPortMouseLeave={onPortMouseLeave}
      isConnecting={isConnecting}
      connectingPortType={connectingPortType}
      isPromptDragOver={isPromptDragOver}
    >
      {renderContent()}
    </BaseNodeComponent>
  )
}
