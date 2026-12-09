import type { LucideIcon } from 'lucide-react'
import { CalendarDays, Home, Layers, TrendingUp } from 'lucide-react'
import { NavLink } from 'react-router-dom'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'Hoy', icon: Home },
  { to: '/programs', label: 'Programas', icon: Layers },
  { to: '/history', label: 'Historial', icon: CalendarDays },
  { to: '/progress', label: 'Progreso', icon: TrendingUp },
]

export function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-md flex-wrap items-center justify-center gap-2 border-t border-ink-800 bg-ink-950/95 px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              [
                'min-h-[56px] min-w-[56px] rounded-3xl flex flex-col items-center justify-center gap-1 px-2 text-sm font-semibold transition',
                isActive ? 'bg-ink-800 text-ember-500' : 'text-ink-400 hover:bg-ink-800',
              ]
                .filter((c): c is string => Boolean(c))
                .join(' ')
            }
            aria-label={item.label}
          >
            <Icon className="h-5 w-5" />
            <span className="leading-none">{item.label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}
