import { useState, useCallback, useEffect, useRef } from 'react'
import uploadApi from '../services/uploadApi'

interface UseImageUploadOptions {
  // 上传成功后的回调，参数为返回的图片 URL
  onUploaded: (url: string) => void
  // 是否启用全局 paste 监听（弹窗打开 / 编辑模式时为 true）
  enabled?: boolean
}

/**
 * 图片上传 Hook：封装上传逻辑、全局 paste 监听以及拖拽事件处理。
 * 在两个组件（CreatePromptModal / PromptDetail 编辑模式）中复用，避免重复代码。
 */
export function useImageUpload({ onUploaded, enabled = true }: UseImageUploadOptions) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  // 用 ref 保存最新的回调，避免 paste effect 频繁重建监听
  const onUploadedRef = useRef(onUploaded)
  useEffect(() => {
    onUploadedRef.current = onUploaded
  }, [onUploaded])

  // 上传单个图片文件
  const uploadFile = useCallback(async (file: File | Blob) => {
    setUploading(true)
    setError(null)
    try {
      const result = await uploadApi.uploadImage(file)
      onUploadedRef.current(result.url)
    } catch (e: any) {
      setError(e?.message || '上传失败')
    } finally {
      setUploading(false)
    }
  }, [])

  // 监听全局 paste 事件，仅在 enabled 时挂载
  useEffect(() => {
    if (!enabled) return
    const handlePaste = (e: ClipboardEvent) => {
      if (!e.clipboardData) return
      const items = Array.from(e.clipboardData.items)
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile()
          if (file) {
            e.preventDefault()
            uploadFile(file)
            break
          }
        }
      }
    }
    document.addEventListener('paste', handlePaste)
    return () => {
      document.removeEventListener('paste', handlePaste)
    }
  }, [enabled, uploadFile])

  // 拖拽进入 / 悬停：阻止默认行为并高亮
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  // 拖拽离开：取消高亮
  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  // 放下：阻止默认行为（否则浏览器会打开图片），筛选图片文件并上传
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const files = Array.from(e.dataTransfer.files)
      const imageFile = files.find((f) => f.type.startsWith('image/'))
      if (imageFile) {
        uploadFile(imageFile)
      }
    },
    [uploadFile]
  )

  const clearError = useCallback(() => setError(null), [])

  return {
    uploading,
    error,
    isDragging,
    uploadFile,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    clearError,
  }
}
