import React, { useState, useCallback, useRef, useEffect } from 'react'
import { BaseNodeComponent } from '../base/BaseNodeComponent'
import type { VideoNodeProps, NodePort, PortDataType } from '../../../../shared/types/canvas-node'
import { NodeStatus } from '../../../../shared/types/canvas-node'
import {
  Video,
  Play,
  Pause,
  RotateCcw,
  Loader2,
  Volume2,
  VolumeX,
  Maximize,
  Download,
  AlertCircle,
} from 'lucide-react'
import { submitVideoTask, pollTaskStatus } from '../../../../shared/services/taskApi'
import { useEditor } from 'tldraw'

interface VideoNodeComponentProps {
  shape: {
    props: VideoNodeProps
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

export const VideoNodeComponent: React.FC<VideoNodeComponentProps> = ({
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
  const {
    videos,
    positivePrompt,
    negativePrompt,
    providerId,
    model,
    duration,
    fps,
    width,
    height,
    seed,
    referenceImageUrl,
    referenceImage2Url,
    motionScale,
  } = config

  const videoRef = useRef<HTMLVideoElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [durationTime, setDurationTime] = useState(0)
  const [isRunning, setIsRunning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [showControls, setShowControls] = useState(false)

  const updateShapeProps = useCallback((updates: Record<string, any>) => {
    editor.updateShape({
      id: shape.id,
      type: 'video-node' as any,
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
      const result = await submitVideoTask({
        provider_id: providerId,
        model: model,
        prompt: positivePrompt,
        negative_prompt: negativePrompt,
        duration: duration,
        fps: fps,
        width: width,
        height: height,
        seed: seed,
        reference_image_url: referenceImageUrl,
        reference_image2_url: referenceImage2Url,
        motion_scale: motionScale,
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
      setIsRunning(false)
    }
  }, [
    isRunning,
    positivePrompt,
    negativePrompt,
    providerId,
    model,
    duration,
    fps,
    width,
    height,
    seed,
    referenceImageUrl,
    referenceImage2Url,
    motionScale,
    updateShapeProps,
    updateConfig,
  ])

  const handleRetry = useCallback(() => {
    updateShapeProps({ status: NodeStatus.IDLE })
    handleRun()
  }, [updateShapeProps, handleRun])

  const handleDownload = useCallback((videoUrl: string) => {
    const link = document.createElement('a')
    link.href = videoUrl
    link.download = `video_${Date.now()}.mp4`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }, [])

  const togglePlay = useCallback(() => {
    if (!videoRef.current) return
    if (videoRef.current.paused) {
      videoRef.current.play()
      setIsPlaying(true)
    } else {
      videoRef.current.pause()
      setIsPlaying(false)
    }
  }, [])

  const toggleMute = useCallback(() => {
    if (!videoRef.current) return
    videoRef.current.muted = !videoRef.current.muted
    setIsMuted(videoRef.current.muted)
  }, [])

  const handleTimeUpdate = useCallback(() => {
    if (!videoRef.current) return
    setCurrentTime(videoRef.current.currentTime)
  }, [])

  const handleLoadedMetadata = useCallback(() => {
    if (!videoRef.current) return
    setDurationTime(videoRef.current.duration)
  }, [])

  const handleSeek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (!videoRef.current) return
    const time = parseFloat(e.target.value)
    videoRef.current.currentTime = time
    setCurrentTime(time)
  }, [])

  const handleFullscreen = useCallback(() => {
    if (!videoRef.current) return
    if (videoRef.current.requestFullscreen) {
      videoRef.current.requestFullscreen()
    }
  }, [])

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60)
    const seconds = Math.floor(time % 60)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const handleEnded = () => setIsPlaying(false)
    const handlePlay = () => setIsPlaying(true)
    const handlePause = () => setIsPlaying(false)

    video.addEventListener('ended', handleEnded)
    video.addEventListener('play', handlePlay)
    video.addEventListener('pause', handlePause)

    return () => {
      video.removeEventListener('ended', handleEnded)
      video.removeEventListener('play', handlePlay)
      video.removeEventListener('pause', handlePause)
    }
  }, [videos?.[0]])

  const renderContent = () => {
    if (status === NodeStatus.RUNNING || isRunning) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-full border-4 border-purple-500/20 border-t-purple-500 animate-spin" />
            <Loader2 size={24} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-purple-400 animate-spin" />
          </div>
          <div className="text-center">
            <p className="text-sm text-white/80 font-medium">生成中...</p>
            <p className="text-xs text-white/50 mt-1">{progress}%</p>
          </div>
          <div className="w-full max-w-[200px] h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-white/40">预计时间: 约 1-3 分钟</p>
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

    if (status === NodeStatus.SUCCESS && videos && videos.length > 0) {
      return (
        <div
          className="w-full h-full p-3 flex flex-col gap-2"
          onMouseEnter={() => setShowControls(true)}
          onMouseLeave={() => setShowControls(false)}
        >
          <div
            className="flex-1 relative rounded-lg overflow-hidden bg-[#0f0f1a] cursor-pointer group"
            style={{ pointerEvents: 'all' }}
            onClick={togglePlay}
          >
            <video
              ref={videoRef}
              src={videos[0]}
              className="w-full h-full object-contain"
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              muted={isMuted}
              playsInline
            />
            {!isPlaying && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <Play size={24} className="text-white ml-1" />
                </div>
              </div>
            )}
            <div
              className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2 transition-opacity duration-200 ${
                showControls || !isPlaying ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] text-white/80">{formatTime(currentTime)}</span>
                <input
                  type="range"
                  min={0}
                  max={durationTime || 0}
                  step={0.1}
                  value={currentTime}
                  onChange={handleSeek}
                  onClick={(e) => e.stopPropagation()}
                  className="flex-1 h-1 accent-purple-500 cursor-pointer"
                />
                <span className="text-[10px] text-white/80">{formatTime(durationTime)}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      togglePlay()
                    }}
                    className="p-1 rounded hover:bg-white/10 text-white transition-colors"
                  >
                    {isPlaying ? <Pause size={14} /> : <Play size={14} />}
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleMute()
                    }}
                    className="p-1 rounded hover:bg-white/10 text-white transition-colors"
                  >
                    {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  </button>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleFullscreen()
                  }}
                  className="p-1 rounded hover:bg-white/10 text-white transition-colors"
                >
                  <Maximize size={14} />
                </button>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation()
                handleDownload(videos[0])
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
                updateShapeProps({ status: NodeStatus.IDLE })
              }}
              className="flex-1 flex items-center justify-center gap-1 px-2 py-1 rounded-md bg-white/10 text-white/70 text-xs hover:bg-white/20 transition-colors"
              style={{ pointerEvents: 'all' }}
            >
              <RotateCcw size={12} />
              重新生成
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
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-violet-500/20 to-purple-500/20 flex items-center justify-center">
          <Video size={32} className="text-violet-400" />
        </div>
        <div className="text-center">
          <p className="text-sm text-white/80 font-medium">点击运行生成视频</p>
          <p className="text-xs text-white/50 mt-1">
            {positivePrompt ? positivePrompt.slice(0, 30) + (positivePrompt.length > 30 ? '...' : '') : '请先配置提示词'}
          </p>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation()
            handleRun()
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-gradient-to-r from-violet-500 to-purple-500 text-white text-sm hover:opacity-90 transition-opacity shadow-lg shadow-violet-500/20"
          style={{ pointerEvents: 'all' }}
        >
          <Play size={14} />
          生成视频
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
