import React, { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'

export interface NodeConfigSectionProps {
  title: string
  description?: string
  children: React.ReactNode
  defaultCollapsed?: boolean
  icon?: React.ReactNode
  action?: React.ReactNode
}

export const NodeConfigSection: React.FC<NodeConfigSectionProps> = ({
  title,
  description,
  children,
  defaultCollapsed = false,
  icon,
  action,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed)

  return (
    <div className="rounded-lg border border-border bg-muted/30 overflow-hidden">
      <button
        type="button"
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-muted/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          {icon && <span className="text-muted-foreground">{icon}</span>}
          <span className="text-sm font-medium text-foreground">{title}</span>
        </div>
        <div className="flex items-center gap-2">
          {action && (
            <div onClick={(e) => e.stopPropagation()}>
              {action}
            </div>
          )}
          {isCollapsed ? (
            <ChevronDown size={14} className="text-muted-foreground" />
          ) : (
            <ChevronUp size={14} className="text-muted-foreground" />
          )}
        </div>
      </button>

      {!isCollapsed && (
        <div className="px-3 pb-3 pt-1 space-y-3">
          {description && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}
          {children}
        </div>
      )}
    </div>
  )
}

export default NodeConfigSection
