import { Plus, FileText, Sparkles, Wand2 } from 'lucide-react'
import type { BrainstormCard, CardType } from '../../../shared/types/brainstormCard'
import {
  CARD_TYPE_CONFIG,
  CARD_STATUS_CONFIG,
} from '../../../shared/types/brainstormCard'
import { useCardStore } from '../store/cardStore'

interface CardListPanelProps {
  cards: BrainstormCard[]
  loading: boolean
  onCardClick: (card: BrainstormCard) => void
  onCreateCard: () => void
  onGenerateWorkflow: () => void
}

const FILTER_TABS: { key: CardType | 'all'; label: string; icon: string }[] = [
  { key: 'all', label: '全部', icon: '📋' },
  { key: 'character', label: '角色', icon: '👤' },
  { key: 'scene', label: '场景', icon: '🏠' },
  { key: 'plot', label: '剧情', icon: '📜' },
  { key: 'prop', label: '道具', icon: '🎁' },
  { key: 'style', label: '风格', icon: '🎨' },
  { key: 'shot', label: '分镜', icon: '🎬' },
  { key: 'video-prompt', label: '视频提示词', icon: '📹' },
]

export default function CardListPanel({
  cards,
  loading,
  onCardClick,
  onCreateCard,
  onGenerateWorkflow,
}: CardListPanelProps) {
  const { filterType, setFilterType } = useCardStore()

  const filteredCards =
    filterType === 'all'
      ? cards
      : cards.filter((c) => c.type === filterType)

  return (
    <div className="flex flex-col h-full bg-card border-l border-border">
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-base flex items-center gap-2">
            <Sparkles size={18} className="text-orange-400" />
            创意卡片
            <span className="text-xs text-muted-foreground font-normal">
              ({cards.length} 张)
            </span>
          </h3>
        </div>
        <div className="flex gap-1 overflow-x-auto pb-1 -mx-1 px-1">
          {FILTER_TABS.map((tab) => {
            const isActive = filterType === tab.key
            return (
              <button
                key={tab.key}
                onClick={() => setFilterType(tab.key)}
                className={`
                  flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium
                  transition-all duration-200 flex items-center gap-1.5
                  ${isActive
                    ? 'bg-orange-500/20 text-orange-400'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }
                `}
              >
                <span>{tab.icon}</span>
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-500/20 to-red-500/20 flex items-center justify-center mb-3">
              <div className="w-5 h-5 border-2 border-orange-400 border-t-transparent rounded-full animate-spin" />
            </div>
            <p className="text-sm">加载中...</p>
          </div>
        ) : filteredCards.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-orange-500/10 to-red-500/10 flex items-center justify-center mb-4">
              <FileText size={28} className="text-orange-400/50" />
            </div>
            <h4 className="text-sm font-medium mb-1">暂无卡片</h4>
            <p className="text-xs max-w-[200px]">
              点击下方按钮创建你的第一张创意卡片
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {filteredCards.map((card) => {
              const typeConfig = CARD_TYPE_CONFIG[card.type]
              const statusConfig = CARD_STATUS_CONFIG[card.status]
              return (
                <div
                  key={card.id}
                  onClick={() => onCardClick(card)}
                  className={`
                    group p-3 rounded-xl border cursor-pointer
                    transition-all duration-200 ease-out
                    hover:scale-[1.02] hover:shadow-lg hover:shadow-black/10
                    ${typeConfig.borderColor} ${typeConfig.bgColor}
                    hover:border-opacity-50
                  `}
                >
                  {card.image_url && (
                    <div className="rounded-lg overflow-hidden mb-2 aspect-video bg-muted">
                      <img
                        src={card.image_url}
                        alt={card.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-base">{typeConfig.icon}</span>
                    <span className={`text-xs font-medium ${typeConfig.color}`}>
                      {typeConfig.label}
                    </span>
                    <span
                      className={`
                        ml-auto px-2 py-0.5 rounded-full text-xs font-medium
                        ${statusConfig.bgColor} ${statusConfig.color}
                      `}
                    >
                      {statusConfig.label}
                    </span>
                  </div>

                  <h4 className="text-sm font-semibold mb-1.5 line-clamp-1">
                    {card.title}
                  </h4>

                  <p className="text-xs text-muted-foreground line-clamp-2 mb-2 leading-relaxed">
                    {card.content || <span className="italic">暂无内容</span>}
                  </p>

                  {card.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {card.tags.slice(0, 3).map((tag: string, index: number) => (
                        <span
                          key={index}
                          className="px-1.5 py-0.5 rounded text-[10px] bg-muted/80 text-muted-foreground"
                        >
                          #{tag}
                        </span>
                      ))}
                      {card.tags.length > 3 && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-muted/80 text-muted-foreground">
                          +{card.tags.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="p-3 border-t border-border space-y-2">
        <button
          onClick={onGenerateWorkflow}
          disabled={cards.length === 0}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 text-white
            hover:opacity-90 transition-all duration-200 flex items-center justify-center gap-2
            text-sm font-medium shadow-lg shadow-violet-500/20 hover:shadow-violet-500/30
            disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
        >
          <Wand2 size={16} />
          生成画布工作流
        </button>
        <button
          onClick={onCreateCard}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 text-white
            hover:opacity-90 transition-all duration-200 flex items-center justify-center gap-2
            text-sm font-medium shadow-lg shadow-orange-500/20 hover:shadow-orange-500/30"
        >
          <Plus size={16} />
          新建卡片
        </button>
      </div>
    </div>
  )
}
