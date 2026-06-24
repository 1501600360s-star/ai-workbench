export type CardType =
  | 'character'
  | 'scene'
  | 'plot'
  | 'prop'
  | 'style'
  | 'shot'
  | 'video-prompt'

export type CardStatus = 'draft' | 'confirmed' | 'synced'

export interface BrainstormCard {
  id: string
  type: CardType
  title: string
  content: string
  negative_content: string
  tags: string[]
  status: CardStatus
  image_url: string
  linked_canvas_node_id: string
  linked_canvas_id: string
  metadata: Record<string, any>
  created_at: number
  updated_at: number
  source_step_id: number
  source_message_id: string
}

export interface CardCreateRequest {
  type: CardType
  title: string
  content: string
  negative_content?: string
  tags?: string[]
  source_step_id?: number
  source_message_id?: string
}

export interface CardUpdateRequest {
  title?: string
  content?: string
  negative_content?: string
  tags?: string[]
  image_url?: string
  metadata?: Record<string, any>
}

export const CARD_TYPE_CONFIG: Record<
  CardType,
  { label: string; icon: string; color: string; borderColor: string; bgColor: string }
> = {
  character: {
    label: '角色',
    icon: '👤',
    color: 'text-purple-400',
    borderColor: 'border-purple-500/30',
    bgColor: 'bg-purple-500/10',
  },
  scene: {
    label: '场景',
    icon: '🏠',
    color: 'text-blue-400',
    borderColor: 'border-blue-500/30',
    bgColor: 'bg-blue-500/10',
  },
  plot: {
    label: '剧情',
    icon: '📜',
    color: 'text-amber-400',
    borderColor: 'border-amber-500/30',
    bgColor: 'bg-amber-500/10',
  },
  prop: {
    label: '道具',
    icon: '🎁',
    color: 'text-pink-400',
    borderColor: 'border-pink-500/30',
    bgColor: 'bg-pink-500/10',
  },
  style: {
    label: '风格',
    icon: '🎨',
    color: 'text-emerald-400',
    borderColor: 'border-emerald-500/30',
    bgColor: 'bg-emerald-500/10',
  },
  shot: {
    label: '分镜',
    icon: '🎬',
    color: 'text-orange-400',
    borderColor: 'border-orange-500/30',
    bgColor: 'bg-orange-500/10',
  },
  'video-prompt': {
    label: '视频提示词',
    icon: '📹',
    color: 'text-cyan-400',
    borderColor: 'border-cyan-500/30',
    bgColor: 'bg-cyan-500/10',
  },
}

export const CARD_STATUS_CONFIG: Record<
  CardStatus,
  { label: string; color: string; bgColor: string }
> = {
  draft: {
    label: '草稿',
    color: 'text-muted-foreground',
    bgColor: 'bg-muted',
  },
  confirmed: {
    label: '已敲定',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/20',
  },
  synced: {
    label: '已同步',
    color: 'text-green-400',
    bgColor: 'bg-green-500/20',
  },
}
