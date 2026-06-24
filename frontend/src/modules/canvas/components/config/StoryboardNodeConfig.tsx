import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Film, Plus, Play, Loader2, Trash2, ChevronUp, ChevronDown, Download, Copy, Info } from 'lucide-react'
import { useCanvasStore, type SelectedNodeShape } from '../../../../shared/store/canvasStore'
import { NodeStatus } from '../../../../shared/types/canvas-node'
import type { StoryboardCell } from '../../../../shared/types/canvas-node'
import { NodeConfigHeader } from './NodeConfigHeader'
import { NodeConfigSection } from './NodeConfigSection'
import { useProviderStore } from '../../../../shared/store/providerStore'
import { submitImageTask, pollTaskStatus } from '../../../../shared/services/taskApi'

interface StoryboardNodeConfigProps {
  nodeData: SelectedNodeShape
}

const sizePresets = [
  { label: '16:9 横屏 (1024x576)', width: 1024, height: 576 },
  { label: '9:16 竖屏 (576x1024)', width: 576, height: 1024 },
  { label: '1:1 方形 (768x768)', width: 768, height: 768 },
  { label: '4:3 (1024x768)', width: 1024, height: 768 },
  { label: '3:4 (768x1024)', width: 768, height: 1024 },
]

const calculateNodeHeight = (cellCount: number): number => {
  const rows = Math.ceil((cellCount + 1) / 3)
  const headerHeight = 40
  const footerHeight = 40
  const cellHeight = 130
  const gap = 8
  const padding = 12
  return headerHeight + footerHeight + padding * 2 + rows * cellHeight + (rows - 1) * gap
}

