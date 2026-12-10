import { EXERCISE_CATALOG } from './exerciseCatalog'
import type { ExerciseId } from './routine'

export const SAVED_WORKOUTS_STORAGE_KEY = 'morningforge.v2.savedWorkouts'
export const MAX_SAVED_WORKOUTS = 20
export const MAX_SAVED_WORKOUT_NAME = 60

export interface SavedWorkout {
  id: string
  name: string
  exerciseIds: ExerciseId[]
  createdAt: string
}

function isExerciseIdInCatalog(id: string): id is ExerciseId {
  return EXERCISE_CATALOG.some((ex) => ex.id === id)
}

function isValidISO8601(dateString: string): boolean {
  const date = new Date(dateString)
  return date instanceof Date && !isNaN(date.getTime())
}

function defaultStorage(): Storage | null {
  try {
    // In test environments or SSR, window may be undefined
    if (typeof window === 'undefined') return null
    return window.localStorage
  } catch {
    return null
  }
}

function normalizeName(name: string): string {
  return name.trim()
}

function isNameValid(name: string): boolean {
  const normalized = normalizeName(name)
  return normalized.length >= 1 && normalized.length <= MAX_SAVED_WORKOUT_NAME
}

function validateWorkout(
  workout: unknown,
): workout is SavedWorkout {
  if (
    typeof workout !== 'object' ||
    workout === null ||
    Array.isArray(workout)
  )
    return false

  const w = workout as Record<string, unknown>

  // id: string no vacío
  if (
    typeof w.id !== 'string' ||
    w.id.trim().length === 0
  )
    return false

  // name: trim 1..60
  if (
    typeof w.name !== 'string' ||
    !isNameValid(w.name)
  )
    return false

  // createdAt: ISO parseable
  if (
    typeof w.createdAt !== 'string' ||
    !isValidISO8601(w.createdAt)
  )
    return false

  // exerciseIds: array no vacío, sin duplicados, todos en catálogo
  const exerciseIds = w.exerciseIds
  if (
    !Array.isArray(exerciseIds) ||
    exerciseIds.length === 0
  )
    return false

  // Check for duplicates and validity
  const seen = new Set<string>()
  for (const id of exerciseIds) {
    if (typeof id !== 'string') return false
    if (seen.has(id)) return false
    seen.add(id)
    if (!isExerciseIdInCatalog(id)) return false
  }

  return true
}

function loadFromStorage(
  storage: Pick<Storage, 'getItem'> | undefined,
): SavedWorkout[] {
  try {
    const stor = storage ?? defaultStorage()
    const stored = stor?.getItem(SAVED_WORKOUTS_STORAGE_KEY)
    if (stored === null || stored === undefined) return []

    const parsed = JSON.parse(stored) as unknown[]
    return parsed
      .filter((item): item is SavedWorkout => validateWorkout(item))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, MAX_SAVED_WORKOUTS)
  } catch {
    return []
  }
}

function saveToStorage(
  workouts: readonly SavedWorkout[],
  storage: Pick<Storage, 'setItem'> | undefined,
): boolean {
  try {
    const stor = storage ?? defaultStorage()
    if (!stor) return false
    stor.setItem(SAVED_WORKOUTS_STORAGE_KEY, JSON.stringify(workouts))
    return true
  } catch {
    return false
  }
}

/**
 * Añade una nueva rutina guardada.
 * - Normaliza el nombre (trim)
 * - Rechaza si está vacío o > 60 chars → 'empty-name' | 'too-long'
 * - Filtra y depura exerciseIds preservando orden
 * - Exige al menos 1 ID válido en el catálogo → 'invalid-exercises'
 * - Rechaza si ya hay 20 rutinas → 'max-reached'
 * - ID con crypto.randomUUID(), createdAt ISO
 * - Persiste y devuelve { ok: true, workout, workouts }
 */
export function addSavedWorkout(
  name: string,
  exerciseIds: readonly ExerciseId[],
  storage?: Pick<Storage, 'getItem' | 'setItem'>,
): AddSavedWorkoutResult {
  // Normalizar nombre
  const normalizedName = normalizeName(name)

  // Validar nombre vacío
  if (!isNameValid(normalizedName)) {
    return {
      ok: false,
      reason: normalizedName.length === 0 ? 'empty-name' : 'too-long',
    }
  }

  // Filtrar y depurar IDs preservando orden, validando contra catálogo
  const validIds: ExerciseId[] = []
  const seen = new Set<string>()
  for (const id of exerciseIds) {
    if (typeof id !== 'string') continue
    if (seen.has(id)) continue
    seen.add(id)
    if (isExerciseIdInCatalog(id)) {
      validIds.push(id)
    }
  }

  // Exigir al menos 1 ID válido
  if (validIds.length === 0) {
    return { ok: false, reason: 'invalid-exercises' }
  }

  // Verificar límite de 20
  const currentWorkouts = loadFromStorage(storage)
  if (currentWorkouts.length >= MAX_SAVED_WORKOUTS) {
    return { ok: false, reason: 'max-reached' }
  }

  // Crear nueva rutina
  const newWorkout: SavedWorkout = {
    id: crypto.randomUUID(),
    name: normalizedName,
    exerciseIds: validIds,
    createdAt: new Date().toISOString(),
  }

  const updatedWorkouts = [newWorkout, ...currentWorkouts].slice(
    0,
    MAX_SAVED_WORKOUTS,
  )

  const saved = saveToStorage(updatedWorkouts, storage)
  if (!saved) {
    return { ok: false, reason: 'storage-error' }
  }

  return {
    ok: true,
    workout: newWorkout,
    workouts: updatedWorkouts,
  }
}

/**
 * Elimina una rutina guardada por ID.
 * - Elimina por id, persiste y devuelve lista restante.
 */
export function removeSavedWorkout(
  id: string,
  storage?: Pick<Storage, 'getItem' | 'setItem'>,
): SavedWorkout[] {
  const currentWorkouts = loadFromStorage(storage)
  const filtered = currentWorkouts.filter((w) => w.id !== id)
  saveToStorage(filtered, storage)
  return filtered
}

/**
 * Carga todas las rutinas guardadas.
 * - Valida estrictamente cada una
 * - Descarta las inválidas (id vacío, name fuera de rango, createdAt no ISO,
 *   exerciseIds vacío, duplicados o inexistentes en catálogo)
 * - Ordena por createdAt descendente (más reciente primero)
 * - Máximo 20 (recorta si sobran)
 */
export function loadSavedWorkouts(
  storage?: Pick<Storage, 'getItem'>,
): SavedWorkout[] {
  return loadFromStorage(storage)
}

/**
 * Guarda la lista completa de rutinas.
 * - Persiste la lista completa
 * - Devuelve true si_success, false si falla el storage
 */
export function saveSavedWorkouts(
  workouts: readonly SavedWorkout[],
  storage?: Pick<Storage, 'setItem'>,
): boolean {
  return saveToStorage(workouts, storage)
}

export type AddSavedWorkoutResult =
  | { ok: true; workout: SavedWorkout; workouts: SavedWorkout[] }
  | { ok: false; reason: 'empty-name' | 'too-long' | 'invalid-exercises' | 'max-reached' | 'storage-error' }