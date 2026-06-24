import { useState, useRef, useEffect } from 'react'
import { Star, Copy, Check, Pencil, Trash2, X, Save, Image as ImageIcon, Loader2, AlertCircle, ScanText, Sparkles, Send } from 'lucide-react'
import { usePromptStore } from '../store/promptStore'
import { useImageUpload } from '../hooks/useImageUpload'
import { usePromptRecognition } from '../hooks/usePromptRecognition'
import { useProjectStore } from '../store/projectStore'
import { useAppStore } from '../store/useAppStore'
import { promptApi } from '../services/promptApi'
import type { PromptItemUpdate } from '../types/prompt'

export default function PromptDetail() {
  const { prompts, currentPromptId, updatePrompt, deletePrompt, setCurrentPrompt } = usePromptStore()
  const { currentProjectId } = useProjectStore()
  const { setActiveModule, setPendingCanvasImage } = useAppStore()
  const [isEditing, setIsEditing] = useState(false)
  const [copied, setCopied] = useState(false)
  const [editData, setEditData] = useState<PromptItemUpdate>({})
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 生图验证状态
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null)
  const [generateError, setGenerateError] = useState<string | null>(null)

  // 切换提示词时重置生图状态
  useEffect(() => {
    setIsGenerating(false)
    setGeneratedImageUrl(null)
    setGenerateError(null)
  }, [currentPromptId])

  // 图片上传：封装上传 / paste / drop 逻辑，仅在编辑模式时监听 paste
  const {
    uploading: imageUploading,
    error: imageError,
    isDragging,
    uploadFile: uploadImageFile,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    clearError: clearImageError,
  } = useImageUpload({
    onUploaded: (url) => setEditData((prev) => ({ ...prev, image_url: url })),
    enabled: isEditing,
  })

  // 提示词识别：OCR 识别 / 反推提示词
  const {
    ocr,
    reverse,
    ocrLoading,
    reverseLoading,
    error: recognitionError,
    clearError: clearRecognitionError,
  } = usePromptRecognition()

  const currentPrompt = prompts.find((p) => p.id === currentPromptId)

  if (!currentPrompt) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
        <div className="text-4xl mb-3">📝</div>
        <p className="text-sm">选择一个提示词查看详情</p>
      </div>
    )
  }

  const handleStartEdit = () => {
    setEditData({
      title: currentPrompt.title,
      positive_prompt: currentPrompt.positive_prompt,
      negative_prompt: currentPrompt.negative_prompt,
      tags: [...currentPrompt.tags],
      description: currentPrompt.description,
      image_url: currentPrompt.image_url,
      is_favorite: currentPrompt.is_favorite,
    })
    clearImageError()
    clearRecognitionError()
    setIsEditing(true)
  }

  const handleSave = async () => {
    try {
      await updatePrompt(currentPrompt.id, editData)
      setIsEditing(false)
    } catch (error) {
      console.error('Failed to update prompt:', error)
    }
  }

  const handleCancel = () => {
    setIsEditing(false)
    setEditData({})
    clearImageError()
    clearRecognitionError()
  }

  const handleDelete = async () => {
    if (confirm(`确定要删除提示词 "${currentPrompt.title}" 吗？`)) {
      try {
        await deletePrompt(currentPrompt.id)
        setCurrentPrompt(null)
      } catch (error) {
        console.error('Failed to delete prompt:', error)
      }
    }
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentPrompt.positive_prompt)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch (error) {
      console.error('Failed to copy:', error)
    }
  }

  const handleToggleFavorite = async () => {
    try {
      await updatePrompt(currentPrompt.id, { is_favorite: !currentPrompt.is_favorite })
    } catch (error) {
      console.error('Failed to toggle favorite:', error)
    }
  }

  const handleTagInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    const tags = value.split(',').map((t) => t.trim()).filter((t) => t)
    setEditData({ ...editData, tags })
  }

  // 点击区域选择文件
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && file.type.startsWith('image/')) {
      uploadImageFile(file)
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // 删除已上传图片
  const handleRemoveImage = () => {
    setEditData((prev) => ({ ...prev, image_url: '' }))
    clearImageError()
    clearRecognitionError()
  }

  // 追加文本：原值为空则直接填入，否则用换行符追加
  const appendText = (original: string, addition: string): string => {
    if (!addition.trim()) return original
    if (!original.trim()) return addition
    return `${original}\n${addition}`
  }

  // 合并标签数组并去重
  const mergeTags = (existing: string[], newTags: string[]): string[] => {
    return Array.from(new Set([...existing, ...newTags]))
  }

  // OCR 识别：识别图片中的提示词文字并填充到编辑表单
  const handleOcr = async () => {
    if (!editData.image_url) return
    const result = await ocr(editData.image_url)
    if (!result) return
    setEditData((prev) => ({
      ...prev,
      positive_prompt: appendText(prev.positive_prompt || '', result.positive_prompt),
      negative_prompt: appendText(prev.negative_prompt || '', result.negative_prompt),
      tags: mergeTags(prev.tags || [], result.tags),
    }))
  }

  // 反推提示词：根据图片内容生成英文提示词并填充
  const handleReverse = async () => {
    if (!editData.image_url) return
    const result = await reverse(editData.image_url)
    if (!result) return
    setEditData((prev) => ({
      ...prev,
      positive_prompt: appendText(prev.positive_prompt || '', result),
    }))
  }

  // 生成图片：调用后端从当前提示词生成图片
  const handleGenerate = async () => {
    if (!currentPrompt.positive_prompt || !currentProjectId) return
    setIsGenerating(true)
    setGenerateError(null)
    setGeneratedImageUrl(null)
    try {
      const result = await promptApi.generateFromPrompt(currentPrompt.id, currentProjectId)
      setGeneratedImageUrl(result.url)
    } catch (error: any) {
      const detail = error?.response?.data?.detail || error?.message || '生成失败'
      setGenerateError(detail)
    } finally {
      setIsGenerating(false)
    }
  }

  // 推送到画布：切换到画布模块并创建图片节点
  const handlePushToCanvas = () => {
    if (!generatedImageUrl) return
    const preset = currentPrompt.model_preset || {}
    setPendingCanvasImage({
      url: generatedImageUrl,
      prompt: currentPrompt.positive_prompt,
      negativePrompt: currentPrompt.negative_prompt,
      width: preset.width || 1024,
      height: preset.height || 1024,
      model: preset.model,
    })
    setActiveModule('canvas')
    window.location.hash = '#/canvas'
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between p-4 border-b border-border">
        {isEditing ? (
          <input
            type="text"
            value={editData.title || ''}
            onChange={(e) => setEditData({ ...editData, title: e.target.value })}
            className="font-medium text-sm bg-background border border-input rounded px-2 py-1 flex-1 mr-2 outline-none"
          />
        ) : (
          <h3 className="font-medium text-sm flex-1 truncate">{currentPrompt.title}</h3>
        )}
        <div className="flex items-center gap-1">
          <button
            onClick={handleToggleFavorite}
            className={`p-1.5 rounded-md hover:bg-muted transition-colors ${
              currentPrompt.is_favorite ? 'text-yellow-500' : 'text-muted-foreground'
            }`}
            title={currentPrompt.is_favorite ? '取消收藏' : '收藏'}
          >
            <Star size={16} fill={currentPrompt.is_favorite ? 'currentColor' : 'none'} />
          </button>
          <button
            onClick={handleCopy}
            className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground"
            title="复制提示词"
          >
            {copied ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
          </button>
          {isEditing ? (
            <>
              <button
                onClick={handleSave}
                className="p-1.5 rounded-md hover:bg-muted transition-colors text-primary"
                title="保存"
              >
                <Save size={16} />
              </button>
              <button
                onClick={handleCancel}
                className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground"
                title="取消"
              >
                <X size={16} />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={handleGenerate}
                disabled={!currentPrompt.positive_prompt || !currentProjectId || isGenerating}
                className="p-1.5 rounded-md hover:bg-muted transition-colors text-primary disabled:opacity-40 disabled:cursor-not-allowed"
                title={
                  !currentPrompt.positive_prompt
                    ? '需要正面提示词才能生成图片'
                    : !currentProjectId
                    ? '需要先选择项目'
                    : '生成图片'
                }
              >
                {isGenerating ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              </button>
              <button
                onClick={handleStartEdit}
                className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground"
                title="编辑"
              >
                <Pencil size={16} />
              </button>
              <button
                onClick={handleDelete}
                className="p-1.5 rounded-md hover:bg-muted transition-colors text-destructive"
                title="删除"
              >
                <Trash2 size={16} />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* 参考图片 */}
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1.5 block">参考图片</label>
          {isEditing ? (
            <>
              {editData.image_url && !imageUploading ? (
                <div className="relative inline-block">
                  <div className="w-24 h-24 rounded-md border border-border bg-muted/30 overflow-hidden">
                    <img
                      src={editData.image_url}
                      alt="预览"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center hover:bg-destructive/90 transition-colors"
                    title="删除图片"
                  >
                    <X size={12} />
                  </button>
                </div>
              ) : (
                <div
                  className={`border-2 border-dashed rounded-md p-4 text-center cursor-pointer transition-all ${
                    isDragging
                      ? 'border-primary bg-primary/10'
                      : 'border-border hover:border-primary/50 hover:bg-muted/30'
                  }`}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileChange}
                    className="hidden"
                  />
                  {imageUploading ? (
                    <div className="flex flex-col items-center gap-2 py-2">
                      <Loader2 size={24} className="text-primary animate-spin" />
                      <p className="text-xs text-muted-foreground">上传中...</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 py-1">
                      <ImageIcon size={24} className="text-muted-foreground" />
                      <p className="text-xs text-muted-foreground">
                        粘贴图片 / 拖拽图片到此处 / Ctrl+V 粘贴截图
                      </p>
                    </div>
                  )}
                </div>
              )}
              {imageError && (
                <p className="text-xs text-destructive mt-1.5 flex items-center gap-1">
                  <AlertCircle size={12} />
                  {imageError}
                </p>
              )}
              {/* 有图片时显示 OCR / 反推按钮 */}
              {editData.image_url && !imageUploading && (
                <div className="flex items-center gap-2 mt-2">
                  <button
                    type="button"
                    onClick={handleOcr}
                    disabled={ocrLoading || reverseLoading}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md border border-border bg-background hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    title="识别图片中的提示词文字"
                  >
                    {ocrLoading ? <Loader2 size={14} className="animate-spin" /> : <ScanText size={14} />}
                    识别提示词
                  </button>
                  <button
                    type="button"
                    onClick={handleReverse}
                    disabled={ocrLoading || reverseLoading}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md border border-border bg-background hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    title="根据图片内容反推生成提示词"
                  >
                    {reverseLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                    反推提示词
                  </button>
                  <span className="text-xs text-muted-foreground">模型: 默认</span>
                </div>
              )}
              {recognitionError && (
                <p className="text-xs text-destructive mt-1.5 flex items-center gap-1">
                  <AlertCircle size={12} />
                  {recognitionError}
                </p>
              )}
            </>
          ) : (
            <div className="rounded-md overflow-hidden">
              {currentPrompt.image_url ? (
                <img
                  src={currentPrompt.image_url}
                  alt={currentPrompt.title}
                  className="max-w-full max-h-64 object-contain rounded-md border border-border"
                />
              ) : (
                <div className="w-24 h-24 rounded-md border border-border bg-muted/30 flex items-center justify-center">
                  <ImageIcon size={24} className="text-muted-foreground" />
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1.5 block">正面提示词</label>
          {isEditing ? (
            <textarea
              value={editData.positive_prompt || ''}
              onChange={(e) => setEditData({ ...editData, positive_prompt: e.target.value })}
              className="w-full bg-background border border-border rounded-md p-3 text-sm resize-none h-32 outline-none focus:border-primary"
            />
          ) : (
            <div className="bg-muted/50 rounded-md p-3 text-sm whitespace-pre-wrap break-words">
              {currentPrompt.positive_prompt}
            </div>
          )}
        </div>

        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1.5 block">负面提示词</label>
          {isEditing ? (
            <textarea
              value={editData.negative_prompt || ''}
              onChange={(e) => setEditData({ ...editData, negative_prompt: e.target.value })}
              className="w-full bg-background border border-border rounded-md p-3 text-sm resize-none h-20 outline-none focus:border-primary"
            />
          ) : (
            <div className="bg-muted/50 rounded-md p-3 text-sm whitespace-pre-wrap break-words text-muted-foreground">
              {currentPrompt.negative_prompt || '无'}
            </div>
          )}
        </div>

        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1.5 block">标签</label>
          {isEditing ? (
            <input
              type="text"
              value={(editData.tags || []).join(', ')}
              onChange={handleTagInput}
              placeholder="用逗号分隔多个标签"
              className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-primary"
            />
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {currentPrompt.tags.length > 0 ? (
                currentPrompt.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="text-xs bg-secondary text-secondary-foreground px-2 py-1 rounded-full"
                  >
                    {tag}
                  </span>
                ))
              ) : (
                <span className="text-sm text-muted-foreground">无标签</span>
              )}
            </div>
          )}
        </div>

        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1.5 block">描述</label>
          {isEditing ? (
            <textarea
              value={editData.description || ''}
              onChange={(e) => setEditData({ ...editData, description: e.target.value })}
              className="w-full bg-background border border-border rounded-md p-3 text-sm resize-none h-20 outline-none focus:border-primary"
            />
          ) : (
            <div className="text-sm text-muted-foreground">
              {currentPrompt.description || '无描述'}
            </div>
          )}
        </div>

        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1.5 block">模型预设</label>
          <div className="bg-muted/50 rounded-md p-3 text-sm font-mono text-xs overflow-x-auto">
            {Object.keys(currentPrompt.model_preset).length > 0 ? (
              <pre>{JSON.stringify(currentPrompt.model_preset, null, 2)}</pre>
            ) : (
              <span className="text-muted-foreground">无预设</span>
            )}
          </div>
        </div>

        <div className="text-xs text-muted-foreground pt-2 border-t border-border">
          <p>使用次数: {currentPrompt.usage_count}</p>
          <p>创建时间: {new Date(currentPrompt.created_at * 1000).toLocaleString()}</p>
          <p>更新时间: {new Date(currentPrompt.updated_at * 1000).toLocaleString()}</p>
        </div>

        {/* 生图验证区域 */}
        {(isGenerating || generatedImageUrl || generateError) && (
          <div className="border-t border-border pt-4 space-y-3">
            <label className="text-xs font-medium text-muted-foreground block">生图验证</label>
            {isGenerating && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
                <Loader2 size={16} className="animate-spin text-primary" />
                <span>正在生成图片...</span>
              </div>
            )}
            {generateError && !isGenerating && (
              <p className="text-xs text-destructive flex items-center gap-1">
                <AlertCircle size={12} />
                {generateError}
              </p>
            )}
            {generatedImageUrl && !isGenerating && (
              <div className="space-y-2">
                <img
                  src={generatedImageUrl}
                  alt="生成结果"
                  className="max-w-full max-h-80 object-contain rounded-md border border-border"
                />
                <button
                  onClick={handlePushToCanvas}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                >
                  <Send size={14} />
                  推送到画布
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
