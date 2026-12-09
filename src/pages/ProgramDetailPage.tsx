import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

import type {
  ProgramSession,
  ProgramWeek,
  TrainingProgram,
} from '../data/programs'
import { getProgram, phaseIdForProgramWeek } from '../data/programs'
import type { ProgramProgress } from '../data/programProgress'
import {
  completedSessionsForProgram,
  enrollInProgram,
  findNextProgramSession,
  isProgramSessionCompleted,
  loadProgramProgress,
} from '../data/programProgress'
import { EQUIPMENT_LABELS } from '../data/equipment'
import { IMPACT_LABELS } from '../engine/bmi'
import { getPhase } from '../engine/phase'
import { buildSessionPlan, estimateSessionSeconds } from '../engine/session'
import { useSession } from '../services/SessionProvider'
import { BigButton } from '../components/ui/BigButton'
import { ProgressBar } from '../components/ui/ProgressBar'

type DetailTab = 'about' | 'sessions'

function programSessionTotal(program: TrainingProgram): number {
  return program.weeks.reduce((total, week) => total + week.sessions.length, 0)
}

function equipmentText(program: TrainingProgram): string {
  return program.equipment.map((id) => EQUIPMENT_LABELS[id]).join(' · ')
}

function estimatedMinutesFor(
  week: ProgramWeek,
  session: ProgramSession,
): number {
  return Math.round(
    estimateSessionSeconds(
      buildSessionPlan(
        getPhase(phaseIdForProgramWeek(week.weekNumber)),
        session.exerciseIds,
      ),
    ) / 60,
  )
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-xs font-semibold uppercase tracking-wide text-ink-400">
        {label}
      </dt>
      <dd className="text-sm text-ink-100">{children}</dd>
    </div>
  )
}

function ProgramNotFound() {
  return (
    <div className="px-4 pt-6 pb-4 space-y-4">
      <h1 className="text-xl font-semibold text-ink-50">Programa no encontrado</h1>
      <p className="text-sm text-ink-400">
        No pudimos encontrar el programa que buscas. Vuelve al catálogo para elegir
        otro.
      </p>
      <Link
        to="/programs"
        className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-ink-800 px-4 text-sm font-semibold text-ink-50 transition hover:bg-ink-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-500 motion-reduce:transition-none"
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        Volver a programas
      </Link>
    </div>
  )
}

