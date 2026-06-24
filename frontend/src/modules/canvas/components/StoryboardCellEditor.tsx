import React, { useState, useEffect, useRef } from 'react'
import { X, Play, Loader2, ChevronLeft, ChevronRight, Trash2, Upload, Image as ImageIcon, AlertCircle } from 'lucide-react'
import type { StoryboardCell } from '../../../shared/types/canvas-node'

interface StoryboardCellEditorProps {
  cell: StoryboardCell
  isOpen: boolean
  onClose: () => void
  onUpdate: (updates: Partial<StoryboardCell>) => void
  onDelete: () => void
  onGenerate: () => void
  onPrev?: () => void
  onNext?: () => void
  prevDisabled?: boolean
  nextDisabled?: boolean
}

const cameraMovements = [
  { value: '', label: '无' },
  { value: 'push', label: '推镜头' },
  { value: 'pull', label: '拉镜头' },
  { value: 'pan', label: '摇镜头' },
  { value: 'tilt', label: '移镜头' },
  { value: 'follow', label: '跟镜头' },
  { value: 'zoom_in', label: '放大' },
  { value: 'zoom_out', label: '缩小' },
]

export const StoryboardCellEditor: React.FC<StoryboardCellEditorProps> = ({
  cell,
  isOpen,
  onClose,
  onUpdate,
  onDelete,
  onGenerate,
  onPrev,
  onNext,
  prevDisabled = false,
  nextDisabled = false,
}) => {
  const [description, setDescription] = useState(cell.description)
  const [duration, setDuration] = useState(cell.duration)
  const [referenceImage, setReferenceImage] = useState(cell.referenceImage)
  const [cameraMovement, setCameraMovement] = useState(cell.cameraMovement)
  const [notes, setNotes] = useState(cell.notes)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isInitializedRef = useRef(false)

  useEffect(() => {
    setDescription(cell.description)
    setDuration(cell.duration)
    setReferenceImage(cell.referenceImage)
    setCameraMovement(cell.cameraMovement)
    setNotes(cell.notes)
    isInitializedRef.current = true
  }, [cell.id, cell.description, cell.duration, cell.referenceImage, cell.cameraMovement, cell.notes])

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }
    }
  }, [])

  const handleFieldChange = (field: keyof StoryboardCell, value: any) => {
    if (!isInitializedRef.current) return

    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    debounceRef.current = setTimeout(() => {
      onUpdate({ [field]: value })
    }, 300)
  }

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDescription(e.target.value)
    handleFieldChange('description', e.target.value)
  }

  const handleDurationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value) || 0
    setDuration(val)
    handleFieldChange('duration', val)
  }

  const handleReferenceImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setReferenceImage(e.target.value)
    handleFieldChange('referenceImage', e.target.value)
  }

  const handleCameraMovementChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCameraMovement(e.target.value)
    handleFieldChange('cameraMovement', e.target.value)
  }

  const handleNotesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setNotes(e.target.value)
    handleFieldChange('notes', e.target.value)
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string
      setReferenceImage(dataUrl)
      handleFieldChange('referenceImage', dataUrl)
    }
    reader.readAsDataURL(file)
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-[600px] max-w-[90vw] max-h-[85vh] bg-[#1a1a2e] border border-white/10 rounded-xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-gradient-to-r from-violet-500/20 to-purple-500/20">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-violet-500/20 flex items-center justify-center">
              <ImageIcon size={16} className="text-violet-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">镜头 #{cell.index}</h3>
              <p className="text-xs text-white/50">编辑分镜格子</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={onPrev}
              disabled={prevDisabled}
              className="p-1.5 rounded-md hover:bg-white/10 text-white/60 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              title="上一镜头"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={onNext}
              disabled={nextDisabled}
              className="p-1.5 rounded-md hover:bg-white/10 text-white/60 hover:text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              title="下一镜头"
            >
              <ChevronRight size={16} />
            </button>
            <div className="w-px h-5 bg-white/10 mx-1" />
            <button
              onClick={onDelete}
              className="p-1.5 rounded-md hover:bg-red-500/20 text-white/60 hover:text-red-400 transition-colors"
              title="删除镜头"
            >
              <Trash2 size={16} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-md hover:bg-white/10 text-white/60 hover:text-white transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-white/60 mb-1.5 block">镜头描述</label>
                <textarea
                  value={description}
                  onChange={handleDescriptionChange}
                  placeholder="描述这个镜头的内容..."
                  rows={6}
                  className="w-full px-3 py-2 rounded-lg bg-[#0f0f1a] border border-white/10 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-white/60 mb-1.5 block">时长（秒）</label>
                  <input
                    type="number"
                    value={duration}
                    onChange={handleDurationChange}
                    min={0.5}
                    step={0.5}
                    className="w-full px-3 py-2 rounded-lg bg-[#0f0f1a] border border-white/10 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-white/60 mb-1.5 block">镜头运动</label>
                  <select
                    value={cameraMovement}
                    onChange={handleCameraMovementChange}
                    className="w-full px-3 py-2 rounded-lg bg-[#0f0f1a] border border-white/10 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50"
                  >
                    {cameraMovements.map((m) => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-white/60 mb-1.5 block">备注</label>
                <textarea
                  value={notes}
                  onChange={handleNotesChange}
                  placeholder="其他备注信息..."
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg bg-[#0f0f1a] border border-white/10 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50 resize-none"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-white/60 mb-1.5 block">生成结果</label>
                <div className="aspect-video rounded-lg border border-white/10 bg-[#0f0f1a] overflow-hidden">
                  {cell.status === 'success' && cell.imageUrl ? (
                    <img
                      src={cell.imageUrl}
                      alt="Generated"
                      className="w-full h-full object-cover"
                    />
                  ) : cell.status === 'generating' ? (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2">
                      <Loader2 size={24} className="text-blue-400 animate-spin" />
                      <span className="text-xs text-white/50">生成中...</span>
                    </div>
                  ) : cell.status === 'error' ? (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2">
                      <AlertCircle size={24} className="text-red-400" />
                      <span className="text-xs text-red-400">生成失败</span>
                    </div>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2">
                      <ImageIcon size={24} className="text-white/20" />
                      <span className="text-xs text-white/30">尚未生成</span>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-white/60 mb-1.5 block">参考图 URL</label>
                <input
                  type="text"
                  value={referenceImage}
                  onChange={handleReferenceImageChange}
                  placeholder="输入参考图 URL..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0f0f1a] border border-white/10 text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-white/60 mb-1.5 block">或上传参考图</label>
                <label className="flex items-center justify-center gap-2 w-full px-3 py-4 rounded-lg border border-dashed border-white/20 bg-[#0f0f1a] cursor-pointer hover:border-violet-500/50 hover:bg-violet-500/5 transition-colors">
                  <Upload size={16} className="text-white/40" />
                  <span className="text-xs text-white/50">点击上传图片</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {referenceImage && (
                <div className="relative aspect-video rounded-lg overflow-hidden border border-white/10">
                  <img
                    src={referenceImage}
                    alt="Reference"
                    className="w-full h-full object-cover"
                  />
                  <button
                    onClick={() => {
                      setReferenceImage('')
                      handleFieldChange('referenceImage', '')
                    }}
                    className="absolute top-1 right-1 p-1 rounded-full bg-black/60 text-white/70 hover:text-white transition-colors"
                  >
                    <X size={12} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between px-4 py-3 border-t border-white/10 bg-[#16162a]">
          <div className="flex items-center gap-2">
            <span className="text-xs text-white/40">
              状态: <span className={`${
                cell.status === 'success' ? 'text-green-400' :
                cell.status === 'generating' ? 'text-blue-400' :
                cell.status === 'error' ? 'text-red-400' :
                'text-white/50'
              }`}>
                {cell.status === 'draft' ? '草稿' :
                 cell.status === 'generating' ? '生成中' :
                 cell.status === 'success' ? '已生成' : '失败'}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-md text-sm text-white/70 hover:bg-white/10 transition-colors"
            >
              关闭
            </button>
            <button
              onClick={onGenerate}
              disabled={cell.status === 'generating' || !description.trim()}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-gradient-to-r from-violet-500 to-purple-500 text-white text-sm hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {cell.status === 'generating' ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  生成中
                </>
              ) : (
                <>
                  <Play size={14} />
                  生成此镜头
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default StoryboardCellEditor
