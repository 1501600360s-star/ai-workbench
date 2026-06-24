import { useRef, useState, useEffect, useCallback } from 'react'
import { ZoomIn, ZoomOut, Volume2, Unlock, Video, Music, ExternalLink, Trash2 } from 'lucide-react'
import { useTimelineStore } from '../store/timelineStore'
import type { TimelineTrack, TimelineClip } from '../../../shared/types/timeline'

interface TimelineTracksProps {
  projectId: string
}

interface ClipContextMenuState {
  isOpen: boolean
  x: number
  y: number
  clip: TimelineClip | null
}

const TRACK_HEIGHT = 60
const RULER_HEIGHT = 30
const TRACK_HEADER_WIDTH = 120
const MIN_SECONDS_VISIBLE = 10

export default function TimelineTracks({ projectId: _projectId }: TimelineTracksProps) {
  const {
    timelineData,
    currentTime,
    zoomLevel,
    selectedClipId,
    setCurrentTime,
    setZoomLevel,
    setSelectedClipId,
    addClip,
    updateClip,
    deleteSelectedClip,
    getAssetById,
    navigateToCanvasNode,
    deleteClip,
  } = useTimelineStore()

  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const [isDraggingPlayhead, setIsDraggingPlayhead] = useState(false)
  const [draggingClip, setDraggingClip] = useState<{
    clipId: string
    startX: number
    startLeft: number
  } | null>(null)
  const [resizingClip, setResizingClip] = useState<{
    clipId: string
    edge: 'left' | 'right'
    startX: number
    startStart: number
    startDuration: number
  } | null>(null)
  const [dragOverTrackId, setDragOverTrackId] = useState<string | null>(null)
  const [clipContextMenu, setClipContextMenu] = useState<ClipContextMenuState>({
    isOpen: false,
    x: 0,
    y: 0,
    clip: null,
  })
  const contextMenuRef = useRef<HTMLDivElement>(null)

  const pixelsPerSecond = zoomLevel
  const totalDuration = timelineData?.total_duration || 0
  const timelineWidth = Math.max(totalDuration * pixelsPerSecond, 800)

  const tracks = timelineData?.tracks || []

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target as Node)) {
        setClipContextMenu({ isOpen: false, x: 0, y: 0, clip: null })
      }
    }

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setClipContextMenu({ isOpen: false, x: 0, y: 0, clip: null })
      }
    }

    if (clipContextMenu.isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleEscape)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [clipContextMenu.isOpen])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    const ms = Math.floor((seconds % 1) * 100)
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`
  }

  const handleRulerClick = (e: React.MouseEvent) => {
    if (!scrollContainerRef.current) return
    const rect = scrollContainerRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left + scrollContainerRef.current.scrollLeft - TRACK_HEADER_WIDTH
    const time = Math.max(0, x / pixelsPerSecond)
    setCurrentTime(time)
  }

  const handlePlayheadMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsDraggingPlayhead(true)
  }

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!scrollContainerRef.current) return
      const rect = scrollContainerRef.current.getBoundingClientRect()

      if (isDraggingPlayhead) {
        const x = e.clientX - rect.left + scrollContainerRef.current.scrollLeft - TRACK_HEADER_WIDTH
        const time = Math.max(0, x / pixelsPerSecond)
        setCurrentTime(time)
      }

      if (draggingClip) {
        const dx = e.clientX - draggingClip.startX
        const deltaTime = dx / pixelsPerSecond
        const clip = findClipById(draggingClip.clipId)
        if (clip) {
          const newStart = Math.max(0, draggingClip.startLeft / pixelsPerSecond + deltaTime)
          updateClip(draggingClip.clipId, { start: newStart })
        }
      }

      if (resizingClip) {
        const dx = e.clientX - resizingClip.startX
        const deltaTime = dx / pixelsPerSecond

        if (resizingClip.edge === 'right') {
          const newDuration = Math.max(0.1, resizingClip.startDuration + deltaTime)
          updateClip(resizingClip.clipId, { duration: newDuration })
        } else {
          const newStart = Math.max(0, resizingClip.startStart + deltaTime)
          const newDuration = Math.max(0.1, resizingClip.startStart + resizingClip.startDuration - newStart)
          updateClip(resizingClip.clipId, { start: newStart, duration: newDuration })
        }
      }
    },
    [isDraggingPlayhead, draggingClip, resizingClip, pixelsPerSecond, setCurrentTime, updateClip]
  )

  const handleMouseUp = useCallback(() => {
    setIsDraggingPlayhead(false)
    setDraggingClip(null)
    setResizingClip(null)
  }, [])

  useEffect(() => {
    if (isDraggingPlayhead || draggingClip || resizingClip) {
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
      return () => {
        window.removeEventListener('mousemove', handleMouseMove)
        window.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }, [isDraggingPlayhead, draggingClip, resizingClip, handleMouseMove, handleMouseUp])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedClipId) {
          e.preventDefault()
          deleteSelectedClip()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedClipId, deleteSelectedClip])

  const findClipById = (clipId: string): TimelineClip | undefined => {
    if (!timelineData) return undefined
    for (const track of timelineData.tracks) {
      const clip = track.clips.find((c) => c.id === clipId)
      if (clip) return clip
    }
    return undefined
  }

  const handleClipMouseDown = (e: React.MouseEvent, clip: TimelineClip) => {
    e.stopPropagation()
    setSelectedClipId(clip.id)
    setDraggingClip({
      clipId: clip.id,
      startX: e.clientX,
      startLeft: clip.start * pixelsPerSecond,
    })
  }

  const handleClipDoubleClick = (clip: TimelineClip) => {
    const asset = getAssetById(clip.asset_id)
    if (asset?.source_node_id) {
      navigateToCanvasNode(asset.source_node_id)
    }
  }

  const handleClipContextMenu = (e: React.MouseEvent, clip: TimelineClip) => {
    e.preventDefault()
    e.stopPropagation()
    setSelectedClipId(clip.id)
    setClipContextMenu({
      isOpen: true,
      x: e.clientX,
      y: e.clientY,
      clip,
    })
  }

  const handleJumpToSource = () => {
    if (clipContextMenu.clip) {
      const asset = getAssetById(clipContextMenu.clip.asset_id)
      if (asset?.source_node_id) {
        navigateToCanvasNode(asset.source_node_id)
      }
    }
    setClipContextMenu({ isOpen: false, x: 0, y: 0, clip: null })
  }

  const handleDeleteClip = () => {
    if (clipContextMenu.clip?.id) {
      deleteClip(clipContextMenu.clip.id)
    }
    setClipContextMenu({ isOpen: false, x: 0, y: 0, clip: null })
  }

  const handleClipResizeLeft = (e: React.MouseEvent, clip: TimelineClip) => {
    e.stopPropagation()
    setResizingClip({
      clipId: clip.id,
      edge: 'left',
      startX: e.clientX,
      startStart: clip.start,
      startDuration: clip.duration,
    })
  }

  const handleClipResizeRight = (e: React.MouseEvent, clip: TimelineClip) => {
    e.stopPropagation()
    setResizingClip({
      clipId: clip.id,
      edge: 'right',
      startX: e.clientX,
      startStart: clip.start,
      startDuration: clip.duration,
    })
  }

  const handleTrackDragOver = (e: React.DragEvent, trackId: string) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
    setDragOverTrackId(trackId)
  }

  const handleTrackDragLeave = () => {
    setDragOverTrackId(null)
  }

  const handleTrackDrop = (e: React.DragEvent, track: TimelineTrack) => {
    e.preventDefault()
    setDragOverTrackId(null)

    const assetId = e.dataTransfer.getData('application/x-timeline-asset')
    if (!assetId) return

    const asset = getAssetById(assetId)
    if (!asset) return

    if (!scrollContainerRef.current) return
    const rect = scrollContainerRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left + scrollContainerRef.current.scrollLeft - TRACK_HEADER_WIDTH
    const startTime = Math.max(0, x / pixelsPerSecond)

    const snappedTime = Math.round(startTime * 2) / 2
    addClip(track.id, asset, snappedTime)
  }

  const handleZoomIn = () => {
    setZoomLevel(zoomLevel + 10)
  }

  const handleZoomOut = () => {
    setZoomLevel(zoomLevel - 10)
  }

  const handleZoomSlider = (e: React.ChangeEvent<HTMLInputElement>) => {
    setZoomLevel(Number(e.target.value))
  }

  const renderRuler = () => {
    const marks: number[] = []
    const step = pixelsPerSecond >= 50 ? 1 : pixelsPerSecond >= 25 ? 2 : 5
    const endTime = Math.max(totalDuration + 10, MIN_SECONDS_VISIBLE)
    for (let t = 0; t <= endTime; t += step) {
      marks.push(t)
    }

    return (
      <div
        className="relative border-b border-border bg-muted/30"
        style={{ height: RULER_HEIGHT, width: timelineWidth + TRACK_HEADER_WIDTH }}
        onClick={handleRulerClick}
      >
        <div
          className="absolute top-0 bottom-0 border-r border-border/50 bg-muted/20"
          style={{ left: TRACK_HEADER_WIDTH, width: 0 }}
        />
        {marks.map((time) => (
          <div
            key={time}
            className="absolute top-0 h-full flex flex-col justify-end"
            style={{ left: TRACK_HEADER_WIDTH + time * pixelsPerSecond }}
          >
            <div className="w-px h-2 bg-border" />
            <span className="text-[10px] text-muted-foreground -translate-x-1/2 pb-1">
              {formatTime(time).slice(0, 5)}
            </span>
          </div>
        ))}
      </div>
    )
  }

  const getTrackIcon = (type: string) => {
    if (type === 'video') return <Video size={14} />
    return <Music size={14} />
  }

  const getClipColor = (type: string) => {
    if (type === 'video') return 'from-violet-500 to-indigo-500'
    return 'from-emerald-500 to-teal-500'
  }

  const contextMenuClip = clipContextMenu.clip
  const contextMenuAsset = contextMenuClip ? getAssetById(contextMenuClip.asset_id) : null

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border">
        <div className="text-sm font-medium">时间轴</div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleZoomOut}
            className="p-1 rounded hover:bg-muted transition-colors"
            title="缩小"
          >
            <ZoomOut size={14} />
          </button>
          <input
            type="range"
            min="10"
            max="200"
            value={zoomLevel}
            onChange={handleZoomSlider}
            className="w-24 h-1 appearance-none bg-muted rounded-full cursor-pointer"
          />
          <button
            onClick={handleZoomIn}
            className="p-1 rounded hover:bg-muted transition-colors"
            title="放大"
          >
            <ZoomIn size={14} />
          </button>
        </div>
      </div>

      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-auto"
        onClick={() => {
          setSelectedClipId(null)
          setClipContextMenu({ isOpen: false, x: 0, y: 0, clip: null })
        }}
      >
        {renderRuler()}

        <div className="relative" style={{ width: timelineWidth + TRACK_HEADER_WIDTH }}>
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-30 pointer-events-none"
            style={{ left: TRACK_HEADER_WIDTH + currentTime * pixelsPerSecond }}
          >
            <div
              className="absolute -top-1 -left-1.5 w-3 h-3 bg-red-500 rotate-45 cursor-ew-resize pointer-events-auto"
              onMouseDown={handlePlayheadMouseDown}
            />
          </div>

          {tracks.map((track) => (
            <div key={track.id} className="flex border-b border-border">
              <div
                className="flex items-center justify-between px-3 border-r border-border bg-muted/30 shrink-0"
                style={{ width: TRACK_HEADER_WIDTH, height: TRACK_HEIGHT }}
              >
                <div className="flex items-center gap-2">
                  {getTrackIcon(track.type)}
                  <span className="text-xs font-medium truncate">{track.name}</span>
                </div>
                <div className="flex items-center gap-1">
                  <button className="p-1 rounded hover:bg-muted transition-colors text-muted-foreground">
                    <Volume2 size={12} />
                  </button>
                  <button className="p-1 rounded hover:bg-muted transition-colors text-muted-foreground">
                    <Unlock size={12} />
                  </button>
                </div>
              </div>

              <div
                className={`relative transition-colors ${
                  dragOverTrackId === track.id ? 'bg-violet-500/10' : ''
                }`}
                style={{ width: timelineWidth, height: TRACK_HEIGHT }}
                onDragOver={(e) => handleTrackDragOver(e, track.id)}
                onDragLeave={handleTrackDragLeave}
                onDrop={(e) => handleTrackDrop(e, track)}
              >
                {track.clips.map((clip) => {
                  const asset = getAssetById(clip.asset_id)
                  const isSelected = selectedClipId === clip.id
                  const clipWidth = clip.duration * pixelsPerSecond
                  const clipLeft = clip.start * pixelsPerSecond

                  return (
                    <div
                      key={clip.id}
                      className={`absolute top-1 bottom-1 rounded-md overflow-hidden cursor-grab active:cursor-grabbing border-2 transition-all ${
                        isSelected
                          ? 'border-white shadow-lg ring-2 ring-primary'
                          : 'border-transparent hover:border-white/30'
                      }`}
                      style={{
                        left: clipLeft,
                        width: Math.max(clipWidth, 4),
                      }}
                      onMouseDown={(e) => handleClipMouseDown(e, clip)}
                      onDoubleClick={() => handleClipDoubleClick(clip)}
                      onContextMenu={(e) => handleClipContextMenu(e, clip)}
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedClipId(clip.id)
                      }}
                    >
                      <div
                        className={`absolute inset-0 bg-gradient-to-r ${getClipColor(track.type)} opacity-80`}
                      />

                      {asset && clipWidth > 40 && (
                        <div className="relative h-full flex items-center px-2">
                          {asset.type === 'image' && asset.thumbnail_url && clipWidth > 60 && (
                            <img
                              src={asset.thumbnail_url}
                              alt={asset.name}
                              className="h-full w-10 object-cover rounded mr-2"
                            />
                          )}
                          <span className="text-xs text-white font-medium truncate">
                            {asset.name}
                          </span>
                        </div>
                      )}

                      <div
                        className="absolute left-0 top-0 bottom-0 w-1 cursor-ew-resize hover:bg-white/30"
                        onMouseDown={(e) => handleClipResizeLeft(e, clip)}
                      />
                      <div
                        className="absolute right-0 top-0 bottom-0 w-1 cursor-ew-resize hover:bg-white/30"
                        onMouseDown={(e) => handleClipResizeRight(e, clip)}
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          ))}

          {tracks.length === 0 && (
            <div
              className="flex items-center justify-center text-muted-foreground text-sm border-b border-border"
              style={{ height: TRACK_HEIGHT * 2 }}
            >
              暂无轨道，拖拽素材到此处开始编排
            </div>
          )}
        </div>
      </div>

      {clipContextMenu.isOpen && (
        <div
          ref={contextMenuRef}
          className="fixed z-[1000] min-w-[180px] rounded-lg border border-border bg-popover shadow-xl overflow-hidden"
          style={{
            left: clipContextMenu.x,
            top: clipContextMenu.y,
          }}
        >
          <div className="py-1">
            {contextMenuAsset?.source_node_id && (
              <>
                <button
                  onClick={handleJumpToSource}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-popover-foreground hover:bg-accent transition-colors"
                >
                  <ExternalLink size={16} />
                  <span>跳转到源节点</span>
                </button>
                <div className="h-px bg-border my-1" />
              </>
            )}
            <button
              onClick={handleDeleteClip}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
            >
              <Trash2 size={16} />
              <span>删除片段</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
