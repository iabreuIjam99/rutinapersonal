import { BASE_ROUTINE_IDS } from '../data/routine'
import type { ExerciseId, ExerciseTarget, Phase } from '../data/routine'
import { exerciseTargetForPhase } from '../data/exerciseCatalog'
import { clampRestSeconds } from './rest'

export const SECONDS_PER_REP = 3

export interface PlanEntry {
  exerciseId: ExerciseId
  setNumber: number       // 1-based
  setsTotal: number       // = target.sets
  target: ExerciseTarget
  restAfterSeconds: number // 0 en la última entrada
  isLastOfSession: boolean
}

export function buildSessionPlan(
  phase: Phase,
  exerciseIds: readonly ExerciseId[] = BASE_ROUTINE_IDS,
  restSeconds = phase.restSeconds,
): PlanEntry[] {
  const entries: PlanEntry[] = []

  for (const exerciseId of new Set(exerciseIds)) {
    const target = exerciseTargetForPhase(exerciseId, phase.id)

    for (let set = 1; set <= target.sets; set++) {
      entries.push({
        exerciseId,
        setNumber: set,
        setsTotal: target.sets,
        target,
        restAfterSeconds: 0, // temporarily set; will adjust below
        isLastOfSession: false
      })
    }
  }

  // Set restAfterSeconds: restSeconds for all except the global last
  const totalEntries = entries.length
  const effectiveRest = clampRestSeconds(restSeconds)
  entries.forEach((entry, idx) => {
    if (idx === totalEntries - 1) {
      entry.restAfterSeconds = 0
      entry.isLastOfSession = true
    } else {
      entry.restAfterSeconds = effectiveRest
      entry.isLastOfSession = false
    }
  })

  return entries
}

export function estimateSessionSeconds(plan: readonly PlanEntry[]): number {
  let total = 0

  for (let i = 0; i < plan.length; i++) {
    const entry = plan[i]!
    let entrySeconds: number

    if (entry.target.kind === 'reps') {
      entrySeconds = entry.target.reps * SECONDS_PER_REP
    } else {
      // kind === 'time'
      entrySeconds = entry.target.seconds
    }

    total += entrySeconds

    // Add rest after this entry if it's not the last globally
    if (i < plan.length - 1) {
      total += entry.restAfterSeconds
    }
  }

  return total
}
