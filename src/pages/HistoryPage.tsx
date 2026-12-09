import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarDays } from 'lucide-react'

import { loadHistory } from '../services/sessionService'
import type { SessionRecord } from '../db/types'
import { formatShortDate, formatSessionDuration } from '../engine/format'
import { PHASES } from '../data/routine'
import { BigButton } from '../components/ui/BigButton'

function phaseLabel(phaseId: SessionRecord['phaseId']): string {
  const phase = PHASES.find((p) => p.id === phaseId)
  return phase?.label ?? phaseId
}

function workoutLabel(workoutKind: SessionRecord['workoutKind']): string {
  if (workoutKind === 'program') return 'Programa de entrenamiento'
  if (workoutKind === 'builder') return 'Entrenamiento personalizado'
  return 'Rutina base'
}

export function HistoryPage() {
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
        <p className="text-sm">No pudimos leer el historial</p>
        <BigButton variant="secondary" size="lg" onClick={load}>
          Reintentar
        </BigButton>
      </div>
    )
  }

  if (sessions === null) {
    return <div className="text-ink-400">Cargando historial</div>
  }

  if (sessions.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 text-ink-50">
        <p className="text-sm">Aún no hay sesiones completadas</p>
        <BigButton size="lg" onClick={() => navigate('/')}>
          Empezar ahora
        </BigButton>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {sessions.map((session) => (
        <div
          key={session.id}
          className="bg-ink-800 rounded-xl border border-ink-700 p-3 flex items-center gap-3"
        >
          <CalendarDays className="h-5 w-5 shrink-0 text-ink-400" aria-hidden="true" />
          <div className="flex-1 min-w-0">
            <p className="text-ink-200 text-sm">{formatShortDate(session.date)}</p>
            <p className="text-ink-400 text-xs">{phaseLabel(session.phaseId)}</p>
            <p className="text-ink-500 text-xs">{workoutLabel(session.workoutKind)}</p>
          </div>
          <p className="text-ink-50 text-sm font-medium shrink-0">
            {session.completedSets} series · {formatSessionDuration(session.durationSeconds)}
          </p>
        </div>
      ))}
    </div>
  )
}
