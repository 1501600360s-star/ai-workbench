import React, { useState, useCallback } from 'react'
import { BaseNodeComponent } from '../base/BaseNodeComponent'
import type { AudioNodeProps, NodePort, PortDataType } from '../../../../shared/types/canvas-node'
import { NodeStatus } from '../../../../shared/types/canvas-node'
import { Volume2, Play, Loader2, RotateCcw, AlertCircle, Music } from 'lucide-react'
import { useEditor } from 'tldraw'

interface AudioNodeComponentProps {
  shape: {
    props: AudioNodeProps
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

export const AudioNodeComponent: React.FC<AudioNodeComponentProps> = ({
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
  const { text, audioUrl, duration, voiceType } = config
  const [isRunning, setIsRunning] = useState(false)
  const [progress, setProgress] = useState(0)

  const updateShapeProps = useCallback((updates: Record<string, any>) => {
    editor.updateShape({
      id: shape.id,
      type: 'audio-node' as any,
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
    if (!text.trim()) {
      return
    }

    setIsRunning(true)
    setProgress(0)
    updateShapeProps({ status: NodeStatus.RUNNING })

    try {
      await new Promise(resolve => setTimeout(resolve, 2000))
      updateConfig({ audioUrl: '' })
      updateShapeProps({ status: NodeStatus.SUCCESS })
    } catch (error) {
      updateShapeProps({ status: NodeStatus.ERROR })
      console.error('Audio generation failed:', error)
    } finally {
      setIsRunning(false)
    }
  }, [isRunning, text, updateShapeProps, updateConfig])

  const handleRetry = useCallback(() => {
    updateShapeProps({ status: NodeStatus.IDLE })
    handleRun()
  }, [updateShapeProps, handleRun])

  const renderContent = () => {
    if (status === NodeStatus.RUNNING || isRunning) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-full border-4 border-orange-500/20 border-t-orange-500 animate-spin" />
            <Loader2 size={24} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-orange-400 animate-spin" />
          </div>
          <div className="text-center">
            <p className="text-sm text-white/80 font-medium">生成中...</p>
            <p className="text-xs text-white/50 mt-1">{progress}%</p>
          </div>
          <div className="w-full max-w-[200px] h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-orange-500 to-amber-500 rounded-full transition-all duration-300"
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

    if (status === NodeStatus.SUCCESS && audioUrl) {
      return (
        <div className="w-full h-full p-3 flex flex-col gap-2">
          <div className="flex-1 relative rounded-lg overflow-hidden bg-[#0f0f1a] flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-orange-500/20 to-amber-500/20 flex items-center justify-center">
                <Volume2 size={28} className="text-orange-400" />
              </div>
              <audio controls src={audioUrl} className="w-full max-w-[220px]" style={{ pointerEvents: 'all' }} />
            </div>
          </div>
          <div className="text-xs text-white/50 text-center">
            {voiceType && <span>语音: {voiceType}</span>}
            <span className="mx-2">·</span>
            <span>{duration}秒</span>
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
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-orange-500/20 to-amber-500/20 flex items-center justify-center">
          <Music size={32} className="text-orange-400" />
        </div>
        <div className="text-center flex-1 overflow-hidden">
          <p className="text-sm text-white/80 font-medium">点击运行生成</p>
          <p className="text-xs text-white/50 mt-1 line-clamp-2">
            {text ? text.slice(0, 50) + (text.length > 50 ? '...' : '') : '请先配置文本内容'}
          </p>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation()
            handleRun()
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-gradient-to-r from-orange-500 to-amber-500 text-white text-sm hover:opacity-90 transition-opacity shadow-lg shadow-orange-500/20"
          style={{ pointerEvents: 'all' }}
        >
          <Play size={14} />
          生成音频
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
