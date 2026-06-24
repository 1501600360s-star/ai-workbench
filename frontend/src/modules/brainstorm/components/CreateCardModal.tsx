import { useState, useEffect } from 'react'
import { X, Check, ChevronDown, Sparkles } from 'lucide-react'
import type { CardType, CardCreateRequest } from '../../../shared/types/brainstormCard'
import {
  CARD_TYPE_CONFIG,
} from '../../../shared/types/brainstormCard'

interface CreateCardModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: CardCreateRequest) => Promise<void>
  initialType?: CardType
  initialTitle?: string
  initialContent?: string
  sourceStepId?: number
  sourceMessageId?: string
}

export default function CreateCardModal({
  isOpen,
  onClose,
  onSubmit,
  initialType = 'character',
  initialTitle = '',
  initialContent = '',
  sourceStepId,
  sourceMessageId,
}: CreateCardModalProps) {
  const [type, setType] = useState<CardType>(initialType)
  const [title, setTitle] = useState(initialTitle)
  const [content, setContent] = useState(initialContent)
  const [negativeContent, setNegativeContent] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [showTypeDropdown, setShowTypeDropdown] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (isOpen) {
      setType(initialType)
      setTitle(initialTitle)
      setContent(initialContent)
      setNegativeContent('')
      setTagsInput('')
      setErrors({})
    }
  }, [isOpen, initialType, initialTitle, initialContent])

  const cardTypes = Object.entries(CARD_TYPE_CONFIG) as [CardType, typeof CARD_TYPE_CONFIG[CardType]][]

  const validate = () => {
    const newErrors: Record<string, string> = {}
    if (!title.trim()) newErrors.title = '请输入卡片标题'
    if (!content.trim()) newErrors.content = '请输入卡片内容'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return
    setSaving(true)
    try {
      const tags = tagsInput
        .split(/[,，]/)
        .map((t) => t.trim())
        .filter((t) => t)
      const request: CardCreateRequest = {
        type,
        title: title.trim(),
        content: content.trim(),
        negative_content: negativeContent.trim() || undefined,
        tags: tags.length > 0 ? tags : undefined,
        source_step_id: sourceStepId,
        source_message_id: sourceMessageId,
      }
      await onSubmit(request)
      onClose()
    } finally {
      setSaving(false)
    }
  }

  if (!isOpen) return null

  const selectedTypeConfig = CARD_TYPE_CONFIG[type]

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-2xl border border-border w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col animate-in fade-in zoom-in duration-200">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center">
              <Sparkles size={20} className="text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">创建创意卡片</h3>
              <p className="text-xs text-muted-foreground">保存你的创意灵感</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">卡片类型</label>
            <div className="relative">
              <button
                onClick={() => setShowTypeDropdown(!showTypeDropdown)}
                className={`
                  w-full px-4 py-3 bg-background border border-border rounded-xl
                  text-left flex items-center justify-between transition-all
                  hover:border-orange-500/50 focus:outline-none focus:ring-2 focus:ring-orange-500/30
                  ${selectedTypeConfig.borderColor} ${selectedTypeConfig.bgColor}
                `}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-xl">{selectedTypeConfig.icon}</span>
                  <span className={`text-sm font-medium ${selectedTypeConfig.color}`}>
                    {selectedTypeConfig.label}卡
                  </span>
                </div>
                <ChevronDown
                  size={18}
                  className={`text-muted-foreground transition-transform ${showTypeDropdown ? 'rotate-180' : ''}`}
                />
              </button>

              {showTypeDropdown && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-xl shadow-xl z-10 overflow-hidden">
                  {cardTypes.map(([key, config]) => (
                    <button
                      key={key}
                      onClick={() => {
                        setType(key)
                        setShowTypeDropdown(false)
                      }}
                      className={`
                        w-full px-4 py-2.5 text-left flex items-center gap-2.5
                        transition-colors hover:bg-muted
                        ${type === key ? 'bg-muted/50' : ''}
                      `}
                    >
                      <span className="text-lg">{config.icon}</span>
                      <span className={`text-sm ${config.color}`}>
                        {config.label}卡
                      </span>
                      {type === key && (
                        <Check size={16} className="ml-auto text-orange-400" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">
              标题 <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value)
                if (errors.title) setErrors({ ...errors, title: '' })
              }}
              placeholder="给卡片起个名字..."
              className={`
                w-full px-4 py-3 bg-background border rounded-xl text-sm
                focus:outline-none focus:ring-2 focus:ring-orange-500/30 transition-all
                ${errors.title ? 'border-red-500/50 focus:ring-red-500/30' : 'border-border focus:border-orange-500/50'}
              `}
            />
            {errors.title && (
              <p className="text-xs text-red-400 mt-1">{errors.title}</p>
            )}
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">
              内容描述 <span className="text-red-400">*</span>
            </label>
            <textarea
              value={content}
              onChange={(e) => {
                setContent(e.target.value)
                if (errors.content) setErrors({ ...errors, content: '' })
              }}
              placeholder="描述你的创意内容..."
              rows={5}
              className={`
                w-full px-4 py-3 bg-background border rounded-xl text-sm resize-none
                focus:outline-none focus:ring-2 focus:ring-orange-500/30 transition-all
                ${errors.content ? 'border-red-500/50 focus:ring-red-500/30' : 'border-border focus:border-orange-500/50'}
              `}
            />
            {errors.content && (
              <p className="text-xs text-red-400 mt-1">{errors.content}</p>
            )}
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">
              负面描述 <span className="text-muted-foreground font-normal">（可选）</span>
            </label>
            <textarea
              value={negativeContent}
              onChange={(e) => setNegativeContent(e.target.value)}
              placeholder="描述需要避免的内容..."
              rows={2}
              className="w-full px-4 py-3 bg-background border border-border rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500/50 transition-all"
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">
              标签 <span className="text-muted-foreground font-normal">（逗号分隔，可选）</span>
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="例如: 奇幻, 魔法, 冒险"
              className="w-full px-4 py-3 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500/50 transition-all"
            />
          </div>
        </div>

        <div className="p-5 border-t border-border flex gap-3">
          <button
            onClick={onClose}
            disabled={saving}
            className="flex-1 py-3 rounded-xl border border-border bg-background hover:bg-muted/50 transition-all font-medium text-sm"
          >
            取消
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving || !title.trim() || !content.trim()}
            className="flex-1 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium text-sm flex items-center justify-center gap-2"
          >
            {saving ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                创建中...
              </>
            ) : (
              <>
                <Check size={16} />
                创建卡片
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
