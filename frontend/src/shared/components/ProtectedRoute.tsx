import { Navigate } from 'react-router-dom'
import { useProjectStore } from '../store/projectStore'

interface ProtectedRouteProps {
  children: React.ReactNode
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { currentProjectId } = useProjectStore()

  if (!currentProjectId) {
    return <Navigate to="/projects" replace />
  }

  return <>{children}</>
}
