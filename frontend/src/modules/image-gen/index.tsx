import { useEffect, useState, useMemo } from 'react'
import { Zap, Image as ImageIcon, Loader2, Download, Sparkles, Cloud, HardDrive, AlertCircle, BookOpen, Search, X } from 'lucide-react'
import { useProjectStore } from '../../shared/store/projectStore'
import { useAppStore } from '../../shared/store/useAppStore'
import { useImageGenStore } from './store/imageGenStore'
import { usePromptStore } from '../../shared/store/promptStore'
import imageGenApi, { type ImageGenItem } from './services/imageGenApi'
import Lightbox from './components/Lightbox'
import type { PromptItem } from '../../shared/types/prompt'

// 引擎选项配置
const ENGINE_OPTIONS = [
  { key: 'local' as const, label: '本地', icon: <HardDrive size={14} /> },
  { key: 'cloud' as const, label: '云端', icon: <Cloud size={14} /> },
]

// 预设尺寸快捷选项
const SIZE_PRESETS = [
  { label: '1:1', width: 1024, height: 1024 },
  { label: '3:4', width: 768, height: 1024 },
  { label: '4:3', width: 1024, height: 768 },
  { label: '9:16', width: 720, height: 1280 },
  { label: '16:9', width: 1280, height: 720 },
]

