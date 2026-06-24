import axios from 'axios'
import type { HealthCheckResponse } from '../types'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error)
    return Promise.reject(error)
  },
)

export const healthCheck = async (): Promise<HealthCheckResponse> => {
  const response = await api.get('/health')
  return response.data
}

export default api
