export enum NodeStatus {
  IDLE = 'idle',
  RUNNING = 'running',
  SUCCESS = 'success',
  ERROR = 'error',
}

export type PortDataType = 'text' | 'image' | 'video' | 'audio' | 'any'

export interface NodePort {
  id: string
  label: string
  type: 'input' | 'output'
  dataType: PortDataType
}

export interface BaseNodeProps {
  nodeId: string
  nodeType: string
  title: string
  status: NodeStatus
  config: Record<string, any>
  inputPorts: NodePort[]
  outputPorts: NodePort[]
}

export interface ConnectionData {
  id: string
  fromNodeId: string
  fromPort: string
  toNodeId: string
  toPort: string
  type: PortDataType
}

export interface TextNodeConfig {
  positivePrompt: string
  negativePrompt: string
  tags: string[]
}

export interface TextNodeProps extends BaseNodeProps {
  nodeType: 'text-node'
  config: TextNodeConfig
}

export interface ImageNodeConfig {
  providerId: string
  model: string
  positivePrompt: string
  negativePrompt: string
  width: number
  height: number
  steps: number
  cfgScale: number
  sampler: string
  seed: number
  images: string[]
  currentTaskId: string
}

export interface ImageNodeProps extends BaseNodeProps {
  nodeType: 'image-node'
  config: ImageNodeConfig
}

export interface VideoNodeConfig {
  providerId: string
  model: string
  positivePrompt: string
  negativePrompt: string
  duration: number
  fps: number
  width: number
  height: number
  seed: number
  referenceImageUrl: string
  referenceImage2Url: string
  motionScale: number
  videos: string[]
  currentTaskId: string
}

export interface VideoNodeProps extends BaseNodeProps {
  nodeType: 'video-node'
  config: VideoNodeConfig
}

export type StoryboardCellStatus = 'draft' | 'generating' | 'success' | 'error'

export interface StoryboardCell {
  id: string
  index: number
  description: string
  duration: number
  imageUrl: string
  status: StoryboardCellStatus
  referenceImage: string
  cameraMovement: string
  notes: string
}

export interface StoryboardNodeConfig {
  providerId: string
  model: string
  width: number
  height: number
  styleReference: string
  cells: StoryboardCell[]
  currentTaskId: string
  batchProgress: number
}

export interface StoryboardNodeProps extends BaseNodeProps {
  nodeType: 'storyboard-node'
  config: StoryboardNodeConfig
}

export interface AudioNodeConfig {
  providerId: string
  model: string
  text: string
  voiceType: string
  duration: number
  audioUrl: string
  currentTaskId: string
}

export interface AudioNodeProps extends BaseNodeProps {
  nodeType: 'audio-node'
  config: AudioNodeConfig
}

export interface ScriptGeneratorNodeConfig {
  creativeInput: string
  style: string
  length: 'short' | 'medium' | 'long'
  generatedScript: string
  currentTaskId: string
}

export interface ScriptGeneratorNodeProps extends BaseNodeProps {
  nodeType: 'script-generator-node'
  config: ScriptGeneratorNodeConfig
}

export type NodeShapeProps = BaseNodeProps | TextNodeProps | ImageNodeProps | VideoNodeProps | StoryboardNodeProps | AudioNodeProps | ScriptGeneratorNodeProps
