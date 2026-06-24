import React, { useState, useRef, useEffect } from 'react'
import { BaseNodeComponent } from '../base/BaseNodeComponent'
import type { TextNodeProps, NodePort, PortDataType } from '../../../../shared/types/canvas-node'

interface TextNodeComponentProps {
  shape: {
    props: TextNodeProps
    id: string
    x: number
    y: number
  }
  isSelected: boolean
  isEditing: boolean
  onStartEditing: () => void
  onFinishEditing: (positivePrompt: string, negativePrompt: string) => void
  onPortMouseDown?: (port: NodePort, isOutput: boolean, e: React.MouseEvent) => void
  onPortMouseEnter?: (port: NodePort, isOutput: boolean) => void
  onPortMouseLeave?: () => void
  isConnecting?: boolean
  connectingPortType?: PortDataType | null
  isPromptDragOver?: boolean
}

export const TextNodeComponent: React.FC<TextNodeComponentProps> = ({
  shape,
  isSelected,
  isEditing,
  onStartEditing,
  onFinishEditing,
  onPortMouseDown,
  onPortMouseEnter,
  onPortMouseLeave,
  isConnecting,
  connectingPortType,
  isPromptDragOver,
}) => {
  const { positivePrompt, negativePrompt } = shape.props.config
  const [localPositive, setLocalPositive] = useState(positivePrompt)
  const [localNegative, setLocalNegative] = useState(negativePrompt)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus()
      textareaRef.current.select()
    }
  }, [isEditing])

  useEffect(() => {
    setLocalPositive(positivePrompt)
    setLocalNegative(negativePrompt)
  }, [positivePrompt, negativePrompt])

  const handleBlur = () => {
    onFinishEditing(localPositive, localNegative)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setLocalPositive(positivePrompt)
      setLocalNegative(negativePrompt)
      onFinishEditing(positivePrompt, negativePrompt)
    }
  }

  const positiveWordCount = positivePrompt.trim() ? positivePrompt.trim().split(/\s+/).length : 0
  const negativeWordCount = negativePrompt.trim() ? negativePrompt.trim().split(/\s+/).length : 0

  return (
    <BaseNodeComponent
      shape={shape}
      isSelected={isSelected}
      onDoubleClick={onStartEditing}
      onPortMouseDown={onPortMouseDown}
      onPortMouseEnter={onPortMouseEnter}
      onPortMouseLeave={onPortMouseLeave}
      isConnecting={isConnecting}
      connectingPortType={connectingPortType}
      isPromptDragOver={isPromptDragOver}
    >
      <div className="w-full h-full p-3 flex flex-col gap-2 overflow-hidden">
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-green-400/80">正面提示词</span>
            <span className="text-[10px] text-white/40">{positiveWordCount} 词</span>
          </div>
          {isEditing ? (
            <textarea
              ref={textareaRef}
              value={localPositive}
              onChange={(e) => setLocalPositive(e.target.value)}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              className="flex-1 w-full resize-none bg-[#0f0f1a] border border-white/10 rounded-md p-2 text-xs text-white/80 focus:outline-none focus:border-blue-500/50"
              placeholder="输入正面提示词..."
              style={{ pointerEvents: 'all' }}
            />
          ) : (
            <div className="flex-1 overflow-y-auto text-xs text-white/70 leading-relaxed">
              {positivePrompt || <span className="text-white/30 italic">双击编辑正面提示词...</span>}
            </div>
          )}
        </div>

        <div className="flex flex-col overflow-hidden">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-red-400/80">负面提示词</span>
            <span className="text-[10px] text-white/40">{negativeWordCount} 词</span>
          </div>
          {isEditing ? (
            <textarea
              value={localNegative}
              onChange={(e) => setLocalNegative(e.target.value)}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              className="w-full h-16 resize-none bg-[#0f0f1a] border border-white/10 rounded-md p-2 text-xs text-white/80 focus:outline-none focus:border-blue-500/50"
              placeholder="输入负面提示词..."
              style={{ pointerEvents: 'all' }}
            />
          ) : (
            <div className="h-16 overflow-y-auto text-xs text-white/50 leading-relaxed">
              {negativePrompt || <span className="text-white/30 italic">双击编辑负面提示词...</span>}
            </div>
          )}
        </div>
      </div>
    </BaseNodeComponent>
  )
}