export default function ProgramDetailPage() {
  const { programId } = useParams<{ programId: string }>()
  const program = programId ? getProgram(programId) : undefined
  const { session, start } = useSession()
  const navigate = useNavigate()

  const [progress, setProgress] = useState<ProgramProgress>(() =>
    loadProgramProgress(),
  )
  const [tab, setTab] = useState<DetailTab>('about')
  const [selectedWeek, setSelectedWeek] = useState<ProgramWeek['weekNumber']>(
    () =>
      program
        ? (findNextProgramSession(program, loadProgramProgress())?.week
            .weekNumber ?? 1)
        : 1,
  )
  const [startError, setStartError] = useState(false)

  if (!program) {
    return <ProgramNotFound />
  }

  const hasLiveSession = session !== null && session.status !== 'finished'
  const totalSessions = programSessionTotal(program)
  const completedCount = completedSessionsForProgram(program, progress)
  const isActive = progress.enrolledProgramId === program.id

  const onEnroll = (): void => {
    setProgress(enrollInProgram(program.id))
    setTab('sessions')
  }

  const onStart = async (target: ProgramSession): Promise<void> => {
    if (hasLiveSession) return

    setStartError(false)
    try {
      if (progress.enrolledProgramId !== program.id) {
        setProgress(enrollInProgram(program.id))
      }
      await start({
        workoutKind: 'program',
        programRef: { programId: program.id, sessionId: target.id },
      })
      navigate('/session')
    } catch {
      setStartError(true)
    }
  }

  const currentWeek =
    program.weeks.find((week) => week.weekNumber === selectedWeek) ??
    program.weeks[0]!

  return (
    <div className="px-4 pt-6 pb-4 space-y-5">
      <Link
        to="/programs"
        className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-2 text-sm font-semibold text-ink-300 transition hover:text-ink-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-500 motion-reduce:transition-none"
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        Volver a programas
      </Link>

      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-ink-700 px-2.5 py-0.5 text-xs font-semibold text-ink-200">
            {program.level}
          </span>
          <span className="rounded-full border border-ember-500/40 bg-ember-500/15 px-2.5 py-0.5 text-xs font-semibold text-ember-400">
            {IMPACT_LABELS[program.impact]}
          </span>
        </div>
        <h1 className="text-2xl font-bold text-ink-50">{program.title}</h1>
        <p className="text-sm text-ink-300">{program.tagline}</p>

        {isActive ? (
          <div className="space-y-2 rounded-2xl border border-ink-700 bg-ink-800/50 p-4">
            <p className="text-sm font-semibold text-ink-100">
              {completedCount} de {totalSessions} sesiones completadas
            </p>
            <ProgressBar
              value={completedCount}
              max={totalSessions}
              label="Progreso del programa"
            />
          </div>
        ) : completedCount > 0 ? (
          <div className="space-y-2">
            <BigButton size="xl" fullWidth onClick={onEnroll}>
              Reanudar programa
            </BigButton>
            <p className="text-sm text-ink-300">
              {completedCount} de {totalSessions} sesiones completadas
            </p>
          </div>
        ) : (
          <BigButton size="xl" fullWidth onClick={onEnroll}>
            Inscribirse en este programa
          </BigButton>
        )}
      </header>

      {hasLiveSession ? (
        <section
          role="status"
          className="space-y-3 rounded-2xl border border-mint-500/40 bg-mint-500/10 p-4"
        >
          <p className="text-sm font-semibold text-ink-100">
            Tienes un entrenamiento en curso. Termínalo o descártalo antes de
            empezar otra sesión.
          </p>
          <BigButton
            size="xl"
            fullWidth
            onClick={() => navigate('/session')}
          >
            Continuar entrenamiento
          </BigButton>
        </section>
      ) : null}

      <div
        role="tablist"
        aria-label="Detalles del programa"
        className="grid grid-cols-2 gap-2"
      >
        <button
          type="button"
          role="tab"
          id="program-tab-about"
          aria-selected={tab === 'about'}
          aria-controls="program-panel-about"
          onClick={() => setTab('about')}
          className={[
            'min-h-[48px] rounded-2xl px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-500 motion-reduce:transition-none',
            tab === 'about'
              ? 'bg-ember-500 text-ink-50'
              : 'bg-ink-800 text-ink-300 hover:bg-ink-700',
          ].join(' ')}
        >
          Acerca de
        </button>
        <button
          type="button"
          role="tab"
          id="program-tab-sessions"
          aria-selected={tab === 'sessions'}
          aria-controls="program-panel-sessions"
          onClick={() => setTab('sessions')}
          className={[
            'min-h-[48px] rounded-2xl px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-500 motion-reduce:transition-none',
            tab === 'sessions'
              ? 'bg-ember-500 text-ink-50'
              : 'bg-ink-800 text-ink-300 hover:bg-ink-700',
          ].join(' ')}
        >
          Sesiones
        </button>
      </div>

      <section
        role="tabpanel"
        id="program-panel-about"
        aria-labelledby="program-tab-about"
        hidden={tab !== 'about'}
        className="space-y-4"
      >
        <dl className="space-y-3 rounded-2xl border border-ink-800 bg-ink-900 p-4">
          <DetailRow label="Nivel">{program.level}</DetailRow>
          <DetailRow label="Objetivo">{program.goal}</DetailRow>
          <DetailRow label="Duración">{program.weeksCount} semanas</DetailRow>
          <DetailRow label="Frecuencia">
            {program.sessionsPerWeek} sesiones/semana
          </DetailRow>
          <DetailRow label="Tiempo por sesión">
            ≈ {program.estimatedMinutes} min
          </DetailRow>
          <DetailRow label="Equipo">{equipmentText(program)}</DetailRow>
        </dl>
        <p className="text-sm leading-relaxed text-ink-300">
          {program.description}
        </p>
      </section>

      <section
        role="tabpanel"
        id="program-panel-sessions"
        aria-labelledby="program-tab-sessions"
        hidden={tab !== 'sessions'}
        className="space-y-4"
      >
        <div
          role="group"
          aria-label="Semanas del programa"
          className="flex flex-wrap gap-2"
        >
          {program.weeks.map((week) => {
            const isSelected = week.weekNumber === selectedWeek
            return (
              <button
                key={week.weekNumber}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedWeek(week.weekNumber)}
                className={[
                  'min-h-[48px] rounded-2xl border px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-500 motion-reduce:transition-none',
                  isSelected
                    ? 'border-ember-500 bg-ember-500/15 text-ember-400'
                    : 'border-ink-700 bg-ink-800/50 text-ink-300 hover:border-ink-600',
                ].join(' ')}
              >
                Sem. {week.weekNumber}
              </button>
            )
          })}
        </div>

        <div>
          <h3 className="text-base font-bold text-ink-50">
            {currentWeek.title}
          </h3>
          <p className="mt-1 text-sm text-ink-400">{currentWeek.summary}</p>
        </div>

        {startError ? (
          <p role="alert" className="text-sm font-semibold text-ember-400">
            No pudimos iniciar la sesión
          </p>
        ) : null}

        <ul className="space-y-3" aria-label="Sesiones de la semana">
          {currentWeek.sessions.map((item) => {
            const isCompleted = isProgramSessionCompleted(
              progress,
              program.id,
              item.id,
            )
            const minutes = estimatedMinutesFor(currentWeek, item)

            return (
              <li
                key={item.id}
                className="space-y-2 rounded-2xl border border-ink-700 bg-ink-800/50 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <h4 className="text-sm font-bold text-ink-50">
                    {item.title}
                  </h4>
                  {isCompleted ? (
                    <span
                      aria-label="Completada"
                      className="rounded-full bg-mint-500/15 px-2 py-0.5 text-sm font-bold text-mint-500"
                    >
                      ✓
                    </span>
                  ) : null}
                </div>
                <p className="text-sm text-ink-300">{item.description}</p>
                <p className="text-xs text-ink-400">
                  {item.exerciseIds.length} ejercicios · ≈ {minutes} min
                </p>
                {hasLiveSession ? null : (
                  <BigButton
                    size="xl"
                    fullWidth
                    onClick={() => void onStart(item)}
                  >
                    Empezar
                  </BigButton>
                )}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
