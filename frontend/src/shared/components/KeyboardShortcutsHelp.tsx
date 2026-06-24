import { useState } from 'react'
import { Keyboard, X, Command } from 'lucide-react'

interface Shortcut {
  key: string
  description: string
  category: string
}

const shortcuts: Shortcut[] = [
  // 画布操作
  { key: 'Space + Drag', description: '平移画布', category: '画布' },
  { key: 'Scroll', description: '缩放画布', category: '画布' },
  { key: 'Ctrl/Cmd + 0', description: '重置缩放', category: '画布' },
  { key: 'Ctrl/Cmd + 1', description: '适应窗口', category: '画布' },
  
  // 选择
  { key: 'Click', description: '选中节点/连线', category: '选择' },
  { key: 'Shift + Click', description: '多选', category: '选择' },
  { key: 'Ctrl/Cmd + A', description: '全选', category: '选择' },
  { key: 'Escape', description: '取消选择', category: '选择' },
  
  // 编辑
  { key: 'Ctrl/Cmd + C', description: '复制', category: '编辑' },
  { key: 'Ctrl/Cmd + V', description: '粘贴', category: '编辑' },
  { key: 'Ctrl/Cmd + D', description: '复制并粘贴', category: '编辑' },
  { key: 'Delete/Backspace', description: '删除选中', category: '编辑' },
  { key: 'Ctrl/Cmd + Z', description: '撤销', category: '编辑' },
  { key: 'Ctrl/Cmd + Shift + Z', description: '重做', category: '编辑' },
  
  // 节点操作
  { key: 'Double Click', description: '编辑节点', category: '节点' },
  { key: 'Right Click', description: '节点右键菜单', category: '节点' },
  { key: 'Drag Port', description: '创建连线', category: '节点' },
]

interface KeyboardShortcutsHelpProps {
  isOpen: boolean
  onClose: () => void
}

export function KeyboardShortcutsHelp({ isOpen, onClose }: KeyboardShortcutsHelpProps) {
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  
  const categories = [...new Set(shortcuts.map(s => s.category))]
  const filteredShortcuts = activeCategory
    ? shortcuts.filter(s => s.category === activeCategory)
    : shortcuts

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Keyboard size={20} className="text-primary" />
            </div>
            <div>
              <h2 className="font-semibold text-lg">键盘快捷键</h2>
              <p className="text-xs text-muted-foreground">AI 智能工作台</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-accent rounded-lg transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {/* Category Tabs */}
          <div className="flex flex-wrap gap-2 mb-6">
            <button
              onClick={() => setActiveCategory(null)}
              className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                activeCategory === null
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted hover:bg-muted-foreground/20'
              }`}
            >
              全部
            </button>
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                  activeCategory === cat
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted hover:bg-muted-foreground/20'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Shortcuts List */}
          <div className="space-y-2">
            {filteredShortcuts.map((shortcut, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-muted/50"
              >
                <span className="text-sm">{shortcut.description}</span>
                <kbd className="kbd">
                  {shortcut.key.includes('Ctrl') || shortcut.key.includes('Cmd') ? (
                    <span className="flex items-center gap-1">
                      <Command size={12} />
                      {shortcut.key.replace('Ctrl/', '').replace('Cmd/', '')}
                    </span>
                  ) : (
                    shortcut.key
                  )}
                </kbd>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-border bg-muted/30">
          <p className="text-xs text-muted-foreground text-center">
            按 <kbd className="kbd text-xs">?</kbd> 可随时打开此面板
          </p>
        </div>
      </div>
    </div>
  )
}

// 快捷键 hook
export function useKeyboardShortcuts(callbacks: {
  onDelete?: () => void
  onCopy?: () => void
  onPaste?: () => void
  onSelectAll?: () => void
  onUndo?: () => void
  onRedo?: () => void
  onToggleHelp?: () => void
}) {
  useState(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 显示帮助
      if (e.key === '?') {
        callbacks.onToggleHelp?.()
        return
      }

      // 避免在输入框中触发
      if (e.target instanceof HTMLInputElement || 
          e.target instanceof HTMLTextAreaElement) {
        return
      }

      const isMod = e.ctrlKey || e.metaKey

      if (isMod) {
        switch (e.key.toLowerCase()) {
          case 'c':
            e.preventDefault()
            callbacks.onCopy?.()
            break
          case 'v':
            e.preventDefault()
            callbacks.onPaste?.()
            break
          case 'a':
            e.preventDefault()
            callbacks.onSelectAll?.()
            break
          case 'z':
            e.preventDefault()
            if (e.shiftKey) {
              callbacks.onRedo?.()
            } else {
              callbacks.onUndo?.()
            }
            break
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        callbacks.onDelete?.()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  })
}
