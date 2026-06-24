import { Star, Copy, Check, GripVertical } from 'lucide-react'
import { useState, useRef } from 'react'
import type { PromptItem } from '../types/prompt'
import { usePromptStore } from '../store/promptStore'
import { DRAG_TYPES } from '../constants/dnd'

interface PromptCardProps {
  prompt: PromptItem
}

export default function PromptCard({ prompt }: PromptCardProps) {
  const { currentPromptId, setCurrentPrompt, updatePrompt } = usePromptStore()
  const [copied, setCopied] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [imgError, setImgError] = useState(false)
  const dragPreviewRef = useRef<HTMLDivElement>(null)
  const isSelected = currentPromptId === prompt.id

  const handleClick = () => {
    setCurrentPrompt(prompt.id)
  }

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(prompt.positive_prompt)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch (error) {
      console.error('Failed to copy:', error)
    }
  }

  const handleFavorite = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await updatePrompt(prompt.id, { is_favorite: !prompt.is_favorite })
    } catch (error) {
      console.error('Failed to toggle favorite:', error)
    }
  }

  const handleDragStart = (e: React.DragEvent) => {
    setIsDragging(true)
    e.dataTransfer.effectAllowed = 'copy'
    e.dataTransfer.setData(DRAG_TYPES.PROMPT, JSON.stringify(prompt))

    if (dragPreviewRef.current) {
      e.dataTransfer.setDragImage(dragPreviewRef.current, 120, 40)
    }
  }

  const handleDragEnd = () => {
    setIsDragging(false)
  }

  const hasImage = prompt.image_url && !imgError

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={handleClick}
      className={`flex rounded-lg border cursor-grab transition-all hover:shadow-md relative group overflow-hidden ${
        isDragging ? 'opacity-50 scale-95' : ''
      } ${
        isSelected
          ? 'border-primary bg-primary/5'
          : 'border-border bg-card hover:border-primary/50'
      }`}
    >
      <div
        ref={dragPreviewRef}
        className="fixed -left-[9999px] top-0 w-60 p-3 rounded-lg border border-primary bg-card shadow-xl pointer-events-none z-50"
      >
        <div className="flex items-center gap-2 mb-1">
          <Star size={12} className="text-primary" />
          <span className="font-medium text-sm line-clamp-1">{prompt.title}</span>
        </div>
        <p className="text-xs text-muted-foreground line-clamp-2">{prompt.positive_prompt}</p>
      </div>

      {/* 左侧图片缩略图 */}
      {hasImage && (
        <div className="w-16 h-16 shrink-0 bg-muted/30 overflow-hidden">
          <img
            src={prompt.image_url}
            alt={prompt.title}
            className="w-full h-full object-cover"
            onError={() => setImgError(true)}
          />
        </div>
      )}

      <div className="flex-1 p-3 min-w-0">
        <div className="absolute left-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing">
          <GripVertical size={14} className="text-muted-foreground" />
        </div>
        <div className="flex items-start justify-between gap-2 mb-1">
          <h4 className="font-medium text-sm line-clamp-1 flex-1">{prompt.title}</h4>
          <button
            onClick={handleFavorite}
            className={`p-1 rounded transition-colors shrink-0 ${
              prompt.is_favorite ? 'text-yellow-500' : 'text-muted-foreground hover:text-yellow-500'
            }`}
          >
            <Star size={14} fill={prompt.is_favorite ? 'currentColor' : 'none'} />
          </button>
        </div>
        <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{prompt.positive_prompt}</p>
        <div className="flex items-center justify-between">
          {prompt.tags.length > 0 && (
            <div className="flex gap-1 flex-wrap">
              {prompt.tags.slice(0, 2).map((tag, idx) => (
                <span key={idx} className="text-[10px] bg-secondary text-secondary-foreground px-1.5 py-0.5 rounded">
                  {tag}
                </span>
              ))}
              {prompt.tags.length > 2 && (
                <span className="text-[10px] text-muted-foreground">+{prompt.tags.length - 2}</span>
              )}
            </div>
          )}
          <button
            onClick={handleCopy}
            className="p-1 rounded text-muted-foreground hover:text-primary transition-colors"
            title="复制提示词"
          >
            {copied ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
          </button>
        </div>
      </div>
    </div>
  )
}
