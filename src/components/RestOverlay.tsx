import { useEffect, useRef, useState } from 'react'
import type { ActiveSession } from '../engine/sessionReducer'
import { formatClock } from '../engine/format'
import { useI18n } from '../i18n/LocaleProvider'
import { CountdownRing } from './CountdownRing'
import { BigButton } from './ui/BigButton'

export function RestOverlay({ session, onSkip }: { session: ActiveSession; onSkip: () => void }) {
  const { t, dict } = useI18n()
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
  const nextName = nextEntry ? dict.exercises[nextEntry.exerciseId].name : ''
  const finished = remaining <= 0

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-ink-900/95 backdrop-blur-sm text-white p-6">
      <h2 className="mb-2 text-3xl font-black">
        {finished ? t('rest.finished') : t('rest.title')}
      </h2>
      {!finished ? (
        <>
          <div className="flex flex-col items-center">
            <CountdownRing remainingSeconds={remaining} totalSeconds={total} />
            <span className="mt-3 text-sm text-ink-400">
              {t('rest.remaining', { clock: formatClock(remaining) })}
            </span>
          </div>
          <p className="mt-8 text-xl">
            {nextName ? t('rest.next', { name: nextName }) : ''}
          </p>
          <div className="mt-6 w-full">
            <BigButton size="xl" onClick={onSkip}>
              {t('rest.skip')}
            </BigButton>
          </div>
        </>
      ) : (
        <span className="mt-4 text-sm text-ink-400" aria-live="polite">
          {t('rest.finished')}
        </span>
      )}
    </div>
  )
}
