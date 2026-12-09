import type { PlanEntry } from './session'
import type { PhaseId, WorkoutKind } from '../data/routine'
import type { ProgramRef } from '../data/programs'
import { clampRestSeconds } from './rest'

export type SessionStatus = 'active' | 'resting' | 'finished'

export interface SetCompletion {
  entry: PlanEntry
  completedAt: number
}

export interface ActiveSession {
  sessionId: string
  phaseId: PhaseId
  plan: PlanEntry[]
  cursor: number // índice de la entrada actual
  status: SessionStatus
  startedAt: number
  finishedAt: number | null // se fija al completar la última serie
  restEndsAt: number | null
  restTotalSeconds: number | null
  completed: SetCompletion[]
  /** Ausente en la rutina base; 'builder' en el constructor y 'program' en programas. */
  workoutKind?: WorkoutKind
  /** Presente solo en sesiones que pertenecen a un programa de entrenamiento. */
  programRef?: ProgramRef
}

export type SessionAction =
  | { type: 'START'; sessionId: string; phaseId: PhaseId; plan: PlanEntry[]; now: number; workoutKind?: WorkoutKind; programRef?: ProgramRef }
  | { type: 'COMPLETE_SET'; now: number }
  | { type: 'SKIP_REST'; now: number }
  | { type: 'ADJUST_REST'; deltaSeconds: number }
  | { type: 'TICK'; now: number }
  | { type: 'RESET' }

export function sessionReducer(
  state: ActiveSession | null,
  action: SessionAction
): ActiveSession | null {
  // Null state: solo START devuelve nuevo estado; cualquier otra acción retorna null
  if (state === null) {
    if (action.type === 'START') {
      return {
        sessionId: action.sessionId,
        phaseId: action.phaseId,
        plan: action.plan,
        cursor: 0,
        status: 'active',
        startedAt: action.now,
        finishedAt: null,
        restEndsAt: null,
        restTotalSeconds: null,
        completed: [],
        workoutKind: action.workoutKind,
        ...(action.programRef !== undefined ? { programRef: action.programRef } : {}),
      }
    }
    return null
  }

  switch (action.type) {
    case 'START': {
      // Estado existente reiniciado
      const programRef = action.programRef ?? state.programRef
      return {
        sessionId: state.sessionId,
        phaseId: state.phaseId,
        plan: state.plan,
        cursor: 0,
        status: 'active',
        startedAt: action.now,
        finishedAt: null,
        restEndsAt: null,
        restTotalSeconds: null,
        completed: [],
        workoutKind: action.workoutKind ?? state.workoutKind,
        ...(programRef !== undefined ? { programRef } : {}),
      }
    }

    case 'COMPLETE_SET': {
      const { now } = action

      if (state.status === 'active') {
        const entry = state.plan[state.cursor]
        if (!entry) {
          return state
        }

        const newCompleted = [...state.completed, { entry, completedAt: now }]

        if (entry.isLastOfSession) {
          // Última entrada: la sesión termina, no hay descanso
          return {
            ...state,
            status: 'finished',
            finishedAt: now,
            restEndsAt: null,
            restTotalSeconds: null,
            completed: newCompleted,
          }
        } else if (entry.restAfterSeconds <= 0) {
          // Sin descanso: avanzar inmediatamente
          return {
            ...state,
            cursor: state.cursor + 1,
            status: 'active',
            restEndsAt: null,
            restTotalSeconds: null,
            completed: newCompleted,
          }
        } else {
          // Con descanso: pasar a resting
          return {
            ...state,
            status: 'resting',
            restEndsAt: now + entry.restAfterSeconds * 1000,
            restTotalSeconds: entry.restAfterSeconds,
            completed: newCompleted,
          }
        }
      }

      // COMPLETE_SET en resting o finished: se ignora, mismo objeto de estado
      if (state.status === 'resting' || state.status === 'finished') {
        return state
      }

      return state
    }

    case 'SKIP_REST': {
      if (state.status === 'resting') {
        return {
          ...state,
          cursor: state.cursor + 1,
          status: 'active',
          restEndsAt: null,
          restTotalSeconds: null,
        }
      }

      // Elsewhere ignored: mismo objeto de estado
      return state
    }

    case 'TICK': {
      const { now } = action

      // Solo actúa en resting y cuando ya pasó el tiempo de descanso
      if (
        state.status === 'resting' &&
        state.restEndsAt !== null &&
        now >= state.restEndsAt
      ) {
        return {
          ...state,
          status: 'active',
          cursor: state.cursor + 1,
          restEndsAt: null,
          restTotalSeconds: null,
        }
      }

      // Elsewhere ignored; never shortens the cursor
      return state
    }

    case 'ADJUST_REST': {
      const { deltaSeconds } = action
      // Solo actúa si la sesión está resting y tiene restTotalSeconds definido
      if (
        state.status !== 'resting' ||
        state.restTotalSeconds === null ||
        state.restEndsAt === null ||
        !Number.isFinite(deltaSeconds)
      ) {
        return state
      }
      const nextTotal = clampRestSeconds(state.restTotalSeconds + deltaSeconds)
      if (nextTotal === state.restTotalSeconds) {
        return state
      }
      const nextRestEndsAt = state.restEndsAt + (nextTotal - state.restTotalSeconds) * 1000
      return {
        ...state,
        restTotalSeconds: nextTotal,
        restEndsAt: nextRestEndsAt,
      }
    }

    case 'RESET':
      return null

    default:
      return state
  }
}

export function currentEntry(state: ActiveSession): PlanEntry | null {
  if (state.status === 'finished') {
    return null
  }
  // Guard for noUncheckedIndexedAccess: validar índice antes de acceder
  if (state.cursor < 0 || state.cursor >= state.plan.length) {
    return null
  }
  return state.plan[state.cursor]!
}
