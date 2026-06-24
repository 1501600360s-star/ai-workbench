import { create } from 'zustand'
import type { ProviderInfo, ModelInfo } from '../types'
import {
  listProviders,
  getProviderConfig,
  saveProviderConfig,
  testProviderConnection,
  listProviderModels,
} from '../services/providerApi'

interface ProviderState {
  providers: ProviderInfo[]
  selectedProviderId: string | null
  currentConfig: Record<string, any>
  models: ModelInfo[]
  loading: boolean
  error: string | null
  testResult: { success: boolean; message: string } | null
  fetchProviders: () => Promise<void>
  selectProvider: (providerId: string) => Promise<void>
  fetchConfig: (providerId: string) => Promise<void>
  saveConfig: (providerId: string, config: Record<string, any>) => Promise<boolean>
  testConnection: (providerId: string, config: Record<string, any>) => Promise<void>
  fetchModels: (providerId: string) => Promise<void>
  setCurrentConfig: (config: Record<string, any>) => void
  clearTestResult: () => void
}

export const useProviderStore = create<ProviderState>((set, get) => ({
  providers: [],
  selectedProviderId: null,
  currentConfig: {},
  models: [],
  loading: false,
  error: null,
  testResult: null,

  fetchProviders: async () => {
    set({ loading: true, error: null })
    try {
      const providers = await listProviders()
      set({ providers, loading: false })
      if (providers.length > 0 && !get().selectedProviderId) {
        await get().selectProvider(providers[0].provider_id)
      }
    } catch (err: any) {
      set({ error: err.message || '获取提供商列表失败', loading: false })
    }
  },

  selectProvider: async (providerId: string) => {
    set({ selectedProviderId: providerId, testResult: null })
    await get().fetchConfig(providerId)
  },

  fetchConfig: async (providerId: string) => {
    set({ loading: true, error: null })
    try {
      const config = await getProviderConfig(providerId)
      const provider = get().providers.find((p) => p.provider_id === providerId)
      let mergedConfig = { ...config.config }
      if (provider?.config_schema?.groups) {
        provider.config_schema.groups.forEach((group: any) => {
          group.fields?.forEach((field: any) => {
            if (field.defaultValue !== undefined && mergedConfig[field.name] === undefined) {
              mergedConfig[field.name] = field.defaultValue
            }
          })
        })
      }
      set({ currentConfig: mergedConfig, loading: false })
    } catch (err: any) {
      set({ error: err.message || '获取配置失败', loading: false })
    }
  },

  saveConfig: async (providerId: string, config: Record<string, any>) => {
    set({ loading: true, error: null })
    try {
      await saveProviderConfig(providerId, config)
      set({ currentConfig: config, loading: false })
      return true
    } catch (err: any) {
      set({ error: err.message || '保存配置失败', loading: false })
      return false
    }
  },

  testConnection: async (providerId: string, config: Record<string, any>) => {
    set({ loading: true, testResult: null })
    try {
      const result = await testProviderConnection(providerId, config)
      set({ testResult: result, loading: false })
    } catch (err: any) {
      set({
        testResult: { success: false, message: err.message || '测试连接失败' },
        loading: false,
      })
    }
  },

  fetchModels: async (providerId: string) => {
    set({ loading: true, error: null })
    try {
      const models = await listProviderModels(providerId)
      set({ models, loading: false })
    } catch (err: any) {
      set({ error: err.message || '获取模型列表失败', loading: false })
    }
  },

  setCurrentConfig: (config: Record<string, any>) => {
    set({ currentConfig: config })
  },

  clearTestResult: () => {
    set({ testResult: null })
  },
}))