export const StoryboardNodeConfig: React.FC<StoryboardNodeConfigProps> = ({ nodeData }) => {
  const editor = useCanvasStore((state) => state.editor)
  const { providers, fetchProviders, models, fetchModels, selectedProviderId } = useProviderStore()
  const [formValues, setFormValues] = useState<Record<string, any>>({})
  const [isBatchGenerating, setIsBatchGenerating] = useState(false)
  const [batchProgress, setBatchProgress] = useState(0)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isInitializedRef = useRef(false)

  useEffect(() => {
    fetchProviders()
  }, [fetchProviders])

  useEffect(() => {
    if (selectedProviderId) {
      fetchModels(selectedProviderId)
    }
  }, [selectedProviderId, fetchModels])

  const imageModels = useMemo(() => {
    return models.filter((m) => m.type === 'image')
  }, [models])

  useEffect(() => {
    setFormValues({
      title: nodeData.title,
      status: nodeData.status,
      providerId: nodeData.config.providerId || 'openai_compatible',
      model: nodeData.config.model || 'dall-e-3',
      width: nodeData.config.width || 1024,
      height: nodeData.config.height || 576,
      styleReference: nodeData.config.styleReference || '',
      cells: nodeData.config.cells || [],
    })
    isInitializedRef.current = true
  }, [nodeData])

  const updateShapeProps = useCallback((updates: Record<string, any>) => {
    if (!editor) return
    const shapeId = nodeData.shapeId
    const shape = editor.getShape(shapeId as any)
    if (!shape) return

    editor.updateShape({
      id: shapeId as any,
      type: 'storyboard-node' as any,
      props: {
        ...(shape as any).props,
        ...updates,
      },
    } as any)
  }, [editor, nodeData.shapeId])

  const updateConfig = useCallback((configUpdates: Record<string, any>) => {
    if (!editor) return
    const shapeId = nodeData.shapeId
    const shape = editor.getShape(shapeId as any)
    if (!shape) return
    const currentProps = (shape as any).props
    editor.updateShape({
      id: shapeId as any,
      type: 'storyboard-node' as any,
      props: {
        ...currentProps,
        config: {
          ...currentProps.config,
          ...configUpdates,
        },
      },
    } as any)
  }, [editor, nodeData.shapeId])

  const updateCells = useCallback((newCells: StoryboardCell[]) => {
    if (!editor) return
    const shapeId = nodeData.shapeId
    const shape = editor.getShape(shapeId as any)
    if (!shape) return
    const currentProps = (shape as any).props
    const newHeight = calculateNodeHeight(newCells.length)
    editor.updateShape({
      id: shapeId as any,
      type: 'storyboard-node' as any,
      props: {
        ...currentProps,
        h: newHeight,
        config: {
          ...currentProps.config,
          cells: newCells,
        },
      },
    } as any)
    setFormValues((prev) => ({ ...prev, cells: newCells }))
  }, [editor, nodeData.shapeId])

  const handleFieldChange = useCallback((name: string, value: any) => {
    if (!isInitializedRef.current) return

    setFormValues((prev) => ({ ...prev, [name]: value }))

    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    debounceRef.current = setTimeout(() => {
      const topLevelFields = ['title', 'status']
      if (topLevelFields.includes(name)) {
        updateShapeProps({ [name]: value })
      } else {
        updateConfig({ [name]: value })
      }
    }, 300)
  }, [updateShapeProps, updateConfig])

  const handleSizePresetChange = useCallback((width: number, height: number) => {
    handleFieldChange('width', width)
    handleFieldChange('height', height)
  }, [handleFieldChange])

  const handleAddCell = useCallback(() => {
    const cells = formValues.cells || []
    const newCell: StoryboardCell = {
      id: crypto.randomUUID(),
      index: cells.length + 1,
      description: '',
      duration: 2,
      imageUrl: '',
      status: 'draft',
      referenceImage: '',
      cameraMovement: '',
      notes: '',
    }
    updateCells([...cells, newCell])
  }, [formValues.cells, updateCells])

  const handleDeleteCell = useCallback((cellId: string) => {
    const cells = formValues.cells || []
    const newCells = cells
      .filter((cell: StoryboardCell) => cell.id !== cellId)
      .map((cell: StoryboardCell, idx: number) => ({ ...cell, index: idx + 1 }))
    updateCells(newCells)
  }, [formValues.cells, updateCells])

  const handleMoveCell = useCallback((cellId: string, direction: 'up' | 'down') => {
    const cells = formValues.cells || []
    const idx = cells.findIndex((c: StoryboardCell) => c.id === cellId)
    if (idx === -1) return
    if (direction === 'up' && idx === 0) return
    if (direction === 'down' && idx === cells.length - 1) return

    const newCells = [...cells]
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1
    ;[newCells[idx], newCells[targetIdx]] = [newCells[targetIdx], newCells[idx]]
    newCells.forEach((cell, i) => {
      cell.index = i + 1
    })
    updateCells(newCells)
  }, [formValues.cells, updateCells])

  const handleCellFieldChange = useCallback((cellId: string, field: keyof StoryboardCell, value: any) => {
    const cells = formValues.cells || []
    const newCells = cells.map((cell: StoryboardCell) =>
      cell.id === cellId ? { ...cell, [field]: value } : cell
    )
    setFormValues((prev) => ({ ...prev, cells: newCells }))

    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }
    debounceRef.current = setTimeout(() => {
      updateCells(newCells)
    }, 300)
  }, [formValues.cells, updateCells])

  const handleBatchGenerate = useCallback(async () => {
    if (isBatchGenerating) return
    const cells = formValues.cells || []
    const draftCells = cells.filter((c: StoryboardCell) => c.status === 'draft' || c.status === 'error')
    if (draftCells.length === 0) return

    setIsBatchGenerating(true)
    setBatchProgress(0)
    updateShapeProps({ status: NodeStatus.RUNNING })

    let successCount = 0
    let errorCount = 0
    const updatedCells = [...cells]

    for (let i = 0; i < draftCells.length; i++) {
      const cell = draftCells[i]
      if (!cell.description.trim()) {
        errorCount++
        continue
      }

      const cellIdx = updatedCells.findIndex((c) => c.id === cell.id)
      if (cellIdx !== -1) {
        updatedCells[cellIdx] = { ...updatedCells[cellIdx], status: 'generating' }
        updateCells([...updatedCells])
      }
      setBatchProgress(Math.round(((i + 0.3) / draftCells.length) * 100))

      try {
        const fullPrompt = formValues.styleReference
          ? `${formValues.styleReference}, ${cell.description}`
          : cell.description

        const result = await submitImageTask({
          provider_id: formValues.providerId,
          model: formValues.model,
          prompt: fullPrompt,
          width: formValues.width,
          height: formValues.height,
          seed: -1,
          n: 1,
        })

        const taskStatus = await pollTaskStatus(
          result.task_id,
          () => {},
          2000,
          300000
        )

        if (taskStatus.status === 'success' && taskStatus.result.images) {
          if (cellIdx !== -1) {
            updatedCells[cellIdx] = {
              ...updatedCells[cellIdx],
              status: 'success',
              imageUrl: taskStatus.result.images[0],
            }
            updateCells([...updatedCells])
          }
          successCount++
        } else {
          if (cellIdx !== -1) {
            updatedCells[cellIdx] = { ...updatedCells[cellIdx], status: 'error' }
            updateCells([...updatedCells])
          }
          errorCount++
        }
      } catch {
        if (cellIdx !== -1) {
          updatedCells[cellIdx] = { ...updatedCells[cellIdx], status: 'error' }
          updateCells([...updatedCells])
        }
        errorCount++
      }

      setBatchProgress(Math.round(((i + 1) / draftCells.length) * 100))
    }

    setIsBatchGenerating(false)
    if (errorCount > 0) {
      updateShapeProps({ status: NodeStatus.ERROR })
    } else if (successCount > 0) {
      updateShapeProps({ status: NodeStatus.SUCCESS })
    } else {
      updateShapeProps({ status: NodeStatus.IDLE })
    }
  }, [isBatchGenerating, formValues, updateShapeProps, updateCells])

  const handleExportJson = useCallback(() => {
    const cells = formValues.cells || []
    const exportData = {
      title: formValues.title,
      provider: formValues.providerId,
      model: formValues.model,
      width: formValues.width,
      height: formValues.height,
      styleReference: formValues.styleReference,
      cells: cells.map((c: StoryboardCell) => ({
        index: c.index,
        description: c.description,
        duration: c.duration,
        imageUrl: c.imageUrl,
        status: c.status,
        cameraMovement: c.cameraMovement,
        notes: c.notes,
      })),
      totalDuration: cells.reduce((sum: number, c: StoryboardCell) => sum + c.duration, 0),
    }

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${formValues.title || 'storyboard'}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }, [formValues])

  const handleExportImages = useCallback(() => {
    const cells = formValues.cells || []
    const successCells = cells.filter((c: StoryboardCell) => c.status === 'success' && c.imageUrl)
    successCells.forEach((cell: StoryboardCell, idx: number) => {
      setTimeout(() => {
        const link = document.createElement('a')
        link.href = cell.imageUrl
        link.download = `shot_${String(cell.index).padStart(3, '0')}.png`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
      }, idx * 300)
    })
  }, [formValues])

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }
    }
  }, [])

  const cells = formValues.cells || []
  const totalDuration = cells.reduce((sum: number, c: StoryboardCell) => sum + c.duration, 0)
  const draftCount = cells.filter((c: StoryboardCell) => c.status === 'draft').length
  const successCount = cells.filter((c: StoryboardCell) => c.status === 'success').length
  const errorCount = cells.filter((c: StoryboardCell) => c.status === 'error').length
  const generatingCount = cells.filter((c: StoryboardCell) => c.status === 'generating').length

  const statusOptions = [
    { value: NodeStatus.IDLE, label: '空闲', color: 'text-gray-400' },
    { value: NodeStatus.RUNNING, label: '运行中', color: 'text-blue-400' },
    { value: NodeStatus.SUCCESS, label: '成功', color: 'text-green-400' },
    { value: NodeStatus.ERROR, label: '错误', color: 'text-red-400' },
  ]

  return (
    <div className="space-y-4">
      <NodeConfigHeader
        icon={<Film size={18} />}
        iconBg="from-violet-500/20 to-purple-500/20"
        title="分镜序列节点"
        nodeId={nodeData.nodeId}
        status={nodeData.status as NodeStatus}
      />

      <div className="space-y-3">
        <button
          onClick={handleBatchGenerate}
          disabled={isBatchGenerating || draftCount + errorCount === 0}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-violet-500 to-purple-500 text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-violet-500/20"
        >
          {isBatchGenerating ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              批量生成中 {batchProgress}%
            </>
          ) : (
            <>
              <Play size={18} />
              批量生成
            </>
          )}
        </button>
        {isBatchGenerating && (
          <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-500 to-purple-500 rounded-full transition-all duration-300"
              style={{ width: `${batchProgress}%` }}
            />
          </div>
        )}
        <div className="flex items-center justify-around text-xs">
          <div className="text-center">
            <div className="text-lg font-semibold text-white">{cells.length}</div>
            <div className="text-muted-foreground">总数</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-green-400">{successCount}</div>
            <div className="text-muted-foreground">已完成</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-blue-400">{generatingCount}</div>
            <div className="text-muted-foreground">生成中</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-white/50">{draftCount}</div>
            <div className="text-muted-foreground">草稿</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-red-400">{errorCount}</div>
            <div className="text-muted-foreground">失败</div>
          </div>
        </div>
      </div>

      <NodeConfigSection
        title="基本信息"
        description="节点的基础配置"
      >
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">节点标题</label>
            <input
              type="text"
              value={formValues.title || ''}
              onChange={(e) => handleFieldChange('title', e.target.value)}
              placeholder="输入节点标题..."
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">节点状态</label>
            <select
              value={formValues.status || ''}
              onChange={(e) => handleFieldChange('status', e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50"
            >
              {statusOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">总时长</span>
            <span className="text-foreground font-medium">{totalDuration} 秒</span>
          </div>
        </div>
      </NodeConfigSection>

      <NodeConfigSection
        title="批量生成设置"
        description="统一设置生成参数"
      >
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">提供商</label>
            <select
              value={formValues.providerId || ''}
              onChange={(e) => handleFieldChange('providerId', e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50"
            >
              {providers.map((p) => (
                <option key={p.provider_id} value={p.provider_id}>{p.provider_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">模型</label>
            <select
              value={formValues.model || ''}
              onChange={(e) => handleFieldChange('model', e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50"
            >
              <option value="">选择模型...</option>
              {imageModels.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-2 block">尺寸预设</label>
            <div className="grid grid-cols-2 gap-1.5">
              {sizePresets.map((preset, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSizePresetChange(preset.width, preset.height)}
                  className={`px-2 py-1.5 rounded text-xs transition-colors ${
                    formValues.width === preset.width && formValues.height === preset.height
                      ? 'bg-violet-500/20 text-violet-400 border border-violet-500/50'
                      : 'bg-background text-muted-foreground border border-border hover:border-violet-500/30'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">宽度</label>
              <input
                type="number"
                value={formValues.width || 1024}
                onChange={(e) => handleFieldChange('width', parseInt(e.target.value) || 1024)}
                min={256}
                max={2048}
                className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">高度</label>
              <input
                type="number"
                value={formValues.height || 576}
                onChange={(e) => handleFieldChange('height', parseInt(e.target.value) || 576)}
                min={256}
                max={2048}
                className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">风格参考（整体风格描述）</label>
            <textarea
              value={formValues.styleReference || ''}
              onChange={(e) => handleFieldChange('styleReference', e.target.value)}
              placeholder="描述整体画面风格，如：赛博朋克风格，霓虹灯光，电影级画质..."
              rows={3}
              className="w-full px-3 py-2 rounded-md bg-background border border-border text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50 resize-none"
            />
          </div>
        </div>
      </NodeConfigSection>

      <NodeConfigSection
        title="格子列表管理"
        description={`共 ${cells.length} 个格子`}
        action={
          <button
            onClick={handleAddCell}
            className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-violet-500/20 text-violet-400 hover:bg-violet-500/30 transition-colors"
          >
            <Plus size={12} />
            添加
          </button>
        }
      >
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {cells.map((cell: StoryboardCell, idx: number) => (
            <div
              key={cell.id}
              className="p-2 rounded-lg bg-background border border-border space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded bg-violet-500/20 text-violet-400 text-xs font-mono flex items-center justify-center">
                    #{cell.index}
                  </span>
                  <span className={`text-xs px-1.5 py-0.5 rounded ${
                    cell.status === 'success' ? 'bg-green-500/20 text-green-400' :
                    cell.status === 'generating' ? 'bg-blue-500/20 text-blue-400' :
                    cell.status === 'error' ? 'bg-red-500/20 text-red-400' :
                    'bg-gray-500/20 text-gray-400'
                  }`}>
                    {cell.status === 'draft' ? '草稿' :
                     cell.status === 'generating' ? '生成中' :
                     cell.status === 'success' ? '已完成' : '失败'}
                  </span>
                </div>
                <div className="flex items-center gap-0.5">
                  <button
                    onClick={() => handleMoveCell(cell.id, 'up')}
                    disabled={idx === 0}
                    className="p-1 rounded hover:bg-white/10 text-white/50 hover:text-white/80 transition-colors disabled:opacity-30"
                  >
                    <ChevronUp size={12} />
                  </button>
                  <button
                    onClick={() => handleMoveCell(cell.id, 'down')}
                    disabled={idx === cells.length - 1}
                    className="p-1 rounded hover:bg-white/10 text-white/50 hover:text-white/80 transition-colors disabled:opacity-30"
                  >
                    <ChevronDown size={12} />
                  </button>
                  <button
                    onClick={() => handleDeleteCell(cell.id)}
                    className="p-1 rounded hover:bg-red-500/20 text-white/50 hover:text-red-400 transition-colors"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
              <div>
                <textarea
                  value={cell.description}
                  onChange={(e) => handleCellFieldChange(cell.id, 'description', e.target.value)}
                  placeholder="镜头描述..."
                  rows={2}
                  className="w-full px-2 py-1.5 rounded text-xs bg-muted/50 border border-border focus:outline-none focus:ring-1 focus:ring-violet-500/50 resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-muted-foreground mb-0.5 block">时长(s)</label>
                  <input
                    type="number"
                    value={cell.duration}
                    onChange={(e) => handleCellFieldChange(cell.id, 'duration', parseFloat(e.target.value) || 0)}
                    min={0.5}
                    step={0.5}
                    className="w-full px-2 py-1 rounded text-xs bg-muted/50 border border-border focus:outline-none focus:ring-1 focus:ring-violet-500/50"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground mb-0.5 block">参考图URL</label>
                  <input
                    type="text"
                    value={cell.referenceImage}
                    onChange={(e) => handleCellFieldChange(cell.id, 'referenceImage', e.target.value)}
                    placeholder="可选"
                    className="w-full px-2 py-1 rounded text-xs bg-muted/50 border border-border focus:outline-none focus:ring-1 focus:ring-violet-500/50"
                  />
                </div>
              </div>
              {cell.imageUrl && (
                <div className="relative aspect-video rounded overflow-hidden">
                  <img
                    src={cell.imageUrl}
                    alt={`Shot ${cell.index}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </NodeConfigSection>

      <NodeConfigSection
        title="导出选项"
        description="导出分镜数据"
      >
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={handleExportJson}
            className="flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-background border border-border text-sm hover:bg-muted/50 transition-colors"
          >
            <Download size={14} />
            导出 JSON
          </button>
          <button
            onClick={handleExportImages}
            disabled={successCount === 0}
            className="flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-background border border-border text-sm hover:bg-muted/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Copy size={14} />
            导出图片序列
          </button>
        </div>
      </NodeConfigSection>

      <NodeConfigSection
        title="端口信息"
        icon={<Info size={14} />}
      >
        <div className="space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-muted-foreground">输入端口</span>
            <span className="text-foreground">{nodeData.inputPorts?.length || 0} 个</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">输出端口</span>
            <span className="text-foreground">{nodeData.outputPorts?.length || 0} 个</span>
          </div>
          {nodeData.inputPorts?.map((port: any) => (
            <div key={port.id} className="flex items-center justify-between pl-3 border-l-2 border-violet-500/50">
              <span className="text-muted-foreground">{port.label}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-400">
                {port.dataType}
              </span>
            </div>
          ))}
          {nodeData.outputPorts?.map((port: any) => (
            <div key={port.id} className="flex items-center justify-between pl-3 border-l-2 border-green-500/50">
              <span className="text-muted-foreground">{port.label}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-green-500/20 text-green-400">
                {port.dataType}
              </span>
            </div>
          ))}
        </div>
      </NodeConfigSection>
    </div>
  )
}

export default StoryboardNodeConfig
