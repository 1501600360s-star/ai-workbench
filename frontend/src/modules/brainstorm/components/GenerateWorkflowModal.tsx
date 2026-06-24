import { useState } from 'react'
import { X, Wand2, FileText, Image, Workflow, Check, Loader2 } from 'lucide-react'
import type { GenerateWorkflowMode } from '../../../shared/services/canvasApi'
import type { BrainstormCard } from '../../../shared/types/brainstormCard'

interface GenerateWorkflowModalProps {
  isOpen: boolean
  onClose: () => void
  onGenerate: (mode: GenerateWorkflowMode, cardIds: string[]) => Promise<void>
  cards: BrainstormCard[]
  isGenerating: boolean
}

type CardSelectionMode = 'all' | 'confirmed' | 'custom'

const MODE_OPTIONS: {
  key: GenerateWorkflowMode
  label: string
  description: string
  icon: typeof FileText
}[] = [
  {
    key: 'text-only',
    label: '仅文本节点',
    description: '所有卡片转换为文本节点',
    icon: FileText,
  },
  {
    key: 'text-and-image',
    label: '文本 + 图片节点',
    description: '角色/场景/风格转图片节点，其他转文本',
    icon: Image,
  },
  {
    key: 'full',
    label: '完整工作流',
    description: '包含节点和自动连线（推荐）',
    icon: Workflow,
  },
]

