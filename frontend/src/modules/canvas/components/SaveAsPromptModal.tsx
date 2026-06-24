import { useState, useEffect } from 'react'
import { X, Check } from 'lucide-react'
import { useCanvasStore } from '../../../shared/store/canvasStore'
import { usePromptStore } from '../../../shared/store/promptStore'
import { createPromptFromNode } from '../../../shared/utils/node-prompt'
import type { PromptItemCreate } from '../../../shared/types/prompt'

export function SaveAsPromptModal() {
  const { saveAsPromptModalOpen, setSaveAsPromptModalOpen, contextMenu } = useCanvasStore()
  const { folders, createPrompt, fetchPrompts, currentFolderId } = usePromptStore()
  const [formData, setFormData] = useState<PromptItemCreate>({
    title: '',
    category_id: '',
    positive_prompt: '',
    negative_prompt: '',
    tags: [],
    model_preset: {},
    description: '',
    image_url: '',
    is_favorite: false,
  })
  const [tagsInput, setTagsInput] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)

  useEffect(() => {
    if (saveAsPromptModalOpen && contextMenu.shapeType && contextMenu.shapeProps) {
      const promptData = createPromptFromNode(
        contextMenu.shapeType as 'text-node' | 'image-node',
        contextMenu.shapeProps.title || '未命名提示词',
        contextMenu.shapeProps.config || {}
      )
      setFormData({
        title: promptData.title,
        category_id: currentFolderId || (folders[0]?.id || ''),
        positive_prompt: promptData.positive_prompt,
        negative_prompt: promptData.negative_prompt,
        tags: promptData.tags,
        model_preset: promptData.model_preset,
        description: '',
        image_url: promptData.image_url || '',
        is_favorite: false,
      })
      setTagsInput(promptData.tags.join(', '))
      setSaveSuccess(false)
    }
  }, [saveAsPromptModalOpen, contextMenu, currentFolderId, folders])

  const handleClose = () => {
    setSaveAsPromptModalOpen(false)
    setSaveSuccess(false)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim() || !formData.positive_prompt.trim() || !formData.category_id) {
      return
    }

    setIsSaving(true)
    try {
      await createPrompt({
        ...formData,
        tags: tagsInput.split(',').map((t) => t.trim()).filter((t) => t),
      })
      setSaveSuccess(true)
      fetchPrompts(currentFolderId || undefined)
      setTimeout(() => {
        handleClose()
      }, 1500)
    } catch (error) {
      console.error('Failed to save as prompt:', error)
    } finally {
      setIsSaving(false)
    }
  }

  if (!saveAsPromptModalOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-background rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="font-medium">存为提示词模板</h2>
          <button
            onClick={handleClose}
            className="p-1 rounded-md hover:bg-muted transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {saveSuccess ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8">
            <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mb-4">
              <Check size={32} className="text-green-500" />
            </div>
            <h3 className="text-lg font-medium mb-2">保存成功</h3>
            <p className="text-sm text-muted-foreground">提示词模板已保存到提示词库</p>
          </div>
        ) : (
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

            {/* 参考图片预览 */}
            {formData.image_url && (
              <div>
                <label className="text-sm font-medium mb-1.5 block">参考图片</label>
                <div className="flex gap-3">
                  <div className="w-20 h-20 rounded-md border border-border bg-muted/30 flex items-center justify-center overflow-hidden shrink-0">
                    <img
                      src={formData.image_url}
                      alt="预览"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <input
                    type="text"
                    value={formData.image_url}
                    onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                    placeholder="图片 URL"
                    className="flex-1 bg-background border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </div>
              </div>
            )}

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
                id="save_is_favorite"
                checked={formData.is_favorite}
                onChange={(e) => setFormData({ ...formData, is_favorite: e.target.checked })}
                className="w-4 h-4"
              />
              <label htmlFor="save_is_favorite" className="text-sm">添加到收藏</label>
            </div>
          </form>
        )}

        {!saveSuccess && (
          <div className="flex justify-end gap-2 p-4 border-t border-border">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-sm rounded-md border border-border hover:bg-muted transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              onClick={handleSubmit}
              disabled={isSaving}
              className="px-4 py-2 text-sm rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? '保存中...' : '保存'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
