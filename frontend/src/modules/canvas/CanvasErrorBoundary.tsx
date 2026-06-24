import { Component, ReactNode, ErrorInfo } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import canvasApi from '../../shared/services/canvasApi'

interface CanvasErrorBoundaryProps {
  /** 当前项目 ID，用于重置画布时清空后端数据 */
  projectId: string | null
  children: ReactNode
}

interface CanvasErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

/**
 * 画布错误边界组件。
 * 当 tldraw 渲染抛出异常时，显示错误提示和"重置画布"按钮。
 * 点击"重置画布"会清空项目画布数据并刷新页面。
 */
export default class CanvasErrorBoundary extends Component<
  CanvasErrorBoundaryProps,
  CanvasErrorBoundaryState
> {
  constructor(props: CanvasErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): CanvasErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('画布渲染异常:', error, errorInfo)
  }

  handleReset = async (): Promise<void> => {
    const { projectId } = this.props
    // 清空后端项目画布数据
    if (projectId) {
      try {
        await canvasApi.saveCanvas(projectId, {} as any)
      } catch (err) {
        console.error('重置画布数据失败:', err)
      }
    }
    // 刷新页面以重新加载画布
    window.location.reload()
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="absolute inset-0 flex items-center justify-center bg-background z-20">
          <div className="text-center max-w-md px-6">
            <div className="w-16 h-16 rounded-2xl bg-destructive/10 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={32} className="text-destructive" />
            </div>
            <h2 className="text-lg font-semibold mb-2">画布渲染失败</h2>
            <p className="text-sm text-muted-foreground mb-4">
              画布数据异常导致渲染失败，可以尝试重置画布以恢复使用。重置将清空当前画布的所有内容。
            </p>
            {this.state.error && (
              <pre className="text-xs text-muted-foreground bg-muted p-2 rounded-md mb-4 overflow-auto max-h-32 text-left">
                {this.state.error.message}
              </pre>
            )}
            <button
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm hover:opacity-90 transition-opacity"
            >
              <RotateCcw size={14} />
              重置画布
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
