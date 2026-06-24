import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Project } from '../types/project'
import projectApi from '../services/projectApi'

interface ProjectState {
  projects: Project[]
  currentProjectId: string | null
  loading: boolean
  error: string | null
  fetchProjects: () => Promise<void>
  createProject: (name: string, description?: string) => Promise<Project>
  setCurrentProject: (projectId: string | null) => void
  deleteProject: (projectId: string) => Promise<void>
  updateProjectData: (projectId: string, data: Record<string, any>) => Promise<void>
}

export const useProjectStore = create<ProjectState>()(
  persist(
    (set) => ({
      projects: [],
      currentProjectId: null,
      loading: false,
      error: null,

      fetchProjects: async () => {
        set({ loading: true, error: null })
        try {
          const projects = await projectApi.list()
          set({ projects, loading: false })
        } catch (error: any) {
          set({ error: error.message, loading: false })
        }
      },

      createProject: async (name: string, description = '') => {
        set({ loading: true, error: null })
        try {
          const project = await projectApi.create({ name, description })
          set((state) => ({
            projects: [project, ...state.projects],
            currentProjectId: project.id,
            loading: false,
          }))
          return project
        } catch (error: any) {
          set({ error: error.message, loading: false })
          throw error
        }
      },

      setCurrentProject: (projectId: string | null) => {
        set({ currentProjectId: projectId })
      },

      deleteProject: async (projectId: string) => {
        set({ loading: true, error: null })
        try {
          await projectApi.delete(projectId)
          set((state) => {
            const newProjects = state.projects.filter((p) => p.id !== projectId)
            const newCurrentId = state.currentProjectId === projectId ? null : state.currentProjectId
            return { projects: newProjects, currentProjectId: newCurrentId, loading: false }
          })
        } catch (error: any) {
          set({ error: error.message, loading: false })
          throw error
        }
      },

      updateProjectData: async (projectId: string, data: Record<string, any>) => {
        try {
          const updated = await projectApi.update(projectId, { data })
          set((state) => ({
            projects: state.projects.map((p) => (p.id === projectId ? updated : p)),
          }))
        } catch (error: any) {
          set({ error: error.message })
          throw error
        }
      },
    }),
    {
      name: 'project-storage',
      partialize: (state) => ({ currentProjectId: state.currentProjectId }),
    },
  ),
)
