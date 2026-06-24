export type ModelType = 'chat' | 'image' | 'video' | 'embedding'

export type TaskStatusEnum = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'

export interface ModelInfo {
  id: string
  name: string
  type: ModelType
  description: string
  context_window: number
  max_output_tokens: number
}

export interface TaskResult {
  task_id: string
  status: TaskStatusEnum
  message: string
  result_url: string
  created_at: number
}

export interface TaskStatus {
  task_id: string
  status: TaskStatusEnum
  progress: number
  message: string
  result_url: string
  error: string
}

export interface ChatMessage {
  role: string
  content: string
}

export interface ChatResult {
  content: string
  model: string
  usage: Record<string, any>
  finish_reason: string
}

export interface ProviderConfig {
  provider_id: string
  config: Record<string, any>
  updated_at: number
}

export interface ProviderInfo {
  provider_id: string
  provider_name: string
  description: string
  icon: string
  config_schema: Record<string, any>
}

export interface TestConnectionResponse {
  success: boolean
  message: string
}
