import type { LucideIcon } from 'lucide-react'
import { CalendarDays, Home, Layers, TrendingUp } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useI18n } from '../i18n/LocaleProvider'
import type { MessageKey } from '../i18n/types'

interface NavItem {
  to: string
  labelKey: MessageKey
  icon: LucideIcon
}

const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', labelKey: 'nav.home', icon: Home },
  { to: '/programs', labelKey: 'nav.programs', icon: Layers },
  { to: '/history', labelKey: 'nav.history', icon: CalendarDays },
  { to: '/progress', labelKey: 'nav.progress', icon: TrendingUp },
]

export function BottomNav() {
  const { t } = useI18n()

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-md flex-wrap items-center justify-center gap-2 border-t border-ink-800 bg-ink-950/95 px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon
        const label = t(item.labelKey)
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
            aria-label={label}
          >
            <Icon className="h-5 w-5" />
            <span className="leading-none">{label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}