export default function GenerateWorkflowModal({
  isOpen,
  onClose,
  onGenerate,
  cards,
  isGenerating,
}: GenerateWorkflowModalProps) {
  const [mode, setMode] = useState<GenerateWorkflowMode>('full')
  const [selectionMode, setSelectionMode] = useState<CardSelectionMode>('all')
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([])

  if (!isOpen) return null

  const confirmedCards = cards.filter((c) => c.status === 'confirmed')
  const allCardIds = cards.map((c) => c.id)

  const getTargetCardIds = () => {
    if (selectionMode === 'all') return allCardIds
    if (selectionMode === 'confirmed') return confirmedCards.map((c) => c.id)
    return selectedCardIds
  }

  const targetCount = getTargetCardIds().length

  const handleGenerate = async () => {
    const cardIds = getTargetCardIds()
    await onGenerate(mode, cardIds)
  }

  const toggleCardSelection = (cardId: string) => {
    setSelectedCardIds((prev) =>
      prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId]
    )
  }

  const selectAllCustom = () => {
    setSelectedCardIds(allCardIds)
  }

  const deselectAllCustom = () => {
    setSelectedCardIds([])
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-lg shadow-2xl shadow-black/30 overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
              <Wand2 size={20} className="text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">生成画布工作流</h3>
              <p className="text-xs text-muted-foreground">将创意卡片自动转换为画布节点</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isGenerating}
            className="p-2 rounded-lg hover:bg-muted/50 transition-colors text-muted-foreground hover:text-foreground disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[70vh] overflow-y-auto">
          <div>
            <label className="text-sm font-medium mb-3 block">生成模式</label>
            <div className="space-y-2">
              {MODE_OPTIONS.map((option) => {
                const Icon = option.icon
                const isActive = mode === option.key
                return (
                  <button
                    key={option.key}
                    onClick={() => setMode(option.key)}
                    disabled={isGenerating}
                    className={`
                      w-full p-3 rounded-xl border text-left transition-all duration-200
                      flex items-start gap-3
                      ${isActive
                        ? 'border-violet-500/50 bg-violet-500/10 shadow-lg shadow-violet-500/10'
                        : 'border-border hover:border-muted-foreground/30 hover:bg-muted/30'
                      }
                      disabled:opacity-50 disabled:cursor-not-allowed
                    `}
                  >
                    <div
                      className={`
                        w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0
                        ${isActive
                          ? 'bg-violet-500/20 text-violet-400'
                          : 'bg-muted text-muted-foreground'
                        }
                      `}
                    >
                      <Icon size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{option.label}</span>
                        {isActive && (
                          <Check size={14} className="text-violet-400 flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {option.description}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-3 block">卡片选择</label>
            <div className="flex gap-2 mb-3">
              {(['all', 'confirmed', 'custom'] as CardSelectionMode[]).map((opt) => (
                <button
                  key={opt}
                  onClick={() => setSelectionMode(opt)}
                  disabled={isGenerating}
                  className={`
                    flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-all
                    ${selectionMode === opt
                      ? 'bg-violet-500/20 text-violet-400 border border-violet-500/30'
                      : 'bg-muted/50 text-muted-foreground border border-transparent hover:bg-muted'
                    }
                    disabled:opacity-50 disabled:cursor-not-allowed
                  `}
                >
                  {opt === 'all' && `全部 (${cards.length})`}
                  {opt === 'confirmed' && `已敲定 (${confirmedCards.length})`}
                  {opt === 'custom' && '自定义'}
                </button>
              ))}
            </div>

            {selectionMode === 'custom' && (
              <div className="border border-border rounded-xl overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 bg-muted/30 border-b border-border">
                  <span className="text-xs text-muted-foreground">
                    已选 {selectedCardIds.length} / {cards.length}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={selectAllCustom}
                      disabled={isGenerating}
                      className="text-xs text-violet-400 hover:text-violet-300 transition-colors disabled:opacity-50"
                    >
                      全选
                    </button>
                    <button
                      onClick={deselectAllCustom}
                      disabled={isGenerating}
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
                    >
                      清空
                    </button>
                  </div>
                </div>
                <div className="max-h-40 overflow-y-auto p-2 space-y-1">
                  {cards.length === 0 ? (
                    <div className="text-center py-6 text-muted-foreground text-sm">
                      暂无卡片
                    </div>
                  ) : (
                    cards.map((card) => {
                      const isSelected = selectedCardIds.includes(card.id)
                      return (
                        <button
                          key={card.id}
                          onClick={() => toggleCardSelection(card.id)}
                          disabled={isGenerating}
                          className={`
                            w-full p-2 rounded-lg text-left flex items-center gap-2 transition-all
                            ${isSelected
                              ? 'bg-violet-500/10 border border-violet-500/30'
                              : 'hover:bg-muted/50 border border-transparent'
                            }
                            disabled:opacity-50 disabled:cursor-not-allowed
                          `}
                        >
                          <div
                            className={`
                              w-4 h-4 rounded border flex items-center justify-center flex-shrink-0
                              ${isSelected
                                ? 'bg-violet-500 border-violet-500'
                                : 'border-muted-foreground/40'
                              }
                            `}
                          >
                            {isSelected && <Check size={10} className="text-white" />}
                          </div>
                          <span className="text-sm truncate flex-1">{card.title}</span>
                          <span className="text-xs text-muted-foreground flex-shrink-0">
                            {card.type}
                          </span>
                        </button>
                      )
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="p-3 rounded-xl bg-muted/30 border border-border">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">将生成节点数</span>
              <span className="font-semibold text-violet-400">{targetCount} 个</span>
            </div>
            {mode === 'full' && targetCount > 1 && (
              <div className="flex items-center justify-between text-sm mt-2">
                <span className="text-muted-foreground">自动连线数</span>
                <span className="font-semibold text-violet-400">{targetCount - 1} 条</span>
              </div>
            )}
          </div>
        </div>

        <div className="p-5 border-t border-border flex gap-3">
          <button
            onClick={onClose}
            disabled={isGenerating}
            className="flex-1 py-2.5 rounded-xl border border-border bg-background
              hover:bg-muted/50 transition-all font-medium text-sm
              disabled:opacity-50 disabled:cursor-not-allowed"
          >
            取消
          </button>
          <button
            onClick={handleGenerate}
            disabled={isGenerating || targetCount === 0}
            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600
              text-white font-medium text-sm
              hover:opacity-90 transition-all
              disabled:opacity-50 disabled:cursor-not-allowed
              flex items-center justify-center gap-2
              shadow-lg shadow-violet-500/20 hover:shadow-violet-500/30"
          >
            {isGenerating ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                生成中...
              </>
            ) : (
              <>
                <Wand2 size={16} />
                生成工作流
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
