import { NavLink, useNavigate } from 'react-router-dom'
import { Lightbulb, Palette, Film, Zap, BookOpen, Menu, ChevronDown, FolderOpen, Settings } from 'lucide-react'
import { useState } from 'react'
import { useAppStore } from '../store/useAppStore'
import { useProjectStore } from '../store/projectStore'
import type { ModuleType } from '../types'

const modules: { key: ModuleType; label: string; icon: React.ReactNode; path: string }[] = [
  { key: 'brainstorm', label: '头脑风暴', icon: <Lightbulb size={18} />, path: '/brainstorm' },
  { key: 'canvas', label: '智能画布', icon: <Palette size={18} />, path: '/canvas' },
  { key: 'timeline', label: '分镜编排', icon: <Film size={18} />, path: '/timeline' },
  { key: 'image-gen', label: '生图', icon: <Zap size={18} />, path: '/image-gen' },
]

export default function Header() {
  const navigate = useNavigate()
  const { toggleSidebar, togglePromptLibrary, promptLibraryOpen, setActiveModule } = useAppStore()
  const { projects, currentProjectId, setCurrentProject } = useProjectStore()
  const [projectDropdownOpen, setProjectDropdownOpen] = useState(false)

  const currentProject = projects.find((p) => p.id === currentProjectId)

  const handleProjectSelect = (projectId: string) => {
    setCurrentProject(projectId)
    setProjectDropdownOpen(false)
    navigate('/brainstorm')
  }

  const handleGoToProjects = () => {
    navigate('/projects')
  }

  return (
    <header className="h-14 border-b border-border bg-background flex items-center justify-between px-4 shrink-0">
      <div className="flex items-center gap-4">
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-md hover:bg-muted transition-colors"
          title="切换侧边栏"
        >
          <Menu size={20} />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <span className="text-white font-bold text-sm">AI</span>
          </div>
          {currentProject ? (
            <div className="relative">
              <button
                onClick={() => setProjectDropdownOpen(!projectDropdownOpen)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-md hover:bg-muted transition-colors"
              >
                <h1 className="text-lg font-semibold">{currentProject.name}</h1>
                <ChevronDown size={16} className="text-muted-foreground" />
              </button>
              {projectDropdownOpen && (
                <div className="absolute top-full left-0 mt-1 w-64 bg-card border border-border rounded-lg shadow-lg z-50 overflow-hidden">
                  <div className="p-2 border-b border-border">
                    <button
                      onClick={handleGoToProjects}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:bg-muted rounded-md transition-colors"
                    >
                      <FolderOpen size={16} />
                      管理所有项目
                    </button>
                  </div>
                  <div className="max-h-64 overflow-auto p-1">
                    {projects.length === 0 ? (
                      <div className="px-3 py-4 text-sm text-muted-foreground text-center">暂无项目</div>
                    ) : (
                      projects.map((project) => (
                        <button
                          key={project.id}
                          onClick={() => handleProjectSelect(project.id)}
                          className={`w-full text-left px-3 py-2 text-sm rounded-md transition-colors ${
                            project.id === currentProjectId
                              ? 'bg-primary/10 text-primary'
                              : 'hover:bg-muted text-foreground'
                          }`}
                        >
                          <div className="font-medium truncate">{project.name}</div>
                          <div className="text-xs text-muted-foreground truncate">
                            {project.description || '暂无描述'}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <h1 className="text-lg font-semibold">AI 智能工作台</h1>
          )}
        </div>
      </div>

      <nav className="flex items-center gap-1">
        {modules.map((mod) => (
          <NavLink
            key={mod.key}
            to={mod.path}
            onClick={() => setActiveModule(mod.key)}
            className={({ isActive }) =>
              `flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-muted text-muted-foreground'
              }`
            }
          >
            {mod.icon}
            <span>{mod.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="flex items-center gap-2">
        <button
          onClick={togglePromptLibrary}
          className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
            promptLibraryOpen
              ? 'bg-accent text-accent-foreground'
              : 'hover:bg-muted text-muted-foreground'
          }`}
          title="提示词库"
        >
          <BookOpen size={18} />
          <span>提示词库</span>
        </button>
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              isActive
                ? 'bg-accent text-accent-foreground'
                : 'hover:bg-muted text-muted-foreground'
            }`
          }
          title="设置"
        >
          <Settings size={18} />
          <span>设置</span>
        </NavLink>
      </div>
    </header>
  )
}