export default function ImageGen() {
  const { currentProjectId } = useProjectStore()
  const { setActiveModule, setPendingCanvasImage } = useAppStore()
  const {
    history,
    isGenerating,
    currentPrompt,
    currentWidth,
    currentHeight,
    engine,
    setCurrentPrompt,
    setDimensions,
    setEngine,
    addToHistory,
    setIsGenerating,
    fetchHistory,
    saveHistory,
  } = useImageGenStore()
  const { prompts, fetchPrompts } = usePromptStore()

  const [hasLoaded, setHasLoaded] = useState(false)
  // Lightbox 当前预览的图片项
  const [lightboxItem, setLightboxItem] = useState<ImageGenItem | null>(null)
  // 错误提示信息
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  // 提示词选择器是否打开
  const [promptPickerOpen, setPromptPickerOpen] = useState(false)
  // 提示词选择器搜索关键字
  const [promptSearch, setPromptSearch] = useState('')

  // 项目切换时加载历史
  useEffect(() => {
    if (currentProjectId && !hasLoaded) {
      fetchHistory(currentProjectId)
      setHasLoaded(true)
    }
    if (!currentProjectId) {
      setHasLoaded(false)
    }
  }, [currentProjectId, hasLoaded, fetchHistory])

  // 错误信息自动消失
  useEffect(() => {
    if (!errorMessage) return
    const timer = setTimeout(() => setErrorMessage(null), 5000)
    return () => clearTimeout(timer)
  }, [errorMessage])

  // 打开提示词选择器时拉取提示词列表
  useEffect(() => {
    if (promptPickerOpen) {
      fetchPrompts()
    }
  }, [promptPickerOpen, fetchPrompts])

  // 提示词选择器的过滤结果
  const filteredPrompts = useMemo(() => {
    if (!promptSearch.trim()) return prompts
    const keyword = promptSearch.trim().toLowerCase()
    return prompts.filter(
      (p) =>
        p.title.toLowerCase().includes(keyword) ||
        p.positive_prompt.toLowerCase().includes(keyword) ||
        p.tags.some((tag) => tag.toLowerCase().includes(keyword))
    )
  }, [prompts, promptSearch])

  // 处理渲染按钮点击
  const handleGenerate = async () => {
    if (!currentProjectId || !currentPrompt.trim() || isGenerating) return

    setIsGenerating(true)
    setErrorMessage(null)
    try {
      const result = await imageGenApi.generateImage(currentProjectId, {
        prompt: currentPrompt,
        negative_prompt: '',
        width: currentWidth,
        height: currentHeight,
        engine,
      })

      const newItem: ImageGenItem = {
        id: result.id,
        url: result.url,
        prompt: result.prompt,
        negative_prompt: result.negative_prompt,
        width: result.width,
        height: result.height,
        model: result.model,
        created_at: result.created_at,
      }
      addToHistory(newItem)
      await saveHistory(currentProjectId)
    } catch (error: any) {
      // 提取后端返回的错误信息
      const detail = error?.response?.data?.detail || error?.message || '未知错误'
      setErrorMessage(`生成失败：${detail}`)
    } finally {
      setIsGenerating(false)
    }
  }

  // 处理尺寸预设点击
  const handlePresetClick = (w: number, h: number) => {
    setDimensions(w, h)
  }

  // 复刻：将提示词填入输入框
  const handleReplicate = (item: ImageGenItem) => {
    setCurrentPrompt(item.prompt)
  }

  // 推送到画布：设置待处理图片信息并切换到画布模块，画布 mount 后会自动创建图片节点
  const handlePushToCanvas = (item: ImageGenItem) => {
    setPendingCanvasImage({
      url: item.url,
      prompt: item.prompt,
      negativePrompt: item.negative_prompt,
      width: item.width,
      height: item.height,
      model: item.model,
    })
    setActiveModule('canvas')
  }

  // 从提示词库选择提示词：将正向提示词填入输入框，并根据 model_preset 设置宽高
  const handleSelectPrompt = (prompt: PromptItem) => {
    setCurrentPrompt(prompt.positive_prompt)
    const preset = prompt.model_preset || {}
    if (typeof preset.width === 'number' && typeof preset.height === 'number') {
      setDimensions(preset.width, preset.height)
    }
    setPromptPickerOpen(false)
    setPromptSearch('')
  }

  return (
    <div className="h-full flex flex-col bg-background overflow-hidden">
      {/* 顶部控制台卡片区域 */}
      <div className="shrink-0 px-6 pt-6 pb-4">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
          {/* 标题行 */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center">
                <ImageIcon className="text-white" size={16} />
              </div>
              <div>
                <h1 className="font-semibold text-sm">生图工作台</h1>
                <p className="text-xs text-muted-foreground">AI 图像生成</p>
              </div>
            </div>

            {/* 引擎源切换器 */}
            <div className="relative flex bg-muted rounded-full p-1">
              {/* 滑块背景 */}
              <div
                className="absolute top-1 bottom-1 rounded-full bg-background shadow-sm transition-all duration-300 ease-out"
                style={{
                  left: engine === 'local' ? '4px' : '50%',
                  right: engine === 'local' ? '50%' : '4px',
                }}
              />
              {ENGINE_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => setEngine(opt.key)}
                  className={`relative z-10 flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-full transition-colors ${
                    engine === opt.key
                      ? 'text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {opt.icon}
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 大号提示词输入框 + 从提示词库选择按钮 */}
          <div className="relative">
            <textarea
              value={currentPrompt}
              onChange={(e) => setCurrentPrompt(e.target.value)}
              placeholder="描述你的创意..."
              rows={3}
              className="w-full bg-transparent border-0 resize-none focus:outline-none text-base placeholder:text-muted-foreground/60 leading-relaxed pr-32"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  handleGenerate()
                }
              }}
            />
            {/* 从提示词库选择按钮 */}
            <button
              onClick={() => setPromptPickerOpen(true)}
              className="absolute top-0 right-0 flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-md bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              title="从提示词库选择"
            >
              <BookOpen size={14} />
              提示词库
            </button>
          </div>

          {/* 底部控制行：尺寸 + 渲染按钮 */}
          <div className="flex items-end justify-between gap-4 mt-4 pt-4 border-t border-border">
            <div className="flex flex-col gap-2">
              {/* 尺寸预设 */}
              <div className="flex items-center gap-1.5">
                {SIZE_PRESETS.map((preset) => {
                  const isActive =
                    currentWidth === preset.width && currentHeight === preset.height
                  return (
                    <button
                      key={preset.label}
                      onClick={() => handlePresetClick(preset.width, preset.height)}
                      className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors ${
                        isActive
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      {preset.label}
                    </button>
                  )
                })}
              </div>

              {/* 宽高数字输入 */}
              <div className="flex items-center gap-2 text-sm">
                <div className="flex items-center gap-1.5">
                  <span className="text-muted-foreground text-xs">宽</span>
                  <input
                    type="number"
                    value={currentWidth}
                    onChange={(e) =>
                      setDimensions(Number(e.target.value) || 0, currentHeight)
                    }
                    min={64}
                    step={64}
                    className="w-20 px-2 py-1 bg-muted/40 rounded-md border-0 focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm"
                  />
                </div>
                <span className="text-muted-foreground">×</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-muted-foreground text-xs">高</span>
                  <input
                    type="number"
                    value={currentHeight}
                    onChange={(e) =>
                      setDimensions(currentWidth, Number(e.target.value) || 0)
                    }
                    min={64}
                    step={64}
                    className="w-20 px-2 py-1 bg-muted/40 rounded-md border-0 focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* 渲染按钮 */}
            <button
              onClick={handleGenerate}
              disabled={!currentPrompt.trim() || isGenerating}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-foreground text-background font-medium text-sm hover:opacity-90 hover:-translate-y-0.5 transition-all disabled:opacity-40 disabled:hover:translate-y-0 disabled:cursor-not-allowed"
            >
              {isGenerating ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Zap size={16} />
              )}
              {isGenerating ? '生成中...' : '渲染'}
            </button>
          </div>
        </div>
      </div>

      {/* 瀑布流画廊区域 */}
      <div className="flex-1 overflow-y-auto px-6 pb-6">
        {errorMessage && (
          // 错误提示条
          <div className="mb-4 flex items-center gap-2 px-4 py-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
            <AlertCircle size={16} className="shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
        {history.length === 0 ? (
          // 空状态
          <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
            <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
              <Sparkles size={28} className="opacity-50" />
            </div>
            <p className="text-sm font-medium">还没有生成作品</p>
            <p className="text-xs mt-1 opacity-70">输入提示词，开始你的创作</p>
          </div>
        ) : (
          // masonry grid（使用 CSS columns 实现瀑布流）
          <div className="columns-2 md:columns-3 xl:columns-4 gap-4 [column-fill:_balance]">
            {history.map((item) => (
              <div
                key={item.id}
                onClick={() => setLightboxItem(item)}
                className="mb-4 break-inside-avoid group relative rounded-2xl overflow-hidden border border-border bg-card cursor-pointer transition-all hover:-translate-y-1 hover:shadow-lg"
              >
                {/* 图片 */}
                <div className="aspect-square w-full bg-muted overflow-hidden">
                  <img
                    src={item.url}
                    alt={item.prompt}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>

                {/* 悬浮信息层 */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-3">
                  <p className="text-white text-xs line-clamp-2 leading-relaxed">
                    {item.prompt}
                  </p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-white/70 text-[10px]">
                      {item.width} × {item.height}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        window.open(item.url, '_blank')
                      }}
                      className="flex items-center gap-1 text-white/80 hover:text-white text-[10px] transition-colors"
                    >
                      <Download size={12} />
                      下载
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox 预览 */}
      {lightboxItem && (
        <Lightbox
          item={lightboxItem}
          onClose={() => setLightboxItem(null)}
          onReplicate={handleReplicate}
          onPushToCanvas={handlePushToCanvas}
        />
      )}

      {/* 提示词库选择器弹窗 */}
      {promptPickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => setPromptPickerOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[80vh] mx-4 bg-card border border-border rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 弹窗头部：标题 + 搜索框 + 关闭按钮 */}
            <div className="shrink-0 p-4 border-b border-border">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-sm flex items-center gap-2">
                  <BookOpen size={16} />
                  从提示词库选择
                </h2>
                <button
                  onClick={() => setPromptPickerOpen(false)}
                  className="w-7 h-7 rounded-md hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="关闭"
                >
                  <X size={16} />
                </button>
              </div>
              {/* 搜索框 */}
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={promptSearch}
                  onChange={(e) => setPromptSearch(e.target.value)}
                  placeholder="搜索标题、提示词或标签..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-muted/40 rounded-lg border-0 focus:outline-none focus:ring-2 focus:ring-primary/30"
                  autoFocus
                />
              </div>
            </div>

            {/* 提示词列表 */}
            <div className="flex-1 overflow-y-auto p-2">
              {filteredPrompts.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground py-12">
                  <BookOpen size={28} className="opacity-40 mb-2" />
                  <p className="text-sm">
                    {prompts.length === 0 ? '提示词库为空' : '没有匹配的提示词'}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-1">
                  {filteredPrompts.map((prompt) => (
                    <button
                      key={prompt.id}
                      onClick={() => handleSelectPrompt(prompt)}
                      className="text-left p-3 rounded-lg hover:bg-muted/60 transition-colors group"
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="font-medium text-sm text-foreground line-clamp-1">
                          {prompt.title}
                        </h3>
                        {prompt.model_preset &&
                          typeof prompt.model_preset.width === 'number' &&
                          typeof prompt.model_preset.height === 'number' && (
                            <span className="shrink-0 text-[10px] text-muted-foreground bg-muted/60 px-1.5 py-0.5 rounded">
                              {prompt.model_preset.width}×{prompt.model_preset.height}
                            </span>
                          )}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {prompt.positive_prompt || '（空提示词）'}
                      </p>
                      {prompt.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {prompt.tags.slice(0, 4).map((tag) => (
                            <span
                              key={tag}
                              className="text-[10px] text-muted-foreground bg-muted/40 px-1.5 py-0.5 rounded"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
