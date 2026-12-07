import { Outlet } from 'react-router-dom'
import { BottomNav } from './BottomNav'

export function AppLayout() {
  return (
    <div className="min-h-dvh bg-ink-950 max-w-md mx-auto pt-[env(safe-area-inset-top)] pb-24">
      <Outlet />
      <BottomNav />
    </div>
  )
}
