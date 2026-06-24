export interface Project {
  id: string
  name: string
  description: string
  created_at: number
  updated_at: number
  data: Record<string, any>
}

export interface ProjectCreate {
  name: string
  description?: string
}

export interface ProjectUpdate {
  name?: string
  description?: string
  data?: Record<string, any>
}
