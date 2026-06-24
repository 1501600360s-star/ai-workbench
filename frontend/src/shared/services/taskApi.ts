import api from './api'

export interface ImageGenerationParams {
  provider_id: string
  model?: string
  prompt: string
  negative_prompt?: string
  width?: number
  height?: number
  steps?: number
  cfg_scale?: number
  sampler?: string
  seed?: number
  n?: number
  quality?: string
  style?: string
}

export interface VideoGenerationParams {
  provider_id: string
  model?: string
  prompt: string
  negative_prompt?: string
  duration?: number
  fps?: number
  width?: number
  height?: number
  seed?: number
  reference_image_url?: string
  reference_image2_url?: string
  motion_scale?: number
}

export interface TaskSubmitResponse {
  task_id: string
  status: string
}

export interface TaskStatusResponse {
  task_id: string
  status: 'pending' | 'running' | 'success' | 'failed'
  progress: number
  message: string
  result: {
    images?: string[]
    videos?: string[]
    provider_result?: any
  }
  error: string
  created_at: number
  started_at: number
  completed_at: number
}

export const submitImageTask = async (
  params: ImageGenerationParams
): Promise<TaskSubmitResponse> => {
  const response = await api.post('/tasks/image', params)
  return response.data
}

export const submitVideoTask = async (
  params: VideoGenerationParams
): Promise<TaskSubmitResponse> => {
  const response = await api.post('/tasks/video', params)
  return response.data
}

export const getTaskStatus = async (
  taskId: string
): Promise<TaskStatusResponse> => {
  const response = await api.get(`/tasks/${taskId}`)
  return response.data
}

export const pollTaskStatus = async (
  taskId: string,
  onProgress: (status: TaskStatusResponse) => void,
  interval: number = 2000,
  timeout: number = 300000
): Promise<TaskStatusResponse> => {
  const startTime = Date.now()

  return new Promise((resolve, reject) => {
    const checkStatus = async () => {
      try {
        const status = await getTaskStatus(taskId)
        onProgress(status)

        if (status.status === 'success') {
          resolve(status)
          return
        }

        if (status.status === 'failed') {
          reject(new Error(status.error || '任务失败'))
          return
        }

        if (Date.now() - startTime > timeout) {
          reject(new Error('任务超时'))
          return
        }

        setTimeout(checkStatus, interval)
      } catch (error) {
        reject(error)
      }
    }

    checkStatus()
  })
}
