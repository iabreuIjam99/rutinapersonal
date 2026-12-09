import { useEffect, useState } from 'react'
import type { ActiveSession } from '../engine/sessionReducer'
import { formatClock } from '../engine/format'
import { MAX_REST_SECONDS, MIN_REST_SECONDS } from '../engine/rest'
import { useI18n } from '../i18n/LocaleProvider'
import { CountdownRing } from './CountdownRing'
import { BigButton } from './ui/BigButton'

export interface RestOverlayProps {
  session: ActiveSession
  onSkip: () => void
  onAdjust: (deltaSeconds: number) => void
}

const adjustButtonClass = [
  'inline-flex min-h-[56px] min-w-[112px] items-center justify-center rounded-2xl',
  'border border-ink-700 bg-ink-800 px-4 text-base font-bold text-ink-100',
  'transition-colors hover:border-ink-600 hover:bg-ink-700',
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400',
  'disabled:opacity-40 motion-reduce:transition-none',
].join(' ')

export function RestOverlay({ session, onSkip, onAdjust }: RestOverlayProps) {
  const { t, dict } = useI18n()
  const restEndsAt = session.restEndsAt ?? 0
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000))
  )
  const [adjustment, setAdjustment] = useState<string | null>(null)

  useEffect(() => {
    const restEndsAt = session.restEndsAt
    if (restEndsAt == null) {
      return undefined
    }
    setRemaining(() => Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000)))
    const intervalId = setInterval(() => {
      setRemaining(() => Math.max(0, Math.ceil((restEndsAt - Date.now()) / 1000)))
    }, 250)
    return () => {
      clearInterval(intervalId)
    }
  }, [session.restEndsAt])

  const total = session.restTotalSeconds ?? Math.max(remaining, 1)
  const nextEntry = session.plan[session.cursor + 1]
  const nextName = nextEntry ? dict.exercises[nextEntry.exerciseId].name : ''
  const finished = remaining <= 0

  const handleAdjust = (deltaSeconds: number): void => {
    onAdjust(deltaSeconds)
    setAdjustment(
      t('rest.adjusted', {
        clock: formatClock(Math.max(0, total + deltaSeconds)),
      }),
    )
  }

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
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => handleAdjust(-15)}
              disabled={total <= MIN_REST_SECONDS}
              className={adjustButtonClass}
            >
              {t('rest.less')}
            </button>
            <button
              type="button"
              onClick={() => handleAdjust(15)}
              disabled={total >= MAX_REST_SECONDS}
              className={adjustButtonClass}
            >
              {t('rest.more')}
            </button>
          </div>
          <span className="sr-only" role="status" aria-live="polite">
            {adjustment ?? ''}
          </span>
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
