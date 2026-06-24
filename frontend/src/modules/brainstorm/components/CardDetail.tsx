import { useState } from 'react'
import {
  X,
  Edit3,
  Trash2,
  Check,
  RefreshCw,
  Image,
  Layers,
  Tag,
  ChevronRight,
} from 'lucide-react'
import type { BrainstormCard } from '../../../shared/types/brainstormCard'
import {
  CARD_TYPE_CONFIG,
  CARD_STATUS_CONFIG,
} from '../../../shared/types/brainstormCard'

interface CardDetailProps {
  card: BrainstormCard
  onClose: () => void
  onUpdate: (cardId: string, data: any) => Promise<void>
  onDelete: (cardId: string) => Promise<void>
  onConfirm: (cardId: string) => Promise<void>
  onSync: (cardId: string) => Promise<void>
  onGenerateImage?: () => void
  onSyncToCanvas?: () => void
}

export default function CardDetail({
  card,
  onClose,
  onUpdate,
  onDelete,
  onConfirm,
  onSync,
  onGenerateImage,
  onSyncToCanvas,
}: CardDetailProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(card.title)
  const [editContent, setEditContent] = useState(card.content)
  const [editNegativeContent, setEditNegativeContent] = useState(card.negative_content)
  const [editTags, setEditTags] = useState(card.tags.join(', '))
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const typeConfig = CARD_TYPE_CONFIG[card.type]
  const statusConfig = CARD_STATUS_CONFIG[card.status]

  const handleSave = async () => {
    setSaving(true)
    try {
      const tags = editTags
        .split(',')
        .map((t: string) => t.trim())
        .filter((t: string) => t)
      await onUpdate(card.id, {
        title: editTitle,
        content: editContent,
        negative_content: editNegativeContent,
        tags,
      })
      setIsEditing(false)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('确定要删除这张卡片吗？')) return
    setDeleting(true)
    try {
      await onDelete(card.id)
      onClose()
    } finally {
      setDeleting(false)
    }
  }

  const handleStatusAction = async () => {
    if (card.status === 'draft') {
      await onConfirm(card.id)
    } else if (card.status === 'confirmed') {
      await onSync(card.id)
    }
  }

  const nextStatusLabel =
    card.status === 'draft' ? '标记为已敲定' : card.status === 'confirmed' ? '标记为已同步' : '已同步'

  const canAdvanceStatus = card.status !== 'synced'

  return (
    <div className="flex flex-col h-full bg-card border-l border-border">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-muted transition-colors"
          >
            <X size={18} />
          </button>
          <span className="text-sm font-medium">卡片详情</span>
        </div>
        <div className="flex items-center gap-1">
          {!isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
              title="编辑"
            >
              <Edit3 size={16} />
            </button>
          )}
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="p-1.5 rounded-lg hover:bg-red-500/10 transition-colors text-muted-foreground hover:text-red-400 disabled:opacity-50"
            title="删除"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className={`p-3 rounded-xl ${typeConfig.bgColor} border ${typeConfig.borderColor}`}>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xl">{typeConfig.icon}</span>
            <span className={`text-sm font-medium ${typeConfig.color}`}>
              {typeConfig.label}卡
            </span>
            <span
              className={`ml-auto px-2 py-0.5 rounded-full text-xs font-medium ${statusConfig.bgColor} ${statusConfig.color}`}
            >
              {statusConfig.label}
            </span>
          </div>
          {isEditing ? (
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              placeholder="卡片标题"
            />
          ) : (
            <h3 className="text-base font-semibold">{card.title}</h3>
          )}
        </div>

        <div>
          <label className="text-sm font-medium mb-1.5 block flex items-center gap-1.5">
            <Layers size={14} className="text-muted-foreground" />
            内容描述
          </label>
          {isEditing ? (
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={6}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              placeholder="输入卡片内容..."
            />
          ) : (
            <div className="p-3 rounded-xl bg-background border border-border min-h-[100px]">
              <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                {card.content || <span className="text-muted-foreground/50 italic">暂无内容</span>}
              </p>
            </div>
          )}
        </div>

        <div>
          <label className="text-sm font-medium mb-1.5 block flex items-center gap-1.5">
            <RefreshCw size={14} className="text-muted-foreground" />
            负面描述
          </label>
          {isEditing ? (
            <textarea
              value={editNegativeContent}
              onChange={(e) => setEditNegativeContent(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              placeholder="输入负面描述..."
            />
          ) : card.negative_content ? (
            <div className="p-3 rounded-xl bg-red-500/5 border border-red-500/20 min-h-[60px]">
              <p className="text-sm text-red-400 whitespace-pre-wrap leading-relaxed">
                {card.negative_content}
              </p>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-background border border-border min-h-[60px]">
              <p className="text-sm text-muted-foreground/50 italic">暂无负面描述</p>
            </div>
          )}
        </div>

        <div>
          <label className="text-sm font-medium mb-1.5 block flex items-center gap-1.5">
            <Tag size={14} className="text-muted-foreground" />
            标签
          </label>
          {isEditing ? (
            <input
              type="text"
              value={editTags}
              onChange={(e) => setEditTags(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              placeholder="用逗号分隔多个标签"
            />
          ) : card.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {card.tags.map((tag: string, index: number) => (
                <span
                  key={index}
                  className="px-2 py-0.5 rounded-full text-xs bg-muted text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground/50 italic">暂无标签</p>
          )}
        </div>

        {card.image_url && (
          <div>
            <label className="text-sm font-medium mb-1.5 block flex items-center gap-1.5">
              <Image size={14} className="text-muted-foreground" />
              参考图片
            </label>
            <div className="rounded-xl overflow-hidden border border-border">
              <img
                src={card.image_url}
                alt={card.title}
                className="w-full h-auto"
              />
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-border">
          <div className="text-xs text-muted-foreground space-y-1">
            <div className="flex justify-between">
              <span>创建时间</span>
              <span>{new Date(card.created_at * 1000).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>更新时间</span>
              <span>{new Date(card.updated_at * 1000).toLocaleString()}</span>
            </div>
            {card.source_step_id > 0 && (
              <div className="flex justify-between">
                <span>来源步骤</span>
                <span>第 {card.source_step_id + 1} 步</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-border space-y-2">
        {isEditing ? (
          <div className="flex gap-2">
            <button
              onClick={() => {
                setIsEditing(false)
                setEditTitle(card.title)
                setEditContent(card.content)
                setEditNegativeContent(card.negative_content)
                setEditTags(card.tags.join(', '))
              }}
              className="flex-1 px-4 py-2 rounded-xl border border-border bg-background hover:bg-muted/50 transition-all text-sm font-medium"
            >
              取消
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !editTitle.trim()}
              className="flex-1 px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-sm font-medium flex items-center justify-center gap-1.5"
            >
              {saving ? (
                <RefreshCw size={14} className="animate-spin" />
              ) : (
                <Check size={14} />
              )}
              保存
            </button>
          </div>
        ) : (
          <>
            <div className="flex gap-2">
              <button
                onClick={onGenerateImage}
                className="flex-1 px-3 py-2 rounded-xl border border-border bg-background hover:bg-muted/50 transition-all text-sm font-medium flex items-center justify-center gap-1.5"
              >
                <Image size={14} />
                生成图片
              </button>
              <button
                onClick={onSyncToCanvas}
                className="flex-1 px-3 py-2 rounded-xl border border-border bg-background hover:bg-muted/50 transition-all text-sm font-medium flex items-center justify-center gap-1.5"
              >
                <Layers size={14} />
                同步到画布
              </button>
            </div>
            {canAdvanceStatus && (
              <button
                onClick={handleStatusAction}
                className="w-full px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 text-white hover:opacity-90 transition-all text-sm font-medium flex items-center justify-center gap-1.5"
              >
                <ChevronRight size={14} />
                {nextStatusLabel}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
