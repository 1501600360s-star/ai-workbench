export interface PromptFolder {
  id: string
  name: string
  parent_id: string | null
  created_at: number
}

export interface PromptFolderCreate {
  name: string
  parent_id?: string | null
}

export interface PromptFolderUpdate {
  name?: string
  parent_id?: string | null
}

export interface PromptItem {
  id: string
  title: string
  category_id: string
  positive_prompt: string
  negative_prompt: string
  tags: string[]
  model_preset: Record<string, any>
  description: string
  image_url: string
  is_favorite: boolean
  usage_count: number
  created_at: number
  updated_at: number
}

export interface PromptItemCreate {
  title: string
  category_id: string
  positive_prompt: string
  negative_prompt?: string
  tags?: string[]
  model_preset?: Record<string, any>
  description?: string
  image_url?: string
  is_favorite?: boolean
}

export interface PromptItemUpdate {
  title?: string
  category_id?: string
  positive_prompt?: string
  negative_prompt?: string
  tags?: string[]
  model_preset?: Record<string, any>
  description?: string
  image_url?: string
  is_favorite?: boolean
}
