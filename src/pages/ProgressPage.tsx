import { useEffect, useState } from 'react'
import { CheckCircle2, Lock } from 'lucide-react'

import { loadDashboard } from '../services/sessionService'
import type { DashboardData } from '../services/sessionService'
import { PHASES, SESSIONS_PER_PHASE } from '../data/routine'
import { BigButton } from '../components/ui/BigButton'
import { ProgressBar } from '../components/ui/ProgressBar'

export function ProgressPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState(false)

  const load = async (): Promise<void> => {
    setError(false)
    setData(null)
    try {
      setData(await loadDashboard())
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
        <p className="text-sm">No pudimos leer el progreso</p>
        <BigButton variant="secondary" size="lg" onClick={load}>
          Reintentar
        </BigButton>
      </div>
    )
  }

  if (data === null) {
    return <div className="text-ink-400">Cargando progreso</div>
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-ink-50 text-lg font-bold">Progreso</h2>
        <p className="text-ink-400 text-sm">Sesiones totales: {data.completedSessions}</p>
        <p className="text-ink-400 text-sm">
          Racha: {data.streak} día{data.streak === 1 ? '' : 's'}
        </p>
      </div>
      {PHASES.map((phase) => {
        const completed = data.completedByPhase[phase.id]
        const isActual = data.progress.phase.id === phase.id
        const isCompleted = completed >= SESSIONS_PER_PHASE

        return (
          <div
            key={phase.id}
            className={`rounded-xl border p-4 flex flex-col gap-3 ${
              isActual ? 'border-ember-500 bg-ink-800' : 'border-ink-700 bg-ink-800/50'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-ink-50 text-sm font-bold">{phase.label}</p>
                <p className="text-ink-400 text-xs">{phase.tagline}</p>
              </div>
              <div data-testid={`phase-state-${phase.id}`} className="flex items-center gap-2">
                {isCompleted ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-mint-500" aria-hidden="true" />
                    <span className="text-mint-500 text-xs font-bold">Completada</span>
                  </>
                ) : isActual ? (
                  <span className="text-ember-500 text-xs font-bold">En curso</span>
                ) : (
                  <>
                    <Lock className="h-5 w-5 text-ink-400" aria-hidden="true" />
                    <span className="text-ink-400 text-xs font-bold">Bloqueada</span>
                  </>
                )}
              </div>
            </div>
            <ProgressBar value={completed} max={SESSIONS_PER_PHASE} label={phase.label} />
            <p className="text-ink-400 text-xs">
              {completed} de {SESSIONS_PER_PHASE} sesiones
            </p>
          </div>
        )
      })}
    </div>
  )
}
