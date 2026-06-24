import React, { useState, useRef, useEffect } from 'react'
import { Plus, Type, Image, Video, Film, Volume2, FileText, X } from 'lucide-react'
import type { Editor } from 'tldraw'
import { NodeStatus } from '../../../shared/types/canvas-node'

interface NodeTypeItem {
  type: string
  label: string
  icon: React.ReactNode
  description: string
}

const nodeTypes: NodeTypeItem[] = [
  {
    type: 'text-node',
    label: '文本节点',
    icon: <Type size={20} />,
    description: '存储和编辑提示词文本',
  },
  {
    type: 'image-node',
    label: '图片节点',
    icon: <Image size={20} />,
    description: 'AI 图像生成节点',
  },
  {
    type: 'video-node',
    label: '视频节点',
    icon: <Video size={20} />,
    description: 'AI 视频生成节点',
  },
  {
    type: 'audio-node',
    label: '音频节点',
    icon: <Volume2 size={20} />,
    description: 'AI 语音合成节点',
  },
  {
    type: 'script-generator-node',
    label: '脚本生成',
    icon: <FileText size={20} />,
    description: 'AI 视频脚本生成',
  },
  {
    type: 'storyboard-node',
    label: '分镜序列',
    icon: <Film size={20} />,
    description: '多格分镜故事板节点',
  },
]

interface AddNodeMenuProps {
  editor: Editor | null
}

