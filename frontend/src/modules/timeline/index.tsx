import { useEffect, useState } from 'react'
import { Film, Save, Loader2 } from 'lucide-react'
import { useProjectStore } from '../../shared/store/projectStore'
import { useTimelineStore } from './store/timelineStore'
import AssetLibrary from './components/AssetLibrary'
import TimelineTracks from './components/TimelineTracks'
import PreviewPlayer from './components/PreviewPlayer'

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export default function Timeline() {
  const { currentProjectId } = useProjectStore()
  const { loadTimeline, saveTimeline, timelineData, isLoading } = useTimelineStore()
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [hasLoaded, setHasLoaded] = useState(false)

  useEffect(() => {
    if (currentProjectId && !hasLoaded) {
      loadTimeline(currentProjectId)
      setHasLoaded(true)
    }
  }, [currentProjectId, hasLoaded, loadTimeline])

  const handleSave = async () => {
    if (!currentProjectId) return
    setSaveStatus('saving')
    try {
      await saveTimeline(currentProjectId)
      setSaveStatus('saved')
      setTimeout(() => setSaveStatus('idle'), 2000)
    } catch (error) {
      console.error('保存失败:', error)
      setSaveStatus('error')
      setTimeout(() => setSaveStatus('idle'), 2000)
    }
  }

  if (isLoading && !timelineData) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 size={32} className="animate-spin" />
          <p className="text-sm">加载中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      <div className="h-12 border-b border-border flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-500 flex items-center justify-center">
            <Film className="text-white" size={16} />
          </div>
          <div>
            <h1 className="font-semibold text-sm">分镜编排</h1>
            <p className="text-xs text-muted-foreground">视频故事板设计</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSave}
            disabled={saveStatus === 'saving'}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-sm hover:bg-muted transition-colors disabled:opacity-50 ${
              saveStatus === 'saved'
                ? 'border-green-500 text-green-600 bg-green-500/10'
                : saveStatus === 'error'
                ? 'border-red-500 text-red-600 bg-red-500/10'
                : 'border-border'
            }`}
          >
            {saveStatus === 'saving' ? (
              <Loader2 size={14} className="animate-spin" />
            ) : saveStatus === 'saved' ? (
              <Save size={14} />
            ) : (
              <Save size={14} />
            )}
            {saveStatus === 'saved' ? '已保存' : saveStatus === 'error' ? '保存失败' : '保存'}
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 min-h-0" style={{ height: '50%' }}>
          <PreviewPlayer projectId={currentProjectId || ''} />
        </div>

        <div className="flex border-t border-border" style={{ height: '50%' }}>
          <div className="w-72 border-r border-border shrink-0">
            <AssetLibrary projectId={currentProjectId || ''} />
          </div>
          <div className="flex-1 min-w-0">
            <TimelineTracks projectId={currentProjectId || ''} />
          </div>
        </div>
      </div>
    </div>
  )
}
