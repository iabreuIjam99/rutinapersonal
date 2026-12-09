import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarDays } from 'lucide-react'

import { loadHistory } from '../services/sessionService'
import type { SessionRecord } from '../db/types'
import { formatShortDate, formatSessionDuration } from '../engine/format'
import { useI18n } from '../i18n/LocaleProvider'
import type { MessageKey } from '../i18n/types'
import { BigButton } from '../components/ui/BigButton'

const WORKOUT_KIND_KEYS: Record<
  NonNullable<SessionRecord['workoutKind']>,
  MessageKey
> = {
  program: 'history.kind.program',
  builder: 'history.kind.builder',
  base: 'history.kind.base',
}

export function HistoryPage() {
  const { t, dict, locale } = useI18n()
  const navigate = useNavigate()
  const [sessions, setSessions] = useState<SessionRecord[] | null>(null)
  const [error, setError] = useState(false)

  const load = async (): Promise<void> => {
    setError(false)
    setSessions(null)
    try {
      setSessions(await loadHistory(30))
    } catch {
      setError(true)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 text-ink-50">
        <p className="text-sm">{t('history.error')}</p>
        <BigButton variant="secondary" size="lg" onClick={load}>
          {t('history.retry')}
        </BigButton>
      </div>
    )
  }

  if (sessions === null) {
    return <div className="text-ink-400">{t('history.loading')}</div>
  }

  if (sessions.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 text-ink-50">
        <p className="text-sm">{t('history.empty')}</p>
        <BigButton size="lg" onClick={() => navigate('/')}>
          {t('history.start')}
        </BigButton>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {sessions.map((session) => {
        const workoutKey = WORKOUT_KIND_KEYS[session.workoutKind ?? 'base']
        return (
          <div
            key={session.id}
            className="bg-ink-800 rounded-xl border border-ink-700 p-3 flex items-center gap-3"
          >
            <CalendarDays className="h-5 w-5 shrink-0 text-ink-400" aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <p className="text-ink-200 text-sm">
                {formatShortDate(session.date, locale)}
              </p>
              <p className="text-ink-400 text-xs">{dict.phases[session.phaseId].label}</p>
              <p className="text-ink-500 text-xs">{t(workoutKey)}</p>
            </div>
            <p className="text-ink-50 text-sm font-medium shrink-0">
              {t('history.sets', { count: session.completedSets })} · {formatSessionDuration(session.durationSeconds)}
            </p>
          </div>
        )
      })}
    </div>
  )
}