export const AddNodeMenu: React.FC<AddNodeMenuProps> = ({ editor }) => {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const handleAddNode = (type: string) => {
    if (!editor) return

    const viewportCenter = editor.getViewportScreenCenter()
    const pageCenter = editor.screenToPage(viewportCenter)

    if (type === 'text-node') {
      editor.createShape({
        type: 'text-node' as any,
        x: pageCenter.x - 140,
        y: pageCenter.y - 140,
        props: {
          w: 280,
          h: 280,
          nodeId: crypto.randomUUID(),
          nodeType: 'text-node',
          title: '文本节点',
          status: NodeStatus.IDLE,
          config: {
            positivePrompt: '',
            negativePrompt: '',
            tags: [],
          },
          inputPorts: [
            { id: 'input-1', label: '文本输入', type: 'input', dataType: 'text' },
          ],
          outputPorts: [
            { id: 'output-1', label: '文本输出', type: 'output', dataType: 'text' },
          ],
        } as any,
      })
    } else if (type === 'image-node') {
      editor.createShape({
        type: 'image-node' as any,
        x: pageCenter.x - 150,
        y: pageCenter.y - 190,
        props: {
          w: 300,
          h: 380,
          nodeId: crypto.randomUUID(),
          nodeType: 'image-node',
          title: '图片节点',
          status: NodeStatus.IDLE,
          config: {
            providerId: 'openai_compatible',
            model: 'dall-e-3',
            positivePrompt: '',
            negativePrompt: '',
            width: 1024,
            height: 1024,
            steps: 30,
            cfgScale: 7,
            sampler: '',
            seed: -1,
            images: [],
            currentTaskId: '',
          },
          inputPorts: [
            { id: 'input-1', label: '提示词输入', type: 'input', dataType: 'text' },
            { id: 'input-2', label: '参考图输入', type: 'input', dataType: 'image' },
          ],
          outputPorts: [
            { id: 'output-1', label: '图片输出', type: 'output', dataType: 'image' },
          ],
        } as any,
      })
    } else if (type === 'video-node') {
      editor.createShape({
        type: 'video-node' as any,
        x: pageCenter.x - 160,
        y: pageCenter.y - 210,
        props: {
          w: 320,
          h: 420,
          nodeId: crypto.randomUUID(),
          nodeType: 'video-node',
          title: '视频节点',
          status: NodeStatus.IDLE,
          config: {
            providerId: 'openai_compatible',
            model: '',
            positivePrompt: '',
            negativePrompt: '',
            duration: 5,
            fps: 24,
            width: 720,
            height: 1280,
            seed: -1,
            referenceImageUrl: '',
            referenceImage2Url: '',
            motionScale: 1.0,
            videos: [],
            currentTaskId: '',
          },
          inputPorts: [
            { id: 'input-1', label: '提示词输入', type: 'input', dataType: 'text' },
            { id: 'input-2', label: '首图/参考图输入', type: 'input', dataType: 'image' },
            { id: 'input-3', label: '尾图输入', type: 'input', dataType: 'image' },
          ],
          outputPorts: [
            { id: 'output-1', label: '视频输出', type: 'output', dataType: 'video' },
          ],
        } as any,
      })
    } else if (type === 'audio-node') {
      editor.createShape({
        type: 'audio-node' as any,
        x: pageCenter.x - 140,
        y: pageCenter.y - 130,
        props: {
          w: 280,
          h: 260,
          nodeId: crypto.randomUUID(),
          nodeType: 'audio-node',
          title: '音频节点',
          status: NodeStatus.IDLE,
          config: {
            providerId: '',
            model: '',
            text: '',
            voiceType: '',
            duration: 5,
            audioUrl: '',
            currentTaskId: '',
          },
          inputPorts: [
            { id: 'input-1', label: '文本输入', type: 'input', dataType: 'text' },
          ],
          outputPorts: [
            { id: 'output-1', label: '音频输出', type: 'output', dataType: 'audio' },
          ],
        } as any,
      })
    } else if (type === 'script-generator-node') {
      editor.createShape({
        type: 'script-generator-node' as any,
        x: pageCenter.x - 150,
        y: pageCenter.y - 150,
        props: {
          w: 300,
          h: 300,
          nodeId: crypto.randomUUID(),
          nodeType: 'script-generator-node',
          title: '脚本生成',
          status: NodeStatus.IDLE,
          config: {
            creativeInput: '',
            style: '',
            length: 'short',
            generatedScript: '',
            currentTaskId: '',
          },
          inputPorts: [
            { id: 'input-1', label: '创意输入', type: 'input', dataType: 'text' },
          ],
          outputPorts: [
            { id: 'output-1', label: '脚本输出', type: 'output', dataType: 'text' },
          ],
        } as any,
      })
    } else if (type === 'storyboard-node') {
      const initialCells = Array.from({ length: 3 }, (_, i) => ({
        id: crypto.randomUUID(),
        index: i + 1,
        description: '',
        duration: 2,
        imageUrl: '',
        status: 'draft',
        referenceImage: '',
        cameraMovement: '',
        notes: '',
      }))
      const rows = Math.ceil((3 + 1) / 3)
      const nodeHeight = 40 + 40 + 12 * 2 + rows * 130 + (rows - 1) * 8

      editor.createShape({
        type: 'storyboard-node' as any,
        x: pageCenter.x - 360,
        y: pageCenter.y - nodeHeight / 2,
        props: {
          w: 720,
          h: nodeHeight,
          nodeId: crypto.randomUUID(),
          nodeType: 'storyboard-node',
          title: '分镜序列',
          status: NodeStatus.IDLE,
          config: {
            providerId: 'openai_compatible',
            model: 'dall-e-3',
            width: 1024,
            height: 576,
            styleReference: '',
            cells: initialCells,
            currentTaskId: '',
            batchProgress: 0,
          },
          inputPorts: [
            { id: 'input-1', label: '批量输入', type: 'input', dataType: 'any' },
          ],
          outputPorts: [
            { id: 'output-1', label: '分镜序列', type: 'output', dataType: 'image' },
          ],
        } as any,
      })
    }

    setIsOpen(false)
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gradient-to-r from-violet-500 to-purple-600 text-white text-sm hover:from-violet-600 hover:to-purple-700 transition-all shadow-lg shadow-violet-500/20"
      >
        <Plus size={16} />
        添加节点
      </button>

      {isOpen && (
        <div className="absolute bottom-full mb-2 left-0 w-72 rounded-xl border border-white/10 bg-[#1a1a2e] shadow-2xl overflow-hidden z-50 backdrop-blur-xl">
          <div className="p-3 border-b border-white/10 bg-gradient-to-r from-[#20203a] to-[#1a1a2e]">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-white/90">选择节点类型</span>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-all"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          <div className="p-2 max-h-80 overflow-y-auto">
            {nodeTypes.map((nodeType) => (
              <button
                key={nodeType.type}
                onClick={() => handleAddNode(nodeType.type)}
                className="w-full flex items-start gap-3 p-3 rounded-lg hover:bg-white/10 transition-all text-left group"
              >
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-500/20 to-purple-500/20 flex items-center justify-center text-violet-400 shrink-0 group-hover:from-violet-500/30 group-hover:to-purple-500/30 transition-all">
                  {nodeType.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-white/90 group-hover:text-white transition-colors">{nodeType.label}</div>
                  <div className="text-xs text-white/40 mt-0.5 group-hover:text-white/60 transition-colors">{nodeType.description}</div>
                </div>
              </button>
            ))}
          </div>

          <div className="p-2.5 border-t border-white/10 bg-white/5">
            <p className="text-xs text-white/30 text-center">
              拖拽提示词或素材到画布也可以创建节点
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
