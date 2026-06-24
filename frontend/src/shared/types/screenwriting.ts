export interface WorkflowStep {
  id: number
  name: string
  description: string
  status: 'pending' | 'current' | 'completed'
  summary: string
  output: Record<string, any>
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: number
  step_id: number
}

export interface ScreenwritingState {
  current_step: number
  steps: WorkflowStep[]
  messages: ChatMessage[]
}

export interface ChatRequest {
  message: string
  step_id?: number
}

export interface StepUpdateRequest {
  status?: string
  summary?: string
  output?: Record<string, any>
}
