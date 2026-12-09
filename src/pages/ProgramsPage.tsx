import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

import type { TrainingProgram } from '../data/programs'
import { PROGRAMS } from '../data/programs'
import { loadProgramProgress } from '../data/programProgress'
import { loadUserProfile } from '../data/userProfile'
import type { UserProfile } from '../data/userProfile'
import { EQUIPMENT_LABELS } from '../data/equipment'
import type { ImpactLevel } from '../data/routine'
import { calculateBmi, recommendImpactLevel } from '../engine/bmi'

function recommendedImpactFor(profile: UserProfile | null): ImpactLevel | null {
  if (!profile) return null

  return recommendImpactLevel(calculateBmi(profile), profile.age)
}

function equipmentText(program: TrainingProgram): string {
  return program.equipment.map((id) => EQUIPMENT_LABELS[id]).join(' · ')
}

function ProgramCard({
  program,
  isRecommended,
  isEnrolled,
}: {
  program: TrainingProgram
  isRecommended: boolean
  isEnrolled: boolean
}) {
  return (
    <Link
      to={`/programs/${program.id}`}
      className="block min-h-[48px] rounded-2xl border border-ink-700 bg-ink-800/50 p-4 transition hover:border-ink-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-500 motion-reduce:transition-none"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="rounded-full bg-ink-700 px-2.5 py-0.5 text-xs font-semibold text-ink-200">
            {program.level}
          </span>
          {isRecommended ? (
            <span className="rounded-full border border-ember-500/40 bg-ember-500/15 px-2.5 py-0.5 text-xs font-semibold text-ember-400">
              Recomendado
            </span>
          ) : null}
          {isEnrolled ? (
            <span className="rounded-full border border-mint-500/40 bg-mint-500/15 px-2.5 py-0.5 text-xs font-semibold text-mint-500">
              En curso
            </span>
          ) : null}
        </div>
        <ChevronRight className="h-5 w-5 shrink-0 text-ink-400" aria-hidden="true" />
      </div>

      <h2 className="mt-3 text-base font-bold text-ink-50">{program.title}</h2>
      <p className="mt-1 text-sm text-ink-300">{program.tagline}</p>
      <p className="mt-2 text-xs text-ink-400">
        {program.weeksCount} sem. · {program.estimatedMinutes} min · {program.sessionsPerWeek}x/sem.
      </p>
      <p className="mt-1 text-xs text-ink-400">{equipmentText(program)}</p>
    </Link>
  )
}

export default function ProgramsPage() {
  const [profile] = useState<UserProfile | null>(() => loadUserProfile())
  const [enrolledProgramId] = useState<string | null>(
    () => loadProgramProgress().enrolledProgramId,
  )

  const recommendedImpact = recommendedImpactFor(profile)

  return (
    <div className="px-4 pt-6 pb-4 space-y-4">
      <header>
        <h1 className="text-xl font-semibold text-ink-50">Programas de entrenamiento</h1>
        <p className="mt-1 text-sm text-ink-400">Elige tu desafío y hazte más fuerte</p>
      </header>

      <ul className="grid grid-cols-1 gap-3" aria-label="Programas disponibles">
        {PROGRAMS.map((program) => (
          <li key={program.id}>
            <ProgramCard
              program={program}
              isRecommended={
                recommendedImpact !== null && program.impact === recommendedImpact
              }
              isEnrolled={enrolledProgramId === program.id}
            />
          </li>
        ))}
      </ul>
    </div>
  )
}
