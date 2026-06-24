import { useState, useCallback } from 'react'
import promptApi from '../services/promptApi'

// OCR 识别结果类型
export interface OcrResult {
  positive_prompt: string
  negative_prompt: string
  tags: string[]
  raw: string
}

/**
 * 提示词识别 Hook：封装 OCR 识别和反推提示词的调用逻辑。
 * 在 CreatePromptModal / PromptDetail 编辑模式中复用，避免重复代码。
 * OCR 和反推互斥：一个进行中时另一个会被禁用（由调用方根据 loading 状态判断）。
 */
export function usePromptRecognition() {
  const [ocrLoading, setOcrLoading] = useState(false)
  const [reverseLoading, setReverseLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // OCR 识别图片中的提示词文字，返回结构化结果；失败时返回 null 并设置 error
  const ocr = useCallback(async (imageUrl: string, model?: string): Promise<OcrResult | null> => {
    setOcrLoading(true)
    setError(null)
    try {
      const result = await promptApi.ocrPrompt(imageUrl, model)
      return result
    } catch (e: any) {
      const message = e?.response?.data?.detail || e?.message || 'OCR 识别失败'
      setError(message)
      return null
    } finally {
      setOcrLoading(false)
    }
  }, [])

  // 反推图片内容生成英文提示词，返回提示词字符串；失败时返回 null 并设置 error
  const reverse = useCallback(async (imageUrl: string, model?: string): Promise<string | null> => {
    setReverseLoading(true)
    setError(null)
    try {
      const result = await promptApi.reversePrompt(imageUrl, model)
      return result
    } catch (e: any) {
      const message = e?.response?.data?.detail || e?.message || '反推提示词失败'
      setError(message)
      return null
    } finally {
      setReverseLoading(false)
    }
  }, [])

  const clearError = useCallback(() => setError(null), [])

  return { ocr, reverse, ocrLoading, reverseLoading, error, clearError }
}

export default usePromptRecognition
