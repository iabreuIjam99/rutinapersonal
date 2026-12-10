import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Flame, Trash2 } from 'lucide-react'
import { BigButton } from '../components/ui/BigButton'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { ProgressBar } from '../components/ui/ProgressBar'
import { PhaseBadge } from '../components/PhaseBadge'
import { UpdateBanner } from '../components/UpdateBanner'
import { LanguageSelector } from '../components/LanguageSelector'
import { WorkoutBuilder } from '../components/builder/WorkoutBuilder'
import { ProfileForm } from '../components/ProfileForm'
import { buildSessionPlan, estimateSessionSeconds } from '../engine/session'
import { formatEstimate, greetingKeyForHour } from '../engine/format'
import { useI18n } from '../i18n/LocaleProvider'
import { EXERCISE_CATALOG } from '../data/exerciseCatalog'
import type { ExerciseId } from '../data/routine'
import { loadUserProfile, saveUserProfile } from '../data/userProfile'
import type { UserProfile } from '../data/userProfile'
import { calculateBmi, getBmiCategory, recommendImpactLevel } from '../engine/bmi'
import { findNextProgramSession, loadProgramProgress } from '../data/programProgress'
import { getProgram } from '../data/programs'
import { loadSavedWorkouts, removeSavedWorkout } from '../data/savedWorkouts'
import type { SavedWorkout } from '../data/savedWorkouts'
import { loadRestSeconds } from '../services/restPreferences'
import { loadDashboard } from '../services/sessionService'
import { useSession } from '../services/SessionProvider'
import type { DashboardData } from '../services/sessionService'

function QuickRoutineCard({
  hasLiveSession,
  startError,
  onStart,
  onContinue,
}: {
  hasLiveSession: boolean
  startError: boolean
  onStart: () => void
  onContinue: () => void
}) {
  const { t } = useI18n()

  return (
    <section
      aria-label={t('home.quick.aria')}
      className="rounded-2xl border border-ember-500/50 bg-ember-500/10 p-4 space-y-3"
    >
      <div>
        <h2 className="text-lg font-bold text-ink-50">{t('home.quick.title')}</h2>
        <p className="mt-1 text-sm text-ink-300">{t('home.quick.subtitle')}</p>
      </div>
      {hasLiveSession ? (
        <BigButton size="xl" fullWidth onClick={onContinue}>
          {t('home.quick.continue')}
        </BigButton>
      ) : (
        <BigButton size="xl" fullWidth onClick={onStart}>
          {t('home.quick.start')}
        </BigButton>
      )}
      {startError && (
        <p role="alert" className="text-sm font-semibold text-ember-400">
          {t('home.quick.startError')}
        </p>
      )}
    </section>
  )
}

function ProgramContinuationCard({
  programTitle,
  weekNumber,
  sessionTitle,
  hasLiveSession,
  startError,
  onStart,
  onContinue,
}: {
  programTitle: string
  weekNumber: number
  sessionTitle: string
  hasLiveSession: boolean
  startError: boolean
  onStart: () => void
  onContinue: () => void
}) {
  const { t } = useI18n()

  return (
    <section
      aria-label={t('home.program.aria')}
      className="rounded-2xl border border-mint-500/50 bg-mint-500/10 p-4 space-y-3"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-mint-500">
          {t('home.program.active')}
        </p>
        <h2 className="mt-1 text-lg font-bold text-ink-50">
          {t('home.program.title', {
            title: programTitle,
            week: weekNumber,
            session: sessionTitle,
          })}
        </h2>
      </div>
      {hasLiveSession ? (
        <BigButton size="xl" fullWidth onClick={onContinue}>
          {t('home.quick.continue')}
        </BigButton>
      ) : (
        <BigButton size="xl" fullWidth onClick={onStart}>
          {t('home.program.continue')}
        </BigButton>
      )}
      {startError && (
        <p role="alert" className="text-sm font-semibold text-ember-400">
          {t('home.program.startError')}
        </p>
      )}
    </section>
  )
}

