import React from 'react'
import type { SelectedNodeShape } from '../../../../shared/store/canvasStore'
import { TextNodeConfig } from './TextNodeConfig'
import { ImageNodeConfig } from './ImageNodeConfig'
import { VideoNodeConfig } from './VideoNodeConfig'
import { StoryboardNodeConfig } from './StoryboardNodeConfig'
import { AudioNodeConfig } from './AudioNodeConfig'
import { ScriptGeneratorNodeConfig } from './ScriptGeneratorNodeConfig'
import { ConnectionConfig } from './ConnectionConfig'
import type { ConnectionData } from '../../../../shared/types/canvas-node'

export interface NodeConfigPanelProps {
  nodeData: SelectedNodeShape
}

export interface ConnectionConfigPanelProps {
  connection: ConnectionData
}

const nodeConfigMap: Record<string, React.FC<NodeConfigPanelProps>> = {
  'text-node': TextNodeConfig,
  'image-node': ImageNodeConfig,
  'video-node': VideoNodeConfig,
  'storyboard-node': StoryboardNodeConfig,
  'audio-node': AudioNodeConfig,
  'script-generator-node': ScriptGeneratorNodeConfig,
}

export const NodeConfigPanel: React.FC<NodeConfigPanelProps> = ({ nodeData }) => {
  const ConfigComponent = nodeConfigMap[nodeData.nodeType]

  if (!ConfigComponent) {
    return (
      <div className="p-4 rounded-lg border border-border bg-muted/30 text-center">
        <p className="text-sm text-muted-foreground">
          暂不支持该节点类型的配置: {nodeData.nodeType}
        </p>
      </div>
    )
  }

  return <ConfigComponent nodeData={nodeData} />
}

export { ConnectionConfig }

export default NodeConfigPanel
