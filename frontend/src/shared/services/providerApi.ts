import api from './api'
import type {
  ProviderInfo,
  ProviderConfig,
  ModelInfo,
  TestConnectionResponse,
} from '../types'

export const listProviders = async (): Promise<ProviderInfo[]> => {
  const response = await api.get('/providers')
  return response.data
}

export const getProviderConfig = async (providerId: string): Promise<ProviderConfig> => {
  const response = await api.get(`/providers/${providerId}/config`)
  return response.data
}

export const saveProviderConfig = async (
  providerId: string,
  config: Record<string, any>,
): Promise<ProviderConfig> => {
  const response = await api.put(`/providers/${providerId}/config`, { config })
  return response.data
}

export const testProviderConnection = async (
  providerId: string,
  config: Record<string, any>,
): Promise<TestConnectionResponse> => {
  const response = await api.post(`/providers/${providerId}/test`, { config })
  return response.data
}

export const listProviderModels = async (providerId: string): Promise<ModelInfo[]> => {
  const response = await api.get(`/providers/${providerId}/models`)
  return response.data
}
