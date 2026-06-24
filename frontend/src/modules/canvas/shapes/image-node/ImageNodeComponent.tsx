import React, { useState, useCallback } from 'react'
import { BaseNodeComponent } from '../base/BaseNodeComponent'
import type { ImageNodeProps, NodePort, PortDataType } from '../../../../shared/types/canvas-node'
import { NodeStatus } from '../../../../shared/types/canvas-node'
import { Image, Play, RotateCcw, Loader2, ZoomIn, Download, Copy, X, AlertCircle } from 'lucide-react'
import { submitImageTask, pollTaskStatus } from '../../../../shared/services/taskApi'
import { useEditor } from 'tldraw'

interface ImageNodeComponentProps {
  shape: {
    props: ImageNodeProps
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

export const ImageNodeComponent: React.FC<ImageNodeComponentProps> = ({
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
  const { images, positivePrompt, negativePrompt, providerId, model, width, height, steps, cfgScale, sampler, seed } = config
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const [isRunning, setIsRunning] = useState(false)
  const [progress, setProgress] = useState(0)

  const updateShapeProps = useCallback((updates: Record<string, any>) => {
    editor.updateShape({
      id: shape.id,
      type: 'image-node' as any,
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
    if (!positivePrompt.trim()) {
      return
    }

    setIsRunning(true)
    setProgress(0)
    updateShapeProps({ status: NodeStatus.RUNNING })

    try {
      const result = await submitImageTask({
        provider_id: providerId,
        model: model,
        prompt: positivePrompt,
        negative_prompt: negativePrompt,
        width: width,
        height: height,
        steps: steps,
        cfg_scale: cfgScale,
        sampler: sampler,
        seed: seed,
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
      setIsRunning(false)
    }
  }, [isRunning, positivePrompt, negativePrompt, providerId, model, width, height, steps, cfgScale, sampler, seed, updateShapeProps, updateConfig])

  const handleRetry = useCallback(() => {
    updateShapeProps({ status: NodeStatus.IDLE })
    handleRun()
  }, [updateShapeProps, handleRun])

  const handleDownload = useCallback((imageUrl: string) => {
    const link = document.createElement('a')
    link.href = imageUrl
    link.download = `image_${Date.now()}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }, [])

  const handleCopyToClipboard = useCallback(async (imageUrl: string) => {
    try {
      const response = await fetch(imageUrl)
      const blob = await response.blob()
      await navigator.clipboard.write([
        new ClipboardItem({ [blob.type]: blob })
      ])
    } catch (err) {
      console.error('复制图片失败:', err)
    }
  }, [])

  const renderContent = () => {
    if (status === NodeStatus.RUNNING || isRunning) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-full border-4 border-blue-500/20 border-t-blue-500 animate-spin" />
            <Loader2 size={24} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-blue-400 animate-spin" />
          </div>
          <div className="text-center">
            <p className="text-sm text-white/80 font-medium">生成中...</p>
            <p className="text-xs text-white/50 mt-1">{progress}%</p>
          </div>
          <div className="w-full max-w-[200px] h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all duration-300"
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

    if (status === NodeStatus.SUCCESS && images && images.length > 0) {
      return (
        <div className="w-full h-full p-3 flex flex-col gap-2">
          <div
            className="flex-1 relative rounded-lg overflow-hidden bg-[#0f0f1a] cursor-pointer group"
            style={{ pointerEvents: 'all' }}
            onClick={() => setPreviewImage(images[0])}
          >
            <img
              src={images[0]}
              alt="Generated"
              className="w-full h-full object-contain"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
              <ZoomIn size={24} className="text-white" />
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation()
                handleDownload(images[0])
              }}
              className="flex-1 flex items-center justify-center gap-1 px-2 py-1 rounded-md bg-white/10 text-white/70 text-xs hover:bg-white/20 transition-colors"
              style={{ pointerEvents: 'all' }}
            >
              <Download size={12} />
              下载
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                handleCopyToClipboard(images[0])
              }}
              className="flex-1 flex items-center justify-center gap-1 px-2 py-1 rounded-md bg-white/10 text-white/70 text-xs hover:bg-white/20 transition-colors"
              style={{ pointerEvents: 'all' }}
            >
              <Copy size={12} />
              复制
            </button>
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
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
          <Image size={32} className="text-purple-400" />
        </div>
        <div className="text-center">
          <p className="text-sm text-white/80 font-medium">点击运行生成</p>
          <p className="text-xs text-white/50 mt-1">
            {positivePrompt ? positivePrompt.slice(0, 30) + (positivePrompt.length > 30 ? '...' : '') : '请先配置提示词'}
          </p>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation()
            handleRun()
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-gradient-to-r from-purple-500 to-pink-500 text-white text-sm hover:opacity-90 transition-opacity shadow-lg shadow-purple-500/20"
          style={{ pointerEvents: 'all' }}
        >
          <Play size={14} />
          生成图片
        </button>
      </div>
    )
  }

  return (
    <>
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

      {previewImage && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm"
          style={{ pointerEvents: 'all' }}
          onClick={() => setPreviewImage(null)}
        >
          <button
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
            onClick={(e) => {
              e.stopPropagation()
              setPreviewImage(null)
            }}
          >
            <X size={24} />
          </button>
          <img
            src={previewImage}
            alt="Preview"
            className="max-w-[90vw] max-h-[90vh] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3">
            <button
              className="flex items-center gap-2 px-4 py-2 rounded-md bg-white/10 text-white hover:bg-white/20 transition-colors text-sm"
              onClick={(e) => {
                e.stopPropagation()
                handleDownload(previewImage)
              }}
            >
              <Download size={16} />
              下载图片
            </button>
            <button
              className="flex items-center gap-2 px-4 py-2 rounded-md bg-white/10 text-white hover:bg-white/20 transition-colors text-sm"
              onClick={(e) => {
                e.stopPropagation()
                handleCopyToClipboard(previewImage)
              }}
            >
              <Copy size={16} />
              复制到剪贴板
            </button>
          </div>
        </div>
      )}
    </>
  )
}
