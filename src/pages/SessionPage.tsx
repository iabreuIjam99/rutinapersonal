import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Sun, SunDim } from 'lucide-react'
import { currentEntry } from '../engine/sessionReducer'
import { formatTarget } from '../engine/format'
import type { ExerciseId } from '../data/routine'
import { useSession } from '../services/SessionProvider'
import { hapticTap } from '../services/deviceFeedback'
import { loadWakeLockEnabled, saveWakeLockEnabled } from '../services/wakeLockPreference'
import { useWakeLock } from '../hooks/useWakeLock'
import { useI18n } from '../i18n/LocaleProvider'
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
  const { session, completeSet, skipRest, adjustRest, discard } = useSession()
  const { t, dict } = useI18n()
  const navigate = useNavigate()
  const [exitOpen, setExitOpen] = useState(false)
  const [exitError, setExitError] = useState(false)
  const [techOpen, setTechOpen] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [wakeLockEnabled, setWakeLockEnabled] = useState(() => loadWakeLockEnabled())

  useWakeLock(
    session !== null && session.status !== 'finished' && wakeLockEnabled,
  )

  const toggleWakeLock = (): void => {
    const next = !wakeLockEnabled
    setWakeLockEnabled(next)
    saveWakeLockEnabled(next)
  }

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

  const { name, hint } = dict.exercises[entry.exerciseId]
  const sequence = exerciseSequence(session.plan)
  const position = sequence.indexOf(entry.exerciseId) + 1
  const isResting = session.status === 'resting'
  const setLabel = t('session.setLabel', {
    set: entry.setNumber,
    sets: entry.setsTotal,
  })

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
          <RestOverlay session={session} onSkip={skipRest} onAdjust={adjustRest} />
        ) : (
          <>
            <ProgressBar value={session.cursor + 1} max={session.plan.length} />
            <h2 className="mt-4 text-sm font-semibold text-ink-400">
              {t('session.position', {
                position,
                total: sequence.length,
                set: entry.setNumber,
                sets: entry.setsTotal,
              })}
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
              <span className="text-xs text-ink-500">{setLabel}</span>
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
                  {t('session.saveError')}
                </p>
              )}
              <BigButton size="xl" onClick={handleCompleteSet}>
                {t('session.completeSet')}
              </BigButton>
            </div>
            <div className="mt-4 w-full">
              <BigButton variant="ghost" size="lg" fullWidth onClick={() => setTechOpen(true)}>
                {t('session.viewTechnique')}
              </BigButton>
            </div>
            <div className="mt-4 w-full">
              <BigButton variant="ghost" size="lg" onClick={handleExit}>
                {t('session.exit')}
              </BigButton>
            </div>
            <div className="mt-2 flex justify-center">
              <button
                type="button"
                aria-pressed={wakeLockEnabled}
                aria-label={t('session.wakeLock.aria')}
                onClick={toggleWakeLock}
                className={[
                  'inline-flex min-h-[48px] items-center gap-2 rounded-full px-4 text-sm font-semibold',
                  'transition-colors motion-reduce:transition-none',
                  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400',
                  wakeLockEnabled
                    ? 'bg-ember-500/15 text-ember-400'
                    : 'text-ink-500 hover:text-ink-300',
                ].join(' ')}
              >
                {wakeLockEnabled ? (
                  <Sun className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <SunDim className="h-5 w-5" aria-hidden="true" />
                )}
                {t(
                  wakeLockEnabled
                    ? 'session.wakeLock.on'
                    : 'session.wakeLock.off',
                )}
              </button>
            </div>
            {exitError && (
              <p role="alert" className="mt-3 text-center text-sm font-semibold text-ember-400">
                {t('session.exitError')}
              </p>
            )}
          </>
        )}
      </div>
      <ConfirmDialog
        open={exitOpen}
        title={t('session.confirm.title')}
        description={t('session.confirm.description')}
        confirmLabel={t('session.confirm.confirm')}
        cancelLabel={t('session.confirm.cancel')}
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
