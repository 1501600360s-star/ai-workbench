import { create } from 'zustand'
import { useEffect, useState } from 'react'
import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react'

type ToastType = 'success' | 'error' | 'warning' | 'info'

interface Toast {
  id: string
  type: ToastType
  message: string
  duration: number
}

interface ToastState {
  toasts: Toast[]
  addToast: (type: ToastType, message: string, duration?: number) => void
  removeToast: (id: string) => void
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  addToast: (type, message, duration = 3000) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    set((state) => ({
      toasts: [...state.toasts, { id, type, message, duration }],
    }))
  },
  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }))
  },
}))

export const toast = {
  success: (message: string, duration?: number) => {
    useToastStore.getState().addToast('success', message, duration)
  },
  error: (message: string, duration?: number) => {
    useToastStore.getState().addToast('error', message, duration)
  },
  warning: (message: string, duration?: number) => {
    useToastStore.getState().addToast('warning', message, duration)
  },
  info: (message: string, duration?: number) => {
    useToastStore.getState().addToast('info', message, duration)
  },
}

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore()

  const getIcon = (type: ToastType) => {
    switch (type) {
      case 'success':
        return <CheckCircle size={20} className="text-green-500" />
      case 'error':
        return <XCircle size={20} className="text-red-500" />
      case 'warning':
        return <AlertCircle size={20} className="text-yellow-500" />
      case 'info':
        return <Info size={20} className="text-blue-500" />
    }
  }

  const getBgClass = (type: ToastType) => {
    switch (type) {
      case 'success':
        return 'border-green-500/30 bg-green-500/10'
      case 'error':
        return 'border-red-500/30 bg-red-500/10'
      case 'warning':
        return 'border-yellow-500/30 bg-yellow-500/10'
      case 'info':
        return 'border-blue-500/30 bg-blue-500/10'
    }
  }

  return (
    <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <ToastItem
          key={t.id}
          toast={t}
          icon={getIcon(t.type)}
          bgClass={getBgClass(t.type)}
          onClose={() => removeToast(t.id)}
        />
      ))}
    </div>
  )
}

interface ToastItemProps {
  toast: Toast
  icon: React.ReactNode
  bgClass: string
  onClose: () => void
}

function ToastItem({ toast, icon, bgClass, onClose }: ToastItemProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [isLeaving, setIsLeaving] = useState(false)

  useEffect(() => {
    const showTimer = setTimeout(() => setIsVisible(true), 10)
    const hideTimer = setTimeout(() => {
      setIsLeaving(true)
      setTimeout(onClose, 300)
    }, toast.duration)

    return () => {
      clearTimeout(showTimer)
      clearTimeout(hideTimer)
    }
  }, [toast.duration, onClose])

  return (
    <div
      className={`
        pointer-events-auto
        flex items-center gap-3 px-4 py-3 rounded-lg border shadow-lg
        min-w-[280px] max-w-[400px]
        backdrop-blur-sm
        transition-all duration-300 ease-out
        ${bgClass}
        ${isVisible && !isLeaving ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'}
      `}
      style={{
        backgroundColor: 'var(--card)',
      }}
    >
      {icon}
      <p className="flex-1 text-sm font-medium">{toast.message}</p>
      <button
        onClick={onClose}
        className="p-1 rounded hover:bg-muted/50 transition-colors text-muted-foreground"
      >
        <X size={16} />
      </button>
    </div>
  )
}
