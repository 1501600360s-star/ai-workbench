import React, { useState, useCallback } from 'react'
import { BaseNodeComponent } from '../base/BaseNodeComponent'
import type { StoryboardNodeProps, NodePort, PortDataType, StoryboardCell } from '../../../../shared/types/canvas-node'
import { NodeStatus } from '../../../../shared/types/canvas-node'
import { Film, Plus, Settings, Play, Loader2, AlertCircle, Clock, Image as ImageIcon } from 'lucide-react'
import { useEditor } from 'tldraw'
import { StoryboardCellEditor } from '../../components/StoryboardCellEditor'
import { submitImageTask, pollTaskStatus } from '../../../../shared/services/taskApi'

interface StoryboardNodeComponentProps {
  shape: {
    props: StoryboardNodeProps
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

const calculateNodeHeight = (cellCount: number): number => {
  const rows = Math.ceil((cellCount + 1) / 3)
  const headerHeight = 40
  const footerHeight = 40
  const cellHeight = 130
  const gap = 8
  const padding = 12
  return headerHeight + footerHeight + padding * 2 + rows * cellHeight + (rows - 1) * gap
}

const statusColors: Record<string, string> = {
  draft: 'border-white/10',
  generating: 'border-blue-500/50',
  success: 'border-green-500/50',
  error: 'border-red-500/50',
}

const statusBgColors: Record<string, string> = {
  draft: 'bg-white/5',
  generating: 'bg-blue-500/10',
  success: 'bg-green-500/10',
  error: 'bg-red-500/10',
}

export const StoryboardNodeComponent: React.FC<StoryboardNodeComponentProps> = ({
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
  const { config } = shape.props
  const { cells, providerId, model, width, height, styleReference } = config
  const [selectedCellId, setSelectedCellId] = useState<string | null>(null)
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [isBatchGenerating, setIsBatchGenerating] = useState(false)
  const [batchProgress, setBatchProgress] = useState(0)

  const updateShapeProps = useCallback((updates: Record<string, any>) => {
    editor.updateShape({
      id: shape.id,
      type: 'storyboard-node' as any,
      props: {
        ...shape.props,
        ...updates,
      },
    } as any)
  }, [editor, shape.id, shape.props])

  const updateCells = useCallback((newCells: StoryboardCell[]) => {
    const newHeight = calculateNodeHeight(newCells.length)
    updateShapeProps({
      h: newHeight,
      config: {
        ...shape.props.config,
        cells: newCells,
      },
    })
  }, [updateShapeProps, shape.props.config])

  const handleAddCell = useCallback(() => {
    const newCell: StoryboardCell = {
      id: crypto.randomUUID(),
      index: cells.length + 1,
      description: '',
      duration: 2,
      imageUrl: '',
      status: 'draft',
      referenceImage: '',
      cameraMovement: '',
      notes: '',
    }
    updateCells([...cells, newCell])
  }, [cells, updateCells])

  const handleCellClick = useCallback((cellId: string) => {
    setSelectedCellId(cellId)
    setIsEditorOpen(true)
  }, [])

  const handleUpdateCell = useCallback((cellId: string, updates: Partial<StoryboardCell>) => {
    const newCells = cells.map((cell) =>
      cell.id === cellId ? { ...cell, ...updates } : cell
    )
    updateCells(newCells)
  }, [cells, updateCells])

  const handleDeleteCell = useCallback((cellId: string) => {
    const newCells = cells
      .filter((cell) => cell.id !== cellId)
      .map((cell, idx) => ({ ...cell, index: idx + 1 }))
    updateCells(newCells)
  }, [cells, updateCells])

  const handleGenerateSingle = useCallback(async (cellId: string) => {
    const cell = cells.find((c) => c.id === cellId)
    if (!cell || cell.status === 'generating') return
    if (!cell.description.trim()) return

    handleUpdateCell(cellId, { status: 'generating' })
    updateShapeProps({ status: NodeStatus.RUNNING })

    try {
      const fullPrompt = styleReference
        ? `${styleReference}, ${cell.description}`
        : cell.description

      const result = await submitImageTask({
        provider_id: providerId,
        model: model,
        prompt: fullPrompt,
        width: width,
        height: height,
        seed: -1,
        n: 1,
      })

      await pollTaskStatus(
        result.task_id,
        (taskStatus) => {
          if (taskStatus.status === 'success' && taskStatus.result.images) {
            handleUpdateCell(cellId, {
              status: 'success',
              imageUrl: taskStatus.result.images[0],
            })
          }
        },
        2000,
        300000
      )

      const allDone = cells.every(
        (c) => c.id === cellId || c.status === 'success' || c.status === 'error'
      )
      if (allDone) {
        updateShapeProps({ status: NodeStatus.SUCCESS })
      } else {
        updateShapeProps({ status: NodeStatus.IDLE })
      }
    } catch (error) {
      handleUpdateCell(cellId, { status: 'error' })
      const hasError = cells.some((c) => c.id === cellId || c.status === 'error')
      updateShapeProps({ status: hasError ? NodeStatus.ERROR : NodeStatus.IDLE })
      console.error('Single cell generation failed:', error)
    }
  }, [cells, providerId, model, width, height, styleReference, handleUpdateCell, updateShapeProps])

  const handleBatchGenerate = useCallback(async () => {
    if (isBatchGenerating) return
    const draftCells = cells.filter((c) => c.status === 'draft' || c.status === 'error')
    if (draftCells.length === 0) return

    setIsBatchGenerating(true)
    setBatchProgress(0)
    updateShapeProps({ status: NodeStatus.RUNNING })

    let successCount = 0
    let errorCount = 0

    for (let i = 0; i < draftCells.length; i++) {
      const cell = draftCells[i]
      if (!cell.description.trim()) {
        errorCount++
        continue
      }

      handleUpdateCell(cell.id, { status: 'generating' })
      setBatchProgress(Math.round(((i + 0.3) / draftCells.length) * 100))

      try {
        const fullPrompt = styleReference
          ? `${styleReference}, ${cell.description}`
          : cell.description

        const result = await submitImageTask({
          provider_id: providerId,
          model: model,
          prompt: fullPrompt,
          width: width,
          height: height,
          seed: -1,
          n: 1,
        })

        await pollTaskStatus(
          result.task_id,
          () => {},
          2000,
          300000
        ).then((taskStatus) => {
          if (taskStatus.status === 'success' && taskStatus.result.images) {
            handleUpdateCell(cell.id, {
              status: 'success',
              imageUrl: taskStatus.result.images[0],
            })
            successCount++
          } else {
            handleUpdateCell(cell.id, { status: 'error' })
            errorCount++
          }
        })
      } catch {
        handleUpdateCell(cell.id, { status: 'error' })
        errorCount++
      }

      setBatchProgress(Math.round(((i + 1) / draftCells.length) * 100))
    }

    setIsBatchGenerating(false)
    if (errorCount > 0) {
      updateShapeProps({ status: NodeStatus.ERROR })
    } else if (successCount > 0) {
      updateShapeProps({ status: NodeStatus.SUCCESS })
    } else {
      updateShapeProps({ status: NodeStatus.IDLE })
    }
  }, [isBatchGenerating, cells, providerId, model, width, height, styleReference, handleUpdateCell, updateShapeProps])

  const totalDuration = cells.reduce((sum, cell) => sum + cell.duration, 0)
  const selectedCell = cells.find((c) => c.id === selectedCellId) || null

  const currentIndex = selectedCell ? cells.findIndex((c) => c.id === selectedCell.id) : -1

  const handlePrevCell = useCallback(() => {
    if (currentIndex > 0) {
      setSelectedCellId(cells[currentIndex - 1].id)
    }
  }, [currentIndex, cells])

  const handleNextCell = useCallback(() => {
    if (currentIndex < cells.length - 1) {
      setSelectedCellId(cells[currentIndex + 1].id)
    }
  }, [currentIndex, cells])

  const renderCell = (cell: StoryboardCell) => (
    <div
      key={cell.id}
      className={`
        relative rounded-lg border-2 overflow-hidden cursor-pointer
        transition-all duration-200 group
        ${statusColors[cell.status]}
        ${statusBgColors[cell.status]}
        ${selectedCellId === cell.id ? 'ring-2 ring-violet-500 ring-offset-1 ring-offset-[#1a1a2e]' : ''}
        hover:border-violet-500/50 hover:scale-[1.02]
      `}
      style={{ height: 130 }}
      onClick={() => handleCellClick(cell.id)}
    >
      <div className="absolute top-1.5 left-1.5 z-10">
        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-black/60 text-white/80">
          #{cell.index}
        </span>
      </div>

      <div className="absolute top-1.5 right-1.5 z-10 flex items-center gap-1">
        <span className="px-1.5 py-0.5 rounded text-[10px] bg-black/60 text-white/80 flex items-center gap-0.5">
          <Clock size={8} />
          {cell.duration}s
        </span>
      </div>

      <div className="absolute inset-0 flex flex-col">
        <div className="flex-1 relative">
          {cell.status === 'success' && cell.imageUrl ? (
            <img
              src={cell.imageUrl}
              alt={`Shot ${cell.index}`}
              className="w-full h-full object-cover"
            />
          ) : cell.status === 'generating' ? (
            <div className="w-full h-full flex items-center justify-center">
              <Loader2 size={20} className="text-blue-400 animate-spin" />
            </div>
          ) : cell.status === 'error' ? (
            <div className="w-full h-full flex items-center justify-center">
              <AlertCircle size={20} className="text-red-400" />
            </div>
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <ImageIcon size={20} className="text-white/30" />
            </div>
          )}
        </div>

        <div className="px-2 py-1.5 bg-black/40">
          <p className="text-[10px] text-white/70 truncate">
            {cell.description || '未设置描述'}
          </p>
        </div>
      </div>

      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all pointer-events-none" />
    </div>
  )

  const renderAddButton = () => (
    <div
      className="rounded-lg border-2 border-dashed border-white/20 flex flex-col items-center justify-center cursor-pointer hover:border-violet-500/50 hover:bg-violet-500/10 transition-all"
      style={{ height: 130 }}
      onClick={handleAddCell}
    >
      <Plus size={24} className="text-white/40 mb-1" />
      <span className="text-xs text-white/50">添加格子</span>
    </div>
  )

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
        <div className="w-full h-full flex flex-col p-3 gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Film size={14} className="text-violet-400" />
              <span className="text-xs font-medium text-white/80">分镜格子</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                className="p-1 rounded hover:bg-white/10 text-white/50 hover:text-white/80 transition-colors"
                title="设置"
                style={{ pointerEvents: 'all' }}
                onClick={(e) => {
                  e.stopPropagation()
                }}
              >
                <Settings size={12} />
              </button>
              <button
                className="p-1 rounded hover:bg-white/10 text-white/50 hover:text-white/80 transition-colors"
                title="添加格子"
                style={{ pointerEvents: 'all' }}
                onClick={(e) => {
                  e.stopPropagation()
                  handleAddCell()
                }}
              >
                <Plus size={12} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto">
            <div className="grid grid-cols-3 gap-2">
              {cells.map((cell) => renderCell(cell))}
              {renderAddButton()}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/5">
            <div className="flex items-center gap-3 text-[10px] text-white/50">
              <span>{cells.length} 个格子</span>
              <span>总时长 {totalDuration}s</span>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation()
                handleBatchGenerate()
              }}
              disabled={isBatchGenerating || cells.filter((c) => c.status === 'draft' || c.status === 'error').length === 0}
              className="flex items-center gap-1 px-3 py-1 rounded-md bg-gradient-to-r from-violet-500 to-purple-500 text-white text-xs hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ pointerEvents: 'all' }}
            >
              {isBatchGenerating ? (
                <>
                  <Loader2 size={12} className="animate-spin" />
                  {batchProgress}%
                </>
              ) : (
                <>
                  <Play size={12} />
                  批量生成
                </>
              )}
            </button>
          </div>
        </div>
      </BaseNodeComponent>

      {isEditorOpen && selectedCell && (
        <StoryboardCellEditor
          cell={selectedCell}
          isOpen={isEditorOpen}
          onClose={() => {
            setIsEditorOpen(false)
            setSelectedCellId(null)
          }}
          onUpdate={(updates) => handleUpdateCell(selectedCell.id, updates)}
          onDelete={() => {
            handleDeleteCell(selectedCell.id)
            setIsEditorOpen(false)
            setSelectedCellId(null)
          }}
          onGenerate={() => handleGenerateSingle(selectedCell.id)}
          onPrev={currentIndex > 0 ? handlePrevCell : undefined}
          onNext={currentIndex < cells.length - 1 ? handleNextCell : undefined}
          prevDisabled={currentIndex <= 0}
          nextDisabled={currentIndex >= cells.length - 1}
        />
      )}
    </>
  )
}

export default StoryboardNodeComponent
