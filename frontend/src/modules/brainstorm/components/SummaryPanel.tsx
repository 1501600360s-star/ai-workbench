import { Check, ChevronRight, ChevronLeft, FileText, Sparkles } from 'lucide-react'
import type { WorkflowStep } from '../../../shared/types/screenwriting'

interface SummaryPanelProps {
  step: WorkflowStep | null
  onNextStep: () => void
  onPrevStep: () => void
  isLastStep: boolean
  isFirstStep: boolean
  isLoading: boolean
}

export default function SummaryPanel({
  step, onNextStep, onPrevStep, isLastStep, isFirstStep, isLoading }: SummaryPanelProps) {
  if (!step) return null

  const isCompleted = step.status === 'completed'
  const isCurrent = step.status === 'current'

  return (
    <div className="flex flex-col h-full bg-card border-l border-border">
      <div className="p-5 border-b border-border">
        <div className="flex items-center gap-3 mb-3">
          <div
            className={`
              w-10 h-10 rounded-xl flex items-center justify-center
              ${isCompleted
                ? 'bg-green-600 text-white'
                : isCurrent
                ? 'bg-gradient-to-br from-orange-500 to-red-600 text-white'
                : 'bg-muted text-muted-foreground'
              }
            `}
          >
            {isCompleted ? <Check size={20} /> : <FileText size={20} />}
          </div>
          <div>
            <h3 className="font-semibold text-lg">{step.name}</h3>
            <p className="text-xs text-muted-foreground">第 {step.id + 1} / 8 步</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`
              px-2.5 py-0.5 rounded-full text-xs font-medium
              ${isCompleted
                ? 'bg-green-500/20 text-green-400'
                : isCurrent
                ? 'bg-orange-500/20 text-orange-400'
                : 'bg-muted text-muted-foreground'
              }
            `}
          >
            {isCompleted ? '已完成' : isCurrent ? '进行中' : '未开始'}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="space-y-5">
          <div>
            <h4 className="text-sm font-medium mb-2 text-foreground">步骤说明</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {step.description}
            </p>
          </div>

          <div>
            <h4 className="text-sm font-medium mb-2 text-foreground flex items-center gap-2">
              <Sparkles size={14} className="text-orange-400" />
              步骤产出
            </h4>
            <div className="p-4 rounded-xl bg-background border border-border min-h-[120px]">
              {step.summary ? (
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {step.summary}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground/50 italic">
                  完成对话后，AI 将自动总结本步骤的产出摘要
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="p-5 border-t border-border space-y-3">
        <div className="flex gap-2">
          <button
            onClick={onPrevStep}
            disabled={isFirstStep || isLoading}
            className="flex-1 px-4 py-2.5 rounded-xl border border-border bg-background hover:bg-muted/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-1.5 text-sm font-medium"
          >
            <ChevronLeft size={16} />
            上一步
          </button>
          <button
            onClick={onNextStep}
            disabled={isLastStep || isLoading || !isCurrent}
            className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-1.5 text-sm font-medium"
          >
            {isLastStep ? '完成' : '通过'}
            <ChevronRight size={16} />
          </button>
        </div>

        {isCompleted && (
          <div className="text-center text-xs text-muted-foreground">
            <Check size={14} className="inline mr-1 text-green-400" />
            本步骤已完成，可点击进度条回顾
          </div>
        )}
      </div>
    </div>
  )
}
