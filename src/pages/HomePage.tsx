import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Flame } from 'lucide-react'
import { BigButton } from '../components/ui/BigButton'
import { ProgressBar } from '../components/ui/ProgressBar'
import { PhaseBadge } from '../components/PhaseBadge'
import { UpdateBanner } from '../components/UpdateBanner'
import { WorkoutBuilder } from '../components/builder/WorkoutBuilder'
import { ProfileForm } from '../components/ProfileForm'
import { formatEstimate, greetingForHour } from '../engine/format'
import { EXERCISE_CATALOG } from '../data/exerciseCatalog'
import type { ExerciseId } from '../data/routine'
import { loadUserProfile, saveUserProfile } from '../data/userProfile'
import type { UserProfile } from '../data/userProfile'
import { BMI_CATEGORY_LABELS, IMPACT_LABELS, calculateBmi, getBmiCategory, recommendImpactLevel } from '../engine/bmi'
import { findNextProgramSession, loadProgramProgress } from '../data/programProgress'
import { getProgram } from '../data/programs'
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
  return (
    <section
      aria-label="Acceso rápido"
      className="rounded-2xl border border-ember-500/50 bg-ember-500/10 p-4 space-y-3"
    >
      <div>
        <h2 className="text-lg font-bold text-ink-50">Rutina matutina rápida</h2>
        <p className="mt-1 text-sm text-ink-300">7 ejercicios · fase actual</p>
      </div>
      {hasLiveSession ? (
        <BigButton size="xl" fullWidth onClick={onContinue}>
          Continuar entrenamiento
        </BigButton>
      ) : (
        <BigButton size="xl" fullWidth onClick={onStart}>
          Rutina matutina rápida (7 ejercicios)
        </BigButton>
      )}
      {startError && (
        <p role="alert" className="text-sm font-semibold text-ember-400">
          No pudimos iniciar la sesión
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
  return (
    <section
      aria-label="Programa en curso"
      className="rounded-2xl border border-mint-500/50 bg-mint-500/10 p-4 space-y-3"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-mint-500">
          Programa activo
        </p>
        <h2 className="mt-1 text-lg font-bold text-ink-50">
          {`Continuar programa: ${programTitle} · Sem. ${weekNumber} - ${sessionTitle}`}
        </h2>
      </div>
      {hasLiveSession ? (
        <BigButton size="xl" fullWidth onClick={onContinue}>
          Continuar entrenamiento
        </BigButton>
      ) : (
        <BigButton size="xl" fullWidth onClick={onStart}>
          Continuar programa
        </BigButton>
      )}
      {startError && (
        <p role="alert" className="text-sm font-semibold text-ember-400">
          No pudimos iniciar la sesión del programa
        </p>
      )}
    </section>
  )
}

export default function HomePage() {
  const { session, start } = useSession()
  const navigate = useNavigate()
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [data, setData] = useState<DashboardData | null>(null)
  const [startError, setStartError] = useState(false)
  const [builderError, setBuilderError] = useState(false)
  const [programStartError, setProgramStartError] = useState(false)
  const [programProgress] = useState(() => loadProgramProgress())
  const [profile, setProfile] = useState<UserProfile | null>(() => loadUserProfile())
  const [hideOnboarding, setHideOnboarding] = useState(false)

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

  const profileBadge = profile
    ? (() => {
        const bmi = calculateBmi(profile)
        const category = getBmiCategory(bmi)
        return `IMC ${bmi.toFixed(1)} · ${BMI_CATEGORY_LABELS[category]} · ${IMPACT_LABELS[recommendedImpact]} recomendado`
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

  const programCard =
    activeProgram && nextProgramSession ? (
      <ProgramContinuationCard
        programTitle={activeProgram.title}
        weekNumber={nextProgramSession.week.weekNumber}
        sessionTitle={nextProgramSession.session.title}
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
          Preparando tu rutina
        </div>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="px-4 pt-6 space-y-4 text-center">
        <UpdateBanner />
        {quickCard}
        <p className="text-ink-400">No pudimos leer tus datos guardados</p>
        <BigButton variant="secondary" fullWidth onClick={onRetry}>
          Reintentar
        </BigButton>
      </div>
    )
  }

  const dashboard = data!
  const sessionsInPhase = dashboard.progress.sessionsInPhase

  return (
    <div className="pt-6 pb-4 px-4 space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-ink-50">
          {profile ? `${greetingForHour(new Date().getHours())}, ${profile.firstName}` : greetingForHour(new Date().getHours())}
        </h1>
        {profileBadge ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="text-sm text-ink-300">{profileBadge}</p>
            <Link
              to="/profile"
              state={{ from: '/' }}
              className="text-sm font-semibold text-ember-400 underline underline-offset-4"
            >
              Editar perfil
            </Link>
          </div>
        ) : null}
      </div>

      <UpdateBanner />

      {!profile && !hideOnboarding ? (
        <section className="rounded-2xl border border-ink-700 bg-ink-900 p-4 space-y-3">
          <div>
            <h2 className="text-lg font-bold text-ink-50">Personaliza tu rutina</h2>
            <p className="mt-1 text-sm text-ink-400">
              Guarda tu perfil para calcular tu IMC y recomendar el impacto adecuado. Es opcional.
            </p>
          </div>
          <ProfileForm
            submitLabel="Guardar perfil"
            onSubmit={onProfileSaved}
            onCancel={() => setHideOnboarding(true)}
            compact
          />
        </section>
      ) : null}

      {quickCard}
      {programCard}

      <section className="rounded-2xl border border-ink-800 bg-ink-900 p-4 space-y-3">
        <div className="flex items-center gap-3">
          <PhaseBadge phaseId={dashboard.progress.phase.id} />
          <span className="text-xs text-ink-400">{dashboard.progress.phase.tagline}</span>
        </div>
        <ProgressBar value={sessionsInPhase} max={8} />
        <p className="text-sm font-medium text-ink-200">
          {sessionsInPhase >= 8
            ? 'Bloque completo'
            : `Sesión ${sessionsInPhase + 1} de 8`}
        </p>
      </section>

      <div className="flex flex-wrap items-center gap-3 text-sm text-ink-400">
        {dashboard.streak > 0 && (
          <span className="flex items-center gap-1">
            <Flame className="h-4 w-4 text-ember-500" />
            {dashboard.streak} días
          </span>
        )}
        <span>
          {formatEstimate(dashboard.estimateSeconds)} · {dashboard.todayPlan.length} series
        </span>
      </div>

      {builderError && (
        <p role="alert" className="text-sm font-semibold text-ember-400">
          No pudimos iniciar el entrenamiento. Inténtalo de nuevo.
        </p>
      )}

      <WorkoutBuilder
        catalog={EXERCISE_CATALOG}
        phase={dashboard.progress.phase}
        onStart={onStartBuilder}
        disabled={hasLiveSession}
        recommendedImpact={recommendedImpact}
      />
    </div>
  )
}
