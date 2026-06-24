import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './shared/components/Layout'
import ProtectedRoute from './shared/components/ProtectedRoute'
import ProjectListPage from './pages/ProjectListPage'
import SettingsPage from './pages/SettingsPage'
import Brainstorm from './modules/brainstorm'
import Canvas from './modules/canvas'
import Timeline from './modules/timeline'
import ImageGen from './modules/image-gen'
import { ToastContainer } from './shared/components/Toast'

function App() {
  return (
    <>
      <Routes>
        <Route path="/projects" element={<ProjectListPage />} />
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/brainstorm" replace />} />
          <Route
            path="brainstorm"
            element={
              <ProtectedRoute>
                <Brainstorm />
              </ProtectedRoute>
            }
          />
          <Route
            path="canvas"
            element={
              <ProtectedRoute>
                <Canvas />
              </ProtectedRoute>
            }
          />
          <Route
            path="timeline"
            element={
              <ProtectedRoute>
                <Timeline />
              </ProtectedRoute>
            }
          />
          <Route
            path="image-gen"
            element={
              <ProtectedRoute>
                <ImageGen />
              </ProtectedRoute>
            }
          />
          <Route
            path="settings"
            element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            }
          />
        </Route>
      </Routes>
      <ToastContainer />
    </>
  )
}

export default App
