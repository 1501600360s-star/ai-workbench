import { Outlet } from 'react-router-dom'
import Header from './Header'
import Sidebar from './Sidebar'
import RightPanel from './RightPanel'
import { useAppStore } from '../store/useAppStore'

export default function Layout() {
  const { promptLibraryOpen } = useAppStore()

  return (
    <div className="h-full flex flex-col">
      <Header />
      <div className="flex-1 flex overflow-hidden min-h-0">
        {promptLibraryOpen && <Sidebar />}
        {/* flex-1 撑满宽度，min-w-0/min-h-0 允许在 flex 容器中正确收缩，overflow-hidden 防止内容溢出 */}
        <main className="flex-1 overflow-hidden bg-background min-w-0 min-h-0">
          <Outlet />
        </main>
        <RightPanel />
      </div>
    </div>
  )
}
