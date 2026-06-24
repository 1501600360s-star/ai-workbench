import { useState, useEffect, useRef } from 'react'
import { X, Image as ImageIcon, Loader2, AlertCircle, ScanText, Sparkles } from 'lucide-react'
import { usePromptStore } from '../store/promptStore'
import { useImageUpload } from '../hooks/useImageUpload'
import { usePromptRecognition } from '../hooks/usePromptRecognition'
import type { PromptItemCreate } from '../types/prompt'

interface CreatePromptModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function CreatePromptModal({ isOpen, onClose }: CreatePromptModalProps) {
  const { folders, currentFolderId, createPrompt, fetchPrompts } = usePromptStore()
  const [formData, setFormData] = useState<PromptItemCreate>({
    title: '',
    category_id: '',
    positive_prompt: '',
    negative_prompt: '',
    tags: [],
    description: '',
    image_url: '',
    is_favorite: false,
  })
  const [tagsInput, setTagsInput] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 图片上传：封装上传 / paste / drop 逻辑，仅在弹窗打开时监听 paste
  const {
    uploading,
    error,
    isDragging,
    uploadFile,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    clearError,
  } = useImageUpload({
    onUploaded: (url) => setFormData((prev) => ({ ...prev, image_url: url })),
    enabled: isOpen,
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

  useEffect(() => {
    if (isOpen) {
      setFormData({
        title: '',
        category_id: currentFolderId || (folders[0]?.id || ''),
        positive_prompt: '',
        negative_prompt: '',
        tags: [],
        description: '',
        image_url: '',
        is_favorite: false,
      })
      setTagsInput('')
      clearError()
      clearRecognitionError()
    }
  }, [isOpen, currentFolderId, folders, clearError, clearRecognitionError])

  // 点击区域选择文件
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && file.type.startsWith('image/')) {
      uploadFile(file)
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // 删除已上传图片
  const handleRemoveImage = () => {
    setFormData((prev) => ({ ...prev, image_url: '' }))
    clearError()
    clearRecognitionError()
  }

  // 追加文本：原值为空则直接填入，否则用换行符追加
  const appendText = (original: string, addition: string): string => {
    if (!addition.trim()) return original
    if (!original.trim()) return addition
    return `${original}\n${addition}`
  }

  // OCR 识别：识别图片中的提示词文字并填充到表单
  const handleOcr = async () => {
    if (!formData.image_url) return
    const result = await ocr(formData.image_url)
    if (!result) return
    setFormData((prev) => ({
      ...prev,
      positive_prompt: appendText(prev.positive_prompt, result.positive_prompt),
      negative_prompt: appendText(prev.negative_prompt || '', result.negative_prompt),
    }))
    // 合并标签到 tagsInput（去重）
    if (result.tags.length > 0) {
      setTagsInput((prev) => {
        const existing = prev.split(',').map((t) => t.trim()).filter((t) => t)
        const merged = Array.from(new Set([...existing, ...result.tags]))
        return merged.join(', ')
      })
    }
  }

  // 反推提示词：根据图片内容生成英文提示词并填充
  const handleReverse = async () => {
    if (!formData.image_url) return
    const result = await reverse(formData.image_url)
    if (!result) return
    setFormData((prev) => ({
      ...prev,
      positive_prompt: appendText(prev.positive_prompt, result),
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim() || !formData.positive_prompt.trim() || !formData.category_id) {
      return
    }
    try {
      await createPrompt({
        ...formData,
        tags: tagsInput.split(',').map((t) => t.trim()).filter((t) => t),
      })
      fetchPrompts(currentFolderId || undefined)
      onClose()
    } catch (error) {
      console.error('Failed to create prompt:', error)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-background rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="font-medium">新建提示词</h2>
          <button
            onClick={onClose}
            className="p-1 rounded-md hover:bg-muted transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-4">
          <div>
            <label className="text-sm font-medium mb-1.5 block">标题 *</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="输入提示词标题"
              className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-primary"
              required
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-1.5 block">分类 *</label>
            <select
              value={formData.category_id}
              onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
              className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-primary"
              required
            >
              <option value="">选择分类</option>
              {folders.map((folder) => (
                <option key={folder.id} value={folder.id}>
                  {folder.name}
                </option>
              ))}
            </select>
          </div>

          {/* 图片上传区域：粘贴 / 拖拽 / 点击选择 */}
          <div>
            <label className="text-sm font-medium mb-1.5 block">参考图片</label>
            {formData.image_url && !uploading ? (
              <div className="relative inline-block">
                <div className="w-20 h-20 rounded-md border border-border bg-muted/30 overflow-hidden">
                  <img
                    src={formData.image_url}
                    alt="预览"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      ;(e.target as HTMLImageElement).style.display = 'none'
                    }}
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
                  onChange={handleFileChange}
                  className="hidden"
                />
                {uploading ? (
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
            {error && (
              <p className="text-xs text-destructive mt-1.5 flex items-center gap-1">
                <AlertCircle size={12} />
                {error}
              </p>
            )}
            {/* 有图片时显示 OCR / 反推按钮 */}
            {formData.image_url && !uploading && (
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
          </div>

          <div>
            <label className="text-sm font-medium mb-1.5 block">正面提示词 *</label>
            <textarea
              value={formData.positive_prompt}
              onChange={(e) => setFormData({ ...formData, positive_prompt: e.target.value })}
              placeholder="输入正面提示词..."
              className="w-full bg-background border border-border rounded-md p-3 text-sm resize-none h-32 outline-none focus:border-primary"
              required
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-1.5 block">负面提示词</label>
            <textarea
              value={formData.negative_prompt}
              onChange={(e) => setFormData({ ...formData, negative_prompt: e.target.value })}
              placeholder="输入负面提示词..."
              className="w-full bg-background border border-border rounded-md p-3 text-sm resize-none h-20 outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-1.5 block">标签</label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="用逗号分隔多个标签，如：科幻, 赛博朋克, 未来"
              className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-1.5 block">描述</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="输入描述..."
              className="w-full bg-background border border-border rounded-md p-3 text-sm resize-none h-20 outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_favorite"
              checked={formData.is_favorite}
              onChange={(e) => setFormData({ ...formData, is_favorite: e.target.checked })}
              className="w-4 h-4"
            />
            <label htmlFor="is_favorite" className="text-sm">添加到收藏</label>
          </div>
        </form>

        <div className="flex justify-end gap-2 p-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-md border border-border hover:bg-muted transition-colors"
          >
            取消
          </button>
          <button
            type="submit"
            onClick={handleSubmit}
            className="px-4 py-2 text-sm rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            创建
          </button>
        </div>
      </div>
    </div>
  )
}
