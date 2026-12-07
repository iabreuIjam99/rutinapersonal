import { useEffect, useRef, useState } from 'react'
import type { ActiveSession } from '../engine/sessionReducer'
import { formatClock } from '../engine/format'
import { EXERCISES } from '../data/routine'
import { CountdownRing } from './CountdownRing'
import { BigButton } from './ui/BigButton'

const EXERCISE_NAMES: Record<string, string> = Object.fromEntries(
  EXERCISES.map((exercise) => [exercise.id, exercise.name])
)

export function RestOverlay({ session, onSkip }: { session: ActiveSession; onSkip: () => void }) {
  const restEndsAt = session.restEndsAt ?? 0
  const totalRef = useRef<number | null>(null)
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000))
  )

  useEffect(() => {
    const restEndsAt = session.restEndsAt
    if (restEndsAt == null) {
      totalRef.current = null
      return undefined
    }
    if (totalRef.current === null) {
      totalRef.current = Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000))
    }
    const intervalId = setInterval(() => {
      setRemaining(() => Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000)))
    }, 250)
    return () => {
      clearInterval(intervalId)
    }
  }, [session.restEndsAt])

  const total = totalRef.current ?? remaining
  const nextEntry = session.plan[session.cursor + 1]
  const nextName = nextEntry ? EXERCISE_NAMES[nextEntry.exerciseId] : ''
  const finished = remaining <= 0

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-ink-900/95 backdrop-blur-sm text-white p-6">
      <h2 className="mb-2 text-3xl font-black">{finished ? 'Descanso terminado' : 'Descanso'}</h2>
      {!finished ? (
        <>
          <div className="flex flex-col items-center">
            <CountdownRing remainingSeconds={remaining} totalSeconds={total} />
            <span className="mt-3 text-sm text-ink-400">{formatClock(remaining)} restantes</span>
          </div>
          <p className="mt-8 text-xl">{nextName ? `Siguiente: ${nextName}` : ''}</p>
          <div className="mt-6 w-full">
            <BigButton size="xl" onClick={onSkip}>
              Saltar descanso
            </BigButton>
          </div>
        </>
      ) : (
        <span className="mt-4 text-sm text-ink-400" aria-live="polite">
          Descanso terminado
        </span>
      )}
    </div>
  )
}
