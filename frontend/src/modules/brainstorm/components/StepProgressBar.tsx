import { Check, Flame, Hammer, Sparkles, Layers, Bone, Scissors, PenTool, Gem } from 'lucide-react'
import type { WorkflowStep } from '../../../shared/types/screenwriting'

interface StepProgressBarProps {
  steps: WorkflowStep[]
  currentStep: number
  onStepClick: (stepId: number) => void
}

const stepIcons = [Flame, Hammer, Sparkles, Layers, Bone, Scissors, PenTool, Gem]

export default function StepProgressBar({ steps, currentStep: _currentStep, onStepClick }: StepProgressBarProps) {
  if (steps.length === 0) return null

  return (
    <div className="w-full py-4 px-6 bg-card border-b border-border">
      <div className="flex items-center justify-between max-w-6xl mx-auto">
        {steps.map((step, index) => {
          const Icon = stepIcons[step.id] || Flame
          const isCompleted = step.status === 'completed'
          const isCurrent = step.status === 'current'
          const isPending = step.status === 'pending'
          const canClick = !isPending

          return (
            <div key={step.id} className="flex items-center flex-1 last:flex-none">
              <div
                className={`flex flex-col items-center cursor-pointer transition-all duration-300 ${
                  canClick ? 'hover:scale-105' : 'cursor-not-allowed opacity-60'
                }`}
                onClick={() => canClick && onStepClick(step.id)}
              >
                <div
                  className={`
                    w-12 h-12 rounded-full flex items-center justify-center mb-2 transition-all duration-300
                    ${isCurrent
                      ? 'bg-gradient-to-br from-orange-500 to-red-600 text-white shadow-lg shadow-orange-500/30 scale-110'
                      : isCompleted
                      ? 'bg-green-600 text-white'
                      : 'bg-muted text-muted-foreground'
                    }
                  `}
                >
                  {isCompleted ? <Check size={20} /> : <Icon size={20} />}
                </div>
                <span
                  className={`text-xs font-medium text-center max-w-[80px] ${
                    isCurrent ? 'text-orange-400' : isCompleted ? 'text-green-400' : 'text-muted-foreground'
                  }`}
                >
                  {step.name}
                </span>
              </div>

              {index < steps.length - 1 && (
                <div className="flex-1 mx-2 -mt-6">
                  <div className="h-0.5 bg-muted relative overflow-hidden">
                    <div
                      className={`absolute left-0 top-0 h-full transition-all duration-500 ${
                        isCompleted ? 'w-full bg-green-600' : 'w-0'
                      }`}
                    />
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
