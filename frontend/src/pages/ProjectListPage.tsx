import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, FolderOpen, Clock, Trash2, X } from 'lucide-react'
import { useProjectStore } from '../shared/store/projectStore'
import type { Project } from '../shared/types/project'

function formatDate(timestamp: number): string {
  const date = new Date(timestamp * 1000)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return '刚刚'
  if (diffMins < 60) return `${diffMins} 分钟前`
  if (diffHours < 24) return `${diffHours} 小时前`
  if (diffDays < 7) return `${diffDays} 天前`
  return date.toLocaleDateString('zh-CN')
}

export default function ProjectListPage() {
  const navigate = useNavigate()
  const { projects, loading, fetchProjects, createProject, setCurrentProject, deleteProject } = useProjectStore()
  const [showModal, setShowModal] = useState(false)
  const [newName, setNewName] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    fetchProjects()
  }, [fetchProjects])

  const handleCreateProject = async () => {
    if (!newName.trim()) return
    setCreating(true)
    try {
      await createProject(newName.trim(), newDescription.trim())
      setShowModal(false)
      setNewName('')
      setNewDescription('')
      navigate('/brainstorm')
    } catch (error) {
      console.error('创建项目失败:', error)
    } finally {
      setCreating(false)
    }
  }

  const handleOpenProject = (project: Project) => {
    setCurrentProject(project.id)
    navigate('/brainstorm')
  }

  const handleDeleteProject = async (e: React.MouseEvent, projectId: string) => {
    e.stopPropagation()
    if (!confirm('确定要删除这个项目吗？此操作不可恢复。')) return
    try {
      await deleteProject(projectId)
    } catch (error) {
      console.error('删除项目失败:', error)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-8 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">我的项目</h1>
            <p className="text-muted-foreground">管理你的 AI 创意工作流项目</p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
          >
            <Plus size={20} />
            新建项目
          </button>
        </div>

        {loading && projects.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">加载中...</div>
        ) : projects.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-muted flex items-center justify-center">
              <FolderOpen size={40} className="text-muted-foreground" />
            </div>
            <h2 className="text-xl font-semibold mb-2 text-foreground">还没有项目</h2>
            <p className="text-muted-foreground mb-6">创建你的第一个项目，开始创意之旅</p>
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
            >
              <Plus size={20} />
              新建项目
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((project) => (
              <div
                key={project.id}
                onClick={() => handleOpenProject(project)}
                className="group relative bg-card border border-border rounded-xl p-6 cursor-pointer hover:border-primary/50 hover:shadow-lg transition-all duration-200"
              >
                <button
                  onClick={(e) => handleDeleteProject(e, project.id)}
                  className="absolute top-4 right-4 p-1.5 rounded-md opacity-0 group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive text-muted-foreground transition-all"
                  title="删除项目"
                >
                  <Trash2 size={16} />
                </button>

                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center mb-4">
                  <FolderOpen size={24} className="text-white" />
                </div>

                <h3 className="text-lg font-semibold text-foreground mb-2 pr-8 truncate">{project.name}</h3>
                <p className="text-sm text-muted-foreground mb-4 line-clamp-2 min-h-[40px]">
                  {project.description || '暂无描述'}
                </p>

                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock size={14} />
                  <span>更新于 {formatDate(project.updated_at)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground">新建项目</h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 rounded-md hover:bg-muted text-muted-foreground transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">项目名称</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCreateProject()}
                  placeholder="输入项目名称"
                  className="w-full px-3 py-2.5 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">项目描述</label>
                <textarea
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="简要描述你的项目（可选）"
                  rows={3}
                  className="w-full px-3 py-2.5 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 p-5 border-t border-border">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleCreateProject}
                disabled={!newName.trim() || creating}
                className="px-5 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {creating ? '创建中...' : '创建项目'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
