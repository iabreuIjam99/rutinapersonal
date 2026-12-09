import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { currentEntry } from '../engine/sessionReducer'
import { formatTarget } from '../engine/format'
import type { ExerciseId } from '../data/routine'
import { getExercise } from '../data/exerciseCatalog'
import { useSession } from '../services/SessionProvider'
import { hapticTap, requestWakeLock, releaseWakeLock } from '../services/deviceFeedback'
import { BigButton } from '../components/ui/BigButton'
import { ProgressBar } from '../components/ui/ProgressBar'
import { RestOverlay } from '../components/RestOverlay'
import { ExerciseIcon } from '../components/ExerciseIcon'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { TechniqueSheet } from '../components/TechniqueSheet'

function exerciseSequence(plan: readonly { exerciseId: ExerciseId }[]): ExerciseId[] {
  return [...new Set(plan.map(({ exerciseId }) => exerciseId))]
}

export function SessionPage() {
  const { session, completeSet, skipRest, discard } = useSession()
  const navigate = useNavigate()
  const wakeLockRef = useRef<WakeLockSentinel | null>(null)
  const [exitOpen, setExitOpen] = useState(false)
  const [exitError, setExitError] = useState(false)
  const [techOpen, setTechOpen] = useState(false)
  const [saveError, setSaveError] = useState(false)

  useEffect(() => {
    requestWakeLock().then((sentinel) => {
      wakeLockRef.current = sentinel
    })
    return () => {
      releaseWakeLock(wakeLockRef.current)
      wakeLockRef.current = null
    }
  }, [])

  if (!session) {
    return <Navigate to="/" replace />
  }
  if (session.status === 'finished') {
    return <Navigate to="/summary" replace />
  }

  const entry = currentEntry(session)
  if (!entry) {
    return <Navigate to="/" replace />
  }

  const exercise = getExercise(entry.exerciseId)
  const name = exercise.name
  const hint = exercise.hint
  const sequence = exerciseSequence(session.plan)
  const position = sequence.indexOf(entry.exerciseId) + 1
  const isResting = session.status === 'resting'

  const handleCompleteSet = async (): Promise<void> => {
    setSaveError(false)
    try {
      await completeSet()
      hapticTap()
    } catch {
      setSaveError(true)
    }
  }

  const handleExit = (): void => {
    setExitOpen(true)
  }

  const handleConfirmExit = async (): Promise<void> => {
    setExitError(false)
    try {
      await discard()
      navigate('/', { replace: true })
    } catch {
      setExitOpen(false)
      setExitError(true)
    }
  }

  return (
    <div
      data-testid="session-screen"
      className="min-h-dvh bg-ink-950 px-6 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-white"
    >
      <div data-testid="session-content" inert={techOpen}>
        {isResting ? (
          <RestOverlay session={session} onSkip={skipRest} />
        ) : (
          <>
            <ProgressBar value={session.cursor + 1} max={session.plan.length} />
            <h2 className="mt-4 text-sm font-semibold text-ink-400">
              Ejercicio {position} de {sequence.length} · Serie {entry.setNumber} de {entry.setsTotal}
            </h2>
            <div className="mt-8 flex items-center justify-center">
              <div className="bg-ember-500/15 text-ember-400 rounded-full flex items-center justify-center w-24 h-24">
                <ExerciseIcon exerciseId={entry.exerciseId} size={64} />
              </div>
            </div>
            <h1 className="mt-4 text-4xl font-black text-center">{name}</h1>
            <div className="mt-2 text-6xl tabular-nums text-center text-ink-50">
              {formatTarget(entry.target)}
            </div>
            {!techOpen && <p className="mt-2 text-center text-ink-400">{hint}</p>}
            <div className="mt-8 flex flex-col items-center">
              <span className="text-xs text-ink-500">
                Serie {entry.setNumber} de {entry.setsTotal}
              </span>
              <div className="mt-2 flex gap-2">
                {Array.from({ length: entry.setsTotal }, (_, index) => (
                  <div
                    key={index}
                    className={`w-3 h-3 rounded-full ${index < entry.setNumber - 1 ? 'bg-ember-500' : index === entry.setNumber - 1 ? 'ring-2 ring-ember-500' : 'bg-ink-700'}`}
                  />
                ))}
              </div>
            </div>
            <div className="mt-10 w-full">
              {saveError && (
                <p role="alert" className="mb-3 text-center text-sm font-semibold text-ember-400">
                  No pudimos guardar la serie. Inténtalo de nuevo.
                </p>
              )}
              <BigButton size="xl" onClick={handleCompleteSet}>
                Serie completada
              </BigButton>
            </div>
            <div className="mt-4 w-full">
              <BigButton variant="ghost" size="lg" fullWidth onClick={() => setTechOpen(true)}>
                Ver técnica
              </BigButton>
            </div>
            <div className="mt-4 w-full">
              <BigButton variant="ghost" size="lg" onClick={handleExit}>
                Salir
              </BigButton>
            </div>
            {exitError && (
              <p role="alert" className="mt-3 text-center text-sm font-semibold text-ember-400">
                No pudimos abandonar la sesión. Inténtalo de nuevo.
              </p>
            )}
          </>
        )}
      </div>
      <ConfirmDialog
        open={exitOpen}
        title="¿Abandonar la sesión?"
        description="Se descartará el progreso de esta sesión y no contará para avanzar de fase."
        confirmLabel="Abandonar sesión"
        cancelLabel="Seguir entrenando"
        onConfirm={handleConfirmExit}
        onCancel={() => setExitOpen(false)}
      />
      <TechniqueSheet
        open={techOpen}
        exerciseId={entry.exerciseId}
        name={name}
        hint={hint}
        onClose={() => setTechOpen(false)}
      />
    </div>
  )
}
