import { useEffect, useState } from 'react'
import { Settings, Check, X, Loader2, RefreshCw, Database, Zap } from 'lucide-react'
import { useProviderStore } from '../shared/store/providerStore'
import DynamicForm from '../shared/components/DynamicForm'
import type { FormSchema } from '../shared/components/DynamicForm'

export default function SettingsPage() {
  const {
    providers,
    selectedProviderId,
    currentConfig,
    loading,
    testResult,
    models,
    fetchProviders,
    selectProvider,
    saveConfig,
    testConnection,
    fetchModels,
    setCurrentConfig,
    clearTestResult,
  } = useProviderStore()

  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)

  useEffect(() => {
    fetchProviders()
  }, [fetchProviders])

  const selectedProvider = providers.find((p) => p.provider_id === selectedProviderId)

  const handleConfigChange = (values: Record<string, any>) => {
    setCurrentConfig(values)
    clearTestResult()
    setSaveSuccess(false)
  }

  const handleSave = async () => {
    if (!selectedProviderId) return
    setSaving(true)
    setSaveSuccess(false)
    try {
      const success = await saveConfig(selectedProviderId, currentConfig)
      if (success) {
        setSaveSuccess(true)
        setTimeout(() => setSaveSuccess(false), 3000)
      }
    } finally {
      setSaving(false)
    }
  }

  const handleTest = async () => {
    if (!selectedProviderId) return
    setTesting(true)
    try {
      await testConnection(selectedProviderId, currentConfig)
    } finally {
      setTesting(false)
    }
  }

  const handleFetchModels = async () => {
    if (!selectedProviderId) return
    await fetchModels(selectedProviderId)
  }

  const configSchema: FormSchema = selectedProvider?.config_schema?.groups || []

  return (
    <div className="flex h-full bg-background">
      <div className="w-64 border-r border-border bg-muted/30 flex flex-col">
        <div className="p-4 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Settings size={20} />
            提供商管理
          </h2>
          <p className="text-xs text-muted-foreground mt-1">配置 AI 平台接入</p>
        </div>
        <div className="flex-1 overflow-auto p-2">
          {providers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              暂无可用提供商
            </div>
          ) : (
            <div className="space-y-1">
              {providers.map((provider) => (
                <button
                  key={provider.provider_id}
                  onClick={() => selectProvider(provider.provider_id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg transition-all ${
                    selectedProviderId === provider.provider_id
                      ? 'bg-primary/10 text-primary border border-primary/20'
                      : 'hover:bg-muted text-foreground border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {provider.icon && (
                      <span className="text-lg">{provider.icon}</span>
                    )}
                    <div className="font-medium text-sm">{provider.provider_name}</div>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5 line-clamp-1 ml-8">
                    {provider.description}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        {selectedProvider ? (
          <>
            <div className="px-6 py-4 border-b border-border">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {selectedProvider.icon && (
                    <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center text-2xl">
                      {selectedProvider.icon}
                    </div>
                  )}
                  <div>
                    <h2 className="text-xl font-semibold text-foreground">
                      {selectedProvider.provider_name}
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      {selectedProvider.description}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-6">
              <div className="max-w-2xl">
                <DynamicForm
                  schema={configSchema}
                  values={currentConfig}
                  onChange={handleConfigChange}
                />

                <div className="mt-6">
                  <button
                    onClick={handleFetchModels}
                    disabled={loading}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-muted text-foreground rounded-lg hover:bg-muted/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Database size={16} />
                    获取模型列表
                  </button>
                  {models.length > 0 && (
                    <div className="mt-3 p-3 bg-muted/50 rounded-lg border border-border">
                      <div className="text-xs font-medium text-muted-foreground mb-2">
                        可用模型（{models.length} 个）
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {models.slice(0, 20).map((model) => (
                          <span
                            key={model.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-background border border-border rounded-md"
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                model.type === 'chat'
                                  ? 'bg-blue-500'
                                  : model.type === 'image'
                                  ? 'bg-purple-500'
                                  : model.type === 'video'
                                  ? 'bg-pink-500'
                                  : 'bg-green-500'
                              }`}
                            />
                            {model.name}
                          </span>
                        ))}
                        {models.length > 20 && (
                          <span className="inline-flex items-center px-2 py-0.5 text-xs text-muted-foreground">
                            +{models.length - 20} 更多
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-border bg-muted/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {testResult && (
                    <div
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm ${
                        testResult.success
                          ? 'bg-green-500/10 text-green-400'
                          : 'bg-red-500/10 text-red-400'
                      }`}
                    >
                      {testResult.success ? (
                        <Check size={16} />
                      ) : (
                        <X size={16} />
                      )}
                      {testResult.message}
                    </div>
                  )}
                  {saveSuccess && (
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm bg-green-500/10 text-green-400">
                      <Check size={16} />
                      配置已保存
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleTest}
                    disabled={testing || loading}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-muted text-foreground rounded-lg hover:bg-muted/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {testing ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Zap size={16} />
                    )}
                    测试连接
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving || loading}
                    className="flex items-center gap-2 px-5 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {saving ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <RefreshCw size={16} />
                    )}
                    保存配置
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-muted flex items-center justify-center">
                <Settings size={32} className="text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium text-foreground mb-1">选择提供商</h3>
              <p className="text-sm text-muted-foreground">从左侧选择一个 AI 平台提供商进行配置</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
