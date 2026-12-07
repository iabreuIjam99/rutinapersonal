import type { LucideIcon } from 'lucide-react'
import { CalendarDays, Home, TrendingUp } from 'lucide-react'
import { NavLink } from 'react-router-dom'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'Hoy', icon: Home },
  { to: '/history', label: 'Historial', icon: CalendarDays },
  { to: '/progress', label: 'Progreso', icon: TrendingUp },
]

export function BottomNav() {
  return (
    <nav className="flex flex-wrap gap-2 justify-center">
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
