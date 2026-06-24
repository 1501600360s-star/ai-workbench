import type { PromptItem } from '../types/prompt'
import type { TextNodeConfig, ImageNodeConfig } from '../types/canvas-node'
import { NodeStatus } from '../types/canvas-node'

export function createTextNodePropsFromPrompt(prompt: PromptItem) {
  const config: TextNodeConfig = {
    positivePrompt: prompt.positive_prompt,
    negativePrompt: prompt.negative_prompt,
    tags: [...prompt.tags],
  }

  return {
    w: 280,
    h: 280,
    nodeId: crypto.randomUUID(),
    nodeType: 'text-node',
    title: prompt.title,
    status: NodeStatus.IDLE,
    config,
    inputPorts: [
      { id: 'input-1', label: '文本输入', type: 'input', dataType: 'text' as const },
    ],
    outputPorts: [
      { id: 'output-1', label: '文本输出', type: 'output', dataType: 'text' as const },
    ],
  }
}

export function createImageNodePropsFromPrompt(prompt: PromptItem) {
  const modelPreset = prompt.model_preset || {}
  const config: ImageNodeConfig = {
    providerId: modelPreset.providerId || 'openai_compatible',
    model: modelPreset.model || 'dall-e-3',
    positivePrompt: prompt.positive_prompt,
    negativePrompt: prompt.negative_prompt,
    width: modelPreset.width || 1024,
    height: modelPreset.height || 1024,
    steps: modelPreset.steps || 30,
    cfgScale: modelPreset.cfgScale || 7,
    sampler: modelPreset.sampler || '',
    seed: modelPreset.seed ?? -1,
    images: [],
    currentTaskId: '',
  }

  return {
    w: 300,
    h: 380,
    nodeId: crypto.randomUUID(),
    nodeType: 'image-node',
    title: prompt.title,
    status: NodeStatus.IDLE,
    config,
    inputPorts: [
      { id: 'input-1', label: '提示词输入', type: 'input', dataType: 'text' as const },
      { id: 'input-2', label: '参考图输入', type: 'input', dataType: 'image' as const },
    ],
    outputPorts: [
      { id: 'output-1', label: '图片输出', type: 'output', dataType: 'image' as const },
    ],
  }
}

export function updateTextNodeWithPrompt(currentConfig: TextNodeConfig, prompt: PromptItem): TextNodeConfig {
  return {
    ...currentConfig,
    positivePrompt: prompt.positive_prompt,
    negativePrompt: prompt.negative_prompt,
    tags: [...prompt.tags],
  }
}

export function updateImageNodeWithPrompt(currentConfig: ImageNodeConfig, prompt: PromptItem): ImageNodeConfig {
  const modelPreset = prompt.model_preset || {}
  return {
    ...currentConfig,
    positivePrompt: prompt.positive_prompt,
    negativePrompt: prompt.negative_prompt,
    providerId: modelPreset.providerId || currentConfig.providerId,
    model: modelPreset.model || currentConfig.model,
    width: modelPreset.width || currentConfig.width,
    height: modelPreset.height || currentConfig.height,
    steps: modelPreset.steps || currentConfig.steps,
    cfgScale: modelPreset.cfgScale || currentConfig.cfgScale,
    sampler: modelPreset.sampler || currentConfig.sampler,
    seed: modelPreset.seed ?? currentConfig.seed,
  }
}

export function createPromptFromNode(
  nodeType: 'text-node' | 'image-node',
  title: string,
  config: TextNodeConfig | ImageNodeConfig
) {
  const positivePrompt = 'positivePrompt' in config ? config.positivePrompt : ''
  const negativePrompt = 'negativePrompt' in config ? config.negativePrompt : ''
  const tags = 'tags' in config ? config.tags : []

  let model_preset: Record<string, any> = {}
  let image_url = ''
  if (nodeType === 'image-node') {
    const imgConfig = config as ImageNodeConfig
    model_preset = {
      providerId: imgConfig.providerId,
      model: imgConfig.model,
      width: imgConfig.width,
      height: imgConfig.height,
      steps: imgConfig.steps,
      cfgScale: imgConfig.cfgScale,
      sampler: imgConfig.sampler,
      seed: imgConfig.seed,
    }
    // 从已生成的图片中提取第一张作为参考图
    if (imgConfig.images && imgConfig.images.length > 0) {
      image_url = imgConfig.images[0]
    }
  }

  return {
    title,
    positive_prompt: positivePrompt,
    negative_prompt: negativePrompt,
    tags,
    model_preset,
    description: '',
    image_url,
    is_favorite: false,
  }
}
