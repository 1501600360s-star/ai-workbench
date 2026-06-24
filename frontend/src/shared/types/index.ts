export interface HealthCheckResponse {
  status: string
  timestamp: string
}

export type ModuleType = 'brainstorm' | 'canvas' | 'timeline' | 'image-gen'

export * from './canvas-node'
export * from './provider'