export default function HomePage() {
  const { session, start } = useSession()
  const { t, dict } = useI18n()
  const navigate = useNavigate()
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [data, setData] = useState<DashboardData | null>(null)
  const [startError, setStartError] = useState(false)
  const [builderError, setBuilderError] = useState(false)
  const [programStartError, setProgramStartError] = useState(false)
  const [programProgress] = useState(() => loadProgramProgress())
  const [profile, setProfile] = useState<UserProfile | null>(() => loadUserProfile())
  const [hideOnboarding, setHideOnboarding] = useState(false)
  const [savedWorkouts, setSavedWorkouts] = useState<SavedWorkout[]>(() =>
    loadSavedWorkouts(),
  )
  const [deleteTarget, setDeleteTarget] = useState<SavedWorkout | null>(null)
  const [savedStartError, setSavedStartError] = useState<string | null>(null)

  const load = async (): Promise<void> => {
    setStatus('loading')
    try {
      const next = await loadDashboard()
      setStatus('ready')
      setData(next)
    } catch {
      setStatus('error')
    }
  }

  useEffect(() => {
    let cancelled = false
    if (!cancelled) {
      void load()
    }
    return () => {
      cancelled = true
    }
  }, [])

  const hasLiveSession = session != null && session.status !== 'finished'

  const activeProgram = programProgress.enrolledProgramId
    ? getProgram(programProgress.enrolledProgramId)
    : undefined
  const nextProgramSession = activeProgram
    ? findNextProgramSession(activeProgram, programProgress)
    : null

  const onStartProgram = async (): Promise<void> => {
    if (hasLiveSession || !activeProgram || !nextProgramSession) return

    setProgramStartError(false)
    try {
      await start({
        workoutKind: 'program',
        programRef: {
          programId: activeProgram.id,
          sessionId: nextProgramSession.session.id,
        },
      })
      navigate('/session')
    } catch {
      setProgramStartError(true)
    }
  }

  const onStart = async (): Promise<void> => {
    setStartError(false)
    try {
      await start()
      navigate('/session')
    } catch {
      setStartError(true)
    }
  }

  const onStartBuilder = async (exerciseIds: readonly ExerciseId[]): Promise<void> => {
    setBuilderError(false)
    try {
      await start({ exerciseIds, workoutKind: 'builder' })
      navigate('/session')
    } catch {
      setBuilderError(true)
    }
  }

  const onContinue = (): void => {
    navigate('/session')
  }

  const onStartSavedWorkout = async (workout: SavedWorkout): Promise<void> => {
    if (hasLiveSession) return
    setSavedStartError(null)
    try {
      await start({
        exerciseIds: workout.exerciseIds,
        workoutKind: 'builder',
      })
      navigate('/session')
    } catch {
      setSavedStartError(workout.id)
    }
  }

  const confirmDeleteSavedWorkout = (): void => {
    if (deleteTarget === null) return
    setSavedWorkouts(removeSavedWorkout(deleteTarget.id))
    setDeleteTarget(null)
  }

  const refreshSavedWorkouts = (): void => {
    setSavedWorkouts(loadSavedWorkouts())
  }

  const onRetry = (): void => {
    void load()
  }

  const onProfileSaved = (next: UserProfile): void => {
    saveUserProfile(next)
    setProfile(next)
    setHideOnboarding(false)
  }

  const recommendedImpact = profile
    ? recommendImpactLevel(calculateBmi(profile), profile.age)
    : 'moderate'

  const localizedCatalog = useMemo(
    () =>
      EXERCISE_CATALOG.map((exercise) => ({
        ...exercise,
        ...dict.exercises[exercise.id],
      })),
    [dict],
  )

  const profileBadge = profile
    ? (() => {
        const bmi = calculateBmi(profile)
        const category = getBmiCategory(bmi)
        return t('home.profileBadge', {
          bmi: bmi.toFixed(1),
          category: dict.bmi[category],
          impact: dict.impact[recommendedImpact],
        })
      })()
    : null

  const quickCard = (
    <QuickRoutineCard
      hasLiveSession={hasLiveSession}
      startError={startError}
      onStart={() => void onStart()}
      onContinue={onContinue}
    />
  )

  const activeProgramText = activeProgram
    ? dict.programs[activeProgram.id]
    : undefined
  const nextProgramSessionText =
    activeProgramText && nextProgramSession
      ? activeProgramText.sessions[nextProgramSession.session.id]
      : undefined

  const programCard =
    activeProgram && nextProgramSession && activeProgramText && nextProgramSessionText ? (
      <ProgramContinuationCard
        programTitle={activeProgramText.title}
        weekNumber={nextProgramSession.week.weekNumber}
        sessionTitle={nextProgramSessionText.title}
        hasLiveSession={hasLiveSession}
        startError={programStartError}
        onStart={() => void onStartProgram()}
        onContinue={onContinue}
      />
    ) : null

  if (status === 'loading') {
    return (
      <div className="px-4 pt-6 space-y-4">
        <UpdateBanner />
        {quickCard}
        <div data-testid="home-loading" className="text-sm text-ink-400">
          {t('home.loading')}
        </div>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="px-4 pt-6 space-y-4 text-center">
        <UpdateBanner />
        {quickCard}
        <p className="text-ink-400">{t('home.error')}</p>
        <BigButton variant="secondary" fullWidth onClick={onRetry}>
          {t('home.retry')}
        </BigButton>
      </div>
    )
  }

  const dashboard = data!
  const sessionsInPhase = dashboard.progress.sessionsInPhase
  const greeting = t(greetingKeyForHour(new Date().getHours()))
  const preferredRest = loadRestSeconds() ?? dashboard.progress.phase.restSeconds

  const savedSection =
    savedWorkouts.length > 0 ? (
      <section aria-label={t('saved.title')} className="space-y-3">
        <h2 className="text-lg font-bold text-ink-50">{t('saved.title')}</h2>
        <ul className="space-y-3">
          {savedWorkouts.map((workout) => {
            const plan = buildSessionPlan(
              dashboard.progress.phase,
              workout.exerciseIds,
              preferredRest,
            )
            const estimate = formatEstimate(estimateSessionSeconds(plan))
            const count = workout.exerciseIds.length
            return (
              <li
                key={workout.id}
                className="rounded-2xl border border-ink-700 bg-ink-900 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-ink-50">
                      {workout.name}
                    </p>
                    <p className="mt-1 text-xs text-ink-400">
                      {t(
                        count === 1
                          ? 'saved.exercises.one'
                          : 'saved.exercises.other',
                        { count },
                      )}{' '}
                      · {estimate}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={t('saved.deleteAria', { name: workout.name })}
                    onClick={() => setDeleteTarget(workout)}
                    className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-2xl border border-ink-700 bg-ink-800 text-ember-400 transition-colors hover:border-ember-500/60 hover:bg-ember-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400 motion-reduce:transition-none"
                  >
                    <Trash2 className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
                <div className="mt-3">
                  <BigButton
                    size="lg"
                    fullWidth
                    disabled={hasLiveSession}
                    onClick={() => void onStartSavedWorkout(workout)}
                  >
                    {t('saved.start')}
                  </BigButton>
                </div>
                {savedStartError === workout.id ? (
                  <p role="alert" className="mt-2 text-sm font-semibold text-ember-400">
                    {t('saved.startError')}
                  </p>
                ) : null}
              </li>
            )
          })}
        </ul>
        {hasLiveSession ? (
          <p className="text-xs text-ink-400">{t('saved.live')}</p>
        ) : null}
      </section>
    ) : null

  return (
    <div className="pt-6 pb-4 px-4 space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-ink-50">
            {profile
              ? t('home.greeting.withName', { greeting, name: profile.firstName })
              : greeting}
          </h1>
          {profileBadge ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="text-sm text-ink-300">{profileBadge}</p>
              <Link
                to="/profile"
                state={{ from: '/' }}
                className="text-sm font-semibold text-ember-400 underline underline-offset-4"
              >
                {t('home.editProfile')}
              </Link>
            </div>
          ) : null}
        </div>
        <LanguageSelector variant="compact" />
      </div>

      <UpdateBanner />

      {!profile && !hideOnboarding ? (
        <section className="rounded-2xl border border-ink-700 bg-ink-900 p-4 space-y-3">
          <div>
            <h2 className="text-lg font-bold text-ink-50">
              {t('home.onboarding.title')}
            </h2>
            <p className="mt-1 text-sm text-ink-400">
              {t('home.onboarding.body')}
            </p>
          </div>
          <ProfileForm
            submitLabel={t('home.saveProfile')}
            onSubmit={onProfileSaved}
            onCancel={() => setHideOnboarding(true)}
            compact
          />
        </section>
      ) : null}

      {quickCard}
      {programCard}
      {savedSection}

      <section className="rounded-2xl border border-ink-800 bg-ink-900 p-4 space-y-3">
        <div className="flex items-center gap-3">
          <PhaseBadge phaseId={dashboard.progress.phase.id} />
          <span className="text-xs text-ink-400">
            {dict.phases[dashboard.progress.phase.id].tagline}
          </span>
        </div>
        <ProgressBar value={sessionsInPhase} max={8} />
        <p className="text-sm font-medium text-ink-200">
          {sessionsInPhase >= 8
            ? t('home.phase.complete')
            : t('home.phase.session', { current: sessionsInPhase + 1, total: 8 })}
        </p>
      </section>

      <div className="flex flex-wrap items-center gap-3 text-sm text-ink-400">
        {dashboard.streak > 0 && (
          <span className="flex items-center gap-1">
            <Flame className="h-4 w-4 text-ember-500" />
            {t(
              dashboard.streak === 1 ? 'home.streak.one' : 'home.streak.other',
              { count: dashboard.streak },
            )}
          </span>
        )}
        <span>
          {t('home.estimate', {
            estimate: formatEstimate(dashboard.estimateSeconds),
            sets: dashboard.todayPlan.length,
          })}
        </span>
      </div>

      {builderError && (
        <p role="alert" className="text-sm font-semibold text-ember-400">
          {t('home.builderError')}
        </p>
      )}

      <WorkoutBuilder
        catalog={localizedCatalog}
        phase={dashboard.progress.phase}
        onStart={onStartBuilder}
        onSavedWorkout={refreshSavedWorkouts}
        disabled={hasLiveSession}
        recommendedImpact={recommendedImpact}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title={t('saved.delete.title')}
        description={t('saved.delete.body', {
          name: deleteTarget?.name ?? '',
        })}
        confirmLabel={t('saved.delete.confirm')}
        cancelLabel={t('builder.save.cancel')}
        onConfirm={confirmDeleteSavedWorkout}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
