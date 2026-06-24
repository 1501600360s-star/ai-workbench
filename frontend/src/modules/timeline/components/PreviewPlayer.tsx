import { useRef, useEffect, useState, useCallback } from 'react'
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Maximize,
  Film,
} from 'lucide-react'
import { useTimelineStore } from '../store/timelineStore'

interface PreviewPlayerProps {
  projectId: string
}

export default function PreviewPlayer({ projectId: _projectId }: PreviewPlayerProps) {
  const {
    timelineData,
    currentTime,
    isPlaying,
    setCurrentTime,
    setIsPlaying,
    getAssetById,
  } = useTimelineStore()

  const videoRef = useRef<HTMLVideoElement>(null)
  const animationFrameRef = useRef<number | null>(null)
  // 使用 ref 保存最新的 currentTime，避免动画循环依赖 currentTime 导致频繁重启
  const currentTimeRef = useRef(currentTime)
  const totalDurationRef = useRef(0)
  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  const [_isFullscreen, setIsFullscreen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  // 进度条拖动状态
  const progressBarRef = useRef<HTMLDivElement>(null)
  const [isDraggingProgress, setIsDraggingProgress] = useState(false)

  const totalDuration = timelineData?.total_duration || 0
  totalDurationRef.current = totalDuration
  currentTimeRef.current = currentTime

  const getCurrentClip = useCallback(() => {
    if (!timelineData) return null
    for (const track of timelineData.tracks) {
      if (track.type !== 'video') continue
      for (const clip of track.clips) {
        if (currentTime >= clip.start && currentTime < clip.start + clip.duration) {
          return clip
        }
      }
    }
    return null
  }, [timelineData, currentTime])

  const currentClip = getCurrentClip()
  const currentAsset = currentClip ? getAssetById(currentClip.asset_id) : null

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const togglePlay = useCallback(() => {
    setIsPlaying(!isPlaying)
  }, [isPlaying, setIsPlaying])

  // 动画循环：仅依赖 isPlaying，避免每次 currentTime 变化时重启
  useEffect(() => {
    if (!isPlaying) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
        animationFrameRef.current = null
      }
      return
    }

    let lastTime = performance.now()
    const animate = (now: number) => {
      const delta = (now - lastTime) / 1000
      lastTime = now

      const newTime = currentTimeRef.current + delta
      const total = totalDurationRef.current
      if (newTime >= total) {
        setCurrentTime(total)
        setIsPlaying(false)
        return
      }
      setCurrentTime(newTime)
      animationFrameRef.current = requestAnimationFrame(animate)
    }
    animationFrameRef.current = requestAnimationFrame(animate)

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
        animationFrameRef.current = null
      }
    }
    // 故意不依赖 currentTime，使用 ref 读取最新值
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, setCurrentTime, setIsPlaying])

  // 同步 video 元素的播放位置
  useEffect(() => {
    if (videoRef.current && currentAsset?.type === 'video') {
      // 相对于当前 clip 的内部时间
      if (currentClip) {
        const internalTime = currentTime - currentClip.start + (currentClip.trim_start || 0)
        if (Math.abs(videoRef.current.currentTime - internalTime) > 0.3) {
          videoRef.current.currentTime = internalTime
        }
      }
    }
  }, [currentTime, currentClip, currentAsset])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return
      if (e.code === 'Space') {
        e.preventDefault()
        togglePlay()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [togglePlay])

  // ===== 进度条拖动逻辑 =====
  const getTimeFromMouseEvent = useCallback((clientX: number): number => {
    if (!progressBarRef.current) return 0
    const rect = progressBarRef.current.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    return ratio * (totalDurationRef.current || 0)
  }, [])

  const handleProgressMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const time = getTimeFromMouseEvent(e.clientX)
    setCurrentTime(time)
    setIsDraggingProgress(true)
  }, [getTimeFromMouseEvent, setCurrentTime])

  // 全局 mousemove/mouseup 处理拖动
  useEffect(() => {
    if (!isDraggingProgress) return

    const handleMove = (e: MouseEvent) => {
      const time = getTimeFromMouseEvent(e.clientX)
      setCurrentTime(time)
    }
    const handleUp = () => {
      setIsDraggingProgress(false)
    }

    document.addEventListener('mousemove', handleMove)
    document.addEventListener('mouseup', handleUp)
    return () => {
      document.removeEventListener('mousemove', handleMove)
      document.removeEventListener('mouseup', handleUp)
    }
  }, [isDraggingProgress, getTimeFromMouseEvent, setCurrentTime])

  const skipBack = () => {
    setCurrentTime(Math.max(0, currentTime - 1))
  }

  const skipForward = () => {
    setCurrentTime(Math.min(totalDuration, currentTime + 1))
  }

  const toggleMute = () => {
    setIsMuted(!isMuted)
  }

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = Number(e.target.value)
    setVolume(vol)
    setIsMuted(vol === 0)
  }

  const toggleFullscreen = async () => {
    if (!containerRef.current) return
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen()
        setIsFullscreen(true)
      } else {
        await document.exitFullscreen()
        setIsFullscreen(false)
      }
    } catch (error) {
      console.error('Fullscreen error:', error)
    }
  }

  const progressPercent = totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0

  return (
    <div ref={containerRef} className="h-full flex flex-col bg-black">
      <div className="flex-1 flex items-center justify-center relative overflow-hidden">
        {currentAsset && currentAsset.type === 'image' ? (
          <img
            src={currentAsset.url}
            alt={currentAsset.name}
            className="max-w-full max-h-full object-contain"
          />
        ) : currentAsset && currentAsset.type === 'video' ? (
          <video
            ref={videoRef}
            src={currentAsset.url}
            className="max-w-full max-h-full object-contain"
            muted={isMuted}
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-gray-500">
            <Film size={64} className="mb-4 opacity-50" />
            <p className="text-sm">拖拽素材到时间轴开始预览</p>
          </div>
        )}

        {currentAsset && (
          <div className="absolute top-4 left-4 px-3 py-1.5 rounded-md bg-black/60 text-white text-sm">
            {currentAsset.name}
          </div>
        )}
      </div>

      <div className="bg-gray-900 px-4 py-3">
        {/* 自定义进度条：支持点击与拖动 */}
        <div className="flex items-center gap-3 mb-2">
          <span className="text-xs text-gray-400 w-12 text-right tabular-nums">
            {formatTime(currentTime)}
          </span>
          <div
            ref={progressBarRef}
            className="flex-1 h-4 flex items-center cursor-pointer group"
            onMouseDown={handleProgressMouseDown}
          >
            <div className="relative w-full h-1.5 bg-gray-700 rounded-full group-hover:h-2 transition-all">
              {/* 已播放部分 */}
              <div
                className="absolute left-0 top-0 h-full bg-violet-500 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
              {/* 拖动手柄 */}
              <div
                className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 bg-white rounded-full shadow-md transition-transform ${
                  isDraggingProgress ? 'scale-125' : 'group-hover:scale-110'
                }`}
                style={{ left: `${progressPercent}%` }}
              />
            </div>
          </div>
          <span className="text-xs text-gray-400 w-12 tabular-nums">
            {formatTime(totalDuration)}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              onClick={skipBack}
              className="p-2 rounded-full text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
              title="后退1秒"
            >
              <SkipBack size={18} />
            </button>
            <button
              onClick={togglePlay}
              className="p-2.5 rounded-full bg-violet-600 text-white hover:bg-violet-500 transition-colors"
              title={isPlaying ? '暂停' : '播放'}
            >
              {isPlaying ? <Pause size={20} /> : <Play size={20} />}
            </button>
            <button
              onClick={skipForward}
              className="p-2 rounded-full text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
              title="前进1秒"
            >
              <SkipForward size={18} />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={toggleMute}
                className="p-2 rounded-full text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
                title={isMuted ? '取消静音' : '静音'}
              >
                {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-20 h-1 appearance-none bg-gray-700 rounded-full cursor-pointer"
              />
            </div>

            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-full text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
              title="全屏"
            >
              <Maximize size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
