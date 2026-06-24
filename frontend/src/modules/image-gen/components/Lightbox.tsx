import { useEffect } from 'react'
import { X, Download, RefreshCw, Send } from 'lucide-react'
import type { ImageGenItem } from '../services/imageGenApi'

interface LightboxProps {
  item: ImageGenItem
  onClose: () => void
  onReplicate: (item: ImageGenItem) => void
  onPushToCanvas: (item: ImageGenItem) => void
}

export default function Lightbox({
  item,
  onClose,
  onReplicate,
  onPushToCanvas,
}: LightboxProps) {
  // ESC 键关闭
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    // 锁定背景滚动
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handleKey)
      document.body.style.overflow = prevOverflow
    }
  }, [onClose])

  // 处理下载：通过创建临时 a 标签触发下载
  const handleDownload = () => {
    const link = document.createElement('a')
    link.href = item.url
    link.download = `${item.id}.png`
    link.target = '_blank'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // 复刻：将提示词填入输入框
  const handleReplicate = () => {
    onReplicate(item)
    onClose()
  }

  // 推送到画布
  const handlePushToCanvas = () => {
    onPushToCanvas(item)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* 关闭按钮 */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
        aria-label="关闭"
      >
        <X size={20} />
      </button>

      {/* 内容容器：点击不冒泡到遮罩 */}
      <div
        className="relative max-w-[90vw] max-h-[90vh] flex flex-col items-center gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 大图 */}
        <div className="flex-1 min-h-0 flex items-center justify-center">
          <img
            src={item.url}
            alt={item.prompt}
            className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-2xl"
          />
        </div>

        {/* 提示词文本（可滚动） */}
        <div className="w-full max-w-3xl bg-white/5 border border-white/10 rounded-lg p-4 max-h-32 overflow-y-auto">
          <p className="text-white/90 text-sm leading-relaxed whitespace-pre-wrap break-words">
            {item.prompt}
          </p>
          {item.negative_prompt && (
            <p className="text-white/50 text-xs mt-2 leading-relaxed whitespace-pre-wrap break-words">
              反向提示词：{item.negative_prompt}
            </p>
          )}
          <div className="flex items-center gap-3 mt-2 text-white/40 text-xs">
            <span>{item.width} × {item.height}</span>
            {item.model && <span>·</span>}
            {item.model && <span>{item.model}</span>}
          </div>
        </div>

        {/* 底部操作栏 */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleDownload}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition-colors"
          >
            <Download size={16} />
            下载
          </button>
          <button
            onClick={handleReplicate}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition-colors"
          >
            <RefreshCw size={16} />
            复刻
          </button>
          <button
            onClick={handlePushToCanvas}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90 text-sm font-medium transition-opacity"
          >
            <Send size={16} />
            推送到画布
          </button>
        </div>
      </div>
    </div>
  )
}
