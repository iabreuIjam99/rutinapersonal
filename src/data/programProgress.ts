import type { ProgramSession, ProgramWeek, TrainingProgram } from './programs'

export const PROGRAM_PROGRESS_STORAGE_KEY = 'morningforge.v2.programs'

export interface ProgramProgress {
  enrolledProgramId: string | null
  completedSessionKeys: string[]
}

const EMPTY_PROGRESS: ProgramProgress = {
  enrolledProgramId: null,
  completedSessionKeys: [],
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function defaultStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

function normalizeCompletedSessionKeys(value: unknown): string[] {
  if (!Array.isArray(value)) return []

  const keys: string[] = []
  for (const item of value) {
    if (!isNonEmptyString(item)) continue
    if (!keys.includes(item)) keys.push(item)
  }
  return keys
}

function normalizeProgramProgress(value: unknown): ProgramProgress {
  if (value == null || typeof value !== 'object') return { ...EMPTY_PROGRESS, completedSessionKeys: [] }

  const record = value as Record<string, unknown>
  const enrolledProgramId = isNonEmptyString(record.enrolledProgramId)
    ? record.enrolledProgramId
    : null

  return {
    enrolledProgramId,
    completedSessionKeys: normalizeCompletedSessionKeys(record.completedSessionKeys),
  }
}

export function programSessionKey(programId: string, sessionId: string): string {
  return `${programId}:${sessionId}`
}

export function loadProgramProgress(
  storage?: Pick<Storage, 'getItem'>,
): ProgramProgress {
  try {
    const stored = (storage ?? defaultStorage())?.getItem(PROGRAM_PROGRESS_STORAGE_KEY) ?? null
    if (stored === null) return { ...EMPTY_PROGRESS, completedSessionKeys: [] }
    const parsed = JSON.parse(stored) as unknown
    return normalizeProgramProgress(parsed)
  } catch {
    return { ...EMPTY_PROGRESS, completedSessionKeys: [] }
  }
}

export function saveProgramProgress(
  progress: ProgramProgress,
  storage?: Pick<Storage, 'setItem'>,
): boolean {
  const normalized = normalizeProgramProgress(progress)
  try {
    ;(storage ?? defaultStorage())?.setItem(
      PROGRAM_PROGRESS_STORAGE_KEY,
      JSON.stringify(normalized),
    )
    return true
  } catch {
    return false
  }
}

export function enrollInProgram(
  programId: string,
  storage?: Pick<Storage, 'getItem' | 'setItem'>,
): ProgramProgress {
  const current = loadProgramProgress(storage)
  const next: ProgramProgress = {
    enrolledProgramId: isNonEmptyString(programId) ? programId : null,
    completedSessionKeys: current.completedSessionKeys,
  }
  saveProgramProgress(next, storage)
  return next
}

export function markProgramSessionCompleted(
  programId: string,
  sessionId: string,
  storage?: Pick<Storage, 'getItem' | 'setItem'>,
): ProgramProgress {
  const current = loadProgramProgress(storage)
  const key = programSessionKey(programId, sessionId)
  const next: ProgramProgress = current.completedSessionKeys.includes(key)
    ? current
    : {
        enrolledProgramId: current.enrolledProgramId,
        completedSessionKeys: [...current.completedSessionKeys, key],
      }
  saveProgramProgress(next, storage)
  return next
}

export function isProgramSessionCompleted(
  progress: ProgramProgress,
  programId: string,
  sessionId: string,
): boolean {
  return progress.completedSessionKeys.includes(programSessionKey(programId, sessionId))
}

export function completedSessionsForProgram(
  program: TrainingProgram,
  progress: ProgramProgress,
): number {
  const validKeys = new Set<string>()
  for (const week of program.weeks) {
    for (const session of week.sessions) {
      validKeys.add(programSessionKey(program.id, session.id))
    }
  }

  let count = 0
  for (const key of progress.completedSessionKeys) {
    if (validKeys.has(key)) count += 1
  }
  return count
}

export function findNextProgramSession(
  program: TrainingProgram,
  progress: ProgramProgress,
): { week: ProgramWeek; session: ProgramSession } | null {
  for (const week of program.weeks) {
    for (const session of week.sessions) {
      if (!isProgramSessionCompleted(progress, program.id, session.id)) {
        return { week, session }
      }
    }
  }
  return null
}
