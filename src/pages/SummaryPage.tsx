import { Navigate, useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import { CheckCircle2 } from 'lucide-react'

import { useSession } from '../services/SessionProvider'
import { formatSessionDuration } from '../engine/format'
import { PHASES } from '../data/routine'
import { BigButton } from '../components/ui/BigButton'

export function SummaryPage() {
  const { session, finalizeStatus, finalize, reset } = useSession()
  const navigate = useNavigate()

  useEffect(() => {
    void finalize()
  }, [finalize])

  if (session == null) {
    return <Navigate to="/" replace />
  }

  const durationSeconds = Math.round(((session.finishedAt ?? Date.now()) - session.startedAt) / 1000)
  const phase = PHASES.find((p) => p.id === session.phaseId)!
  const saveFailed = finalizeStatus === 'error'

  return (
    <div
      data-testid="summary-screen"
      className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-ink-950 px-6 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
    >
      <div className="rounded-full bg-mint-500/10 p-3">
        <CheckCircle2 className="h-12 w-12 text-mint-500" aria-hidden="true" />
      </div>
      <h2 className="text-ink-50 text-xl font-bold">Sesión completada</h2>
      <div className="grid w-full max-w-xs grid-cols-3 gap-3 border border-ink-700 rounded-2xl bg-ink-800/50 p-3">
        <div className="flex flex-col items-center gap-1">
          <span className="text-ink-400 text-xs">Duración</span>
          <span className="text-ink-50 text-lg font-bold">{formatSessionDuration(durationSeconds)}</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-ink-400 text-xs">Series</span>
          <span className="text-ink-50 text-lg font-bold">{session.completed.length} series</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-ink-400 text-xs">Fase</span>
          <span className="text-ink-50 text-lg font-bold">{phase.label}</span>
        </div>
      </div>

      {saveFailed && (
        <div className="w-full max-w-xs space-y-3 text-center">
          <p role="alert" className="text-ember-400 text-sm font-semibold">
            No pudimos guardar la sesión
          </p>
          <BigButton variant="secondary" size="lg" fullWidth onClick={() => void finalize()}>
            Reintentar guardado
          </BigButton>
        </div>
      )}

      <BigButton
        size="xl"
        fullWidth
        disabled={saveFailed}
        onClick={() => {
          reset()
          navigate('/')
        }}
      >
        Volver al inicio
      </BigButton>
    </div>
  )
}
