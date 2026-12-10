import { db } from '../db/db'
import { hasActiveSession } from '../db/sessions.repo'
import type { SessionRecord, SetLog } from '../db/types'
import {
  EQUIPMENT_STORAGE_KEY,
  loadEquipmentSelection,
} from './equipmentPreferences'
import {
  REST_PREFERENCE_STORAGE_KEY,
  loadRestSeconds,
} from './restPreferences'
import {
  WAKE_LOCK_STORAGE_KEY,
  loadWakeLockEnabled,
} from './wakeLockPreference'
import { getCurrentVersion } from './appUpdater'
import {
  USER_PROFILE_STORAGE_KEY,
  isValidUserProfile,
  loadUserProfile,
} from '../data/userProfile'
import type { UserProfile } from '../data/userProfile'
import {
  PROGRAM_PROGRESS_STORAGE_KEY,
  loadProgramProgress,
} from '../data/programProgress'
import type { ProgramProgress } from '../data/programProgress'
import {
  WEIGHT_HISTORY_STORAGE_KEY,
  loadWeightHistory,
} from '../data/weightHistory'
import type { WeightEntry } from '../data/weightHistory'
import {
  SAVED_WORKOUTS_STORAGE_KEY,
  loadSavedWorkouts,
} from '../data/savedWorkouts'
import type { SavedWorkout } from '../data/savedWorkouts'
import { EXERCISE_CATALOG } from '../data/exerciseCatalog'
import type { EquipmentId, ExerciseId, PhaseId, WorkoutKind } from '../data/routine'
import { EQUIPMENT_LABELS } from '../data/equipment'
import { MAX_REST_SECONDS, MIN_REST_SECONDS } from '../engine/rest'
import { LOCALE_STORAGE_KEY } from '../i18n/types'
import type { Locale } from '../i18n/types'
import { loadLocale, saveLocale } from '../i18n/LocaleProvider'

export const BACKUP_SCHEMA_VERSION = 1

export interface BackupLocalStorage {
  profile: UserProfile | null
  equipment: EquipmentId[]
  programs: ProgramProgress
  weightHistory: WeightEntry[]
  savedWorkouts: SavedWorkout[]
  locale: Locale
  wakeLock: boolean
  restPreference: number | null
}

export interface BackupPayload {
  schemaVersion: 1
  appVersion: string
  exportedAt: string
  dexie: {
    sessions: SessionRecord[]
    sets: SetLog[]
  }
  localStorage: BackupLocalStorage
}

export type ImportResult =
  | { ok: true }
  | { ok: false; reason: 'invalid' | 'blocked-session' | 'error' }

export type ExportResult =
  | 'shared'
  | 'downloaded'
  | 'cancelled'
  | 'error'

const PHASE_IDS: readonly PhaseId[] = ['adaptacion', 'progresion', 'intensidad']
const WORKOUT_KINDS: readonly WorkoutKind[] = ['base', 'builder', 'program']
const STATUSES = ['active', 'completed', 'abandoned'] as const
const CATALOG_IDS = new Set<string>(EXERCISE_CATALOG.map((item) => item.id))
const EQUIPMENT_IDS = Object.keys(EQUIPMENT_LABELS) as EquipmentId[]

const BACKUP_STORAGE_KEYS = [
  USER_PROFILE_STORAGE_KEY,
  EQUIPMENT_STORAGE_KEY,
  PROGRAM_PROGRESS_STORAGE_KEY,
  WEIGHT_HISTORY_STORAGE_KEY,
  SAVED_WORKOUTS_STORAGE_KEY,
  LOCALE_STORAGE_KEY,
  WAKE_LOCK_STORAGE_KEY,
  REST_PREFERENCE_STORAGE_KEY,
] as const

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value)
}

function isDateKey(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
}

function isExerciseId(value: unknown): value is ExerciseId {
  return typeof value === 'string' && CATALOG_IDS.has(value)
}

function isEquipmentId(value: unknown): value is EquipmentId {
  return typeof value === 'string' && EQUIPMENT_IDS.includes(value as EquipmentId)
}

function isValidSession(value: unknown): value is SessionRecord {
  if (!isRecord(value)) return false
  const record = value
  return (
    typeof record.id === 'string' &&
    record.id.length > 0 &&
    isDateKey(record.date) &&
    isInteger(record.startedAt) &&
    record.startedAt > 0 &&
    (record.finishedAt === null || isInteger(record.finishedAt)) &&
    PHASE_IDS.includes(record.phaseId as PhaseId) &&
    STATUSES.includes(record.status as (typeof STATUSES)[number]) &&
    isInteger(record.totalSets) &&
    record.totalSets >= 0 &&
    isInteger(record.completedSets) &&
    record.completedSets >= 0 &&
    isInteger(record.durationSeconds) &&
    record.durationSeconds >= 0 &&
    (record.workoutKind === undefined ||
      WORKOUT_KINDS.includes(record.workoutKind as WorkoutKind))
  )
}

function isValidSetLog(value: unknown): value is SetLog {
  if (!isRecord(value)) return false
  const log = value
  return (
    (log.id === undefined || (isInteger(log.id) && log.id > 0)) &&
    typeof log.sessionId === 'string' &&
    log.sessionId.length > 0 &&
    isExerciseId(log.exerciseId) &&
    isInteger(log.setNumber) &&
    log.setNumber > 0 &&
    (log.targetKind === 'reps' || log.targetKind === 'time') &&
    isInteger(log.targetValue) &&
    log.targetValue > 0 &&
    isInteger(log.completedAt) &&
    log.completedAt > 0 &&
    isDateKey(log.date)
  )
}

function isValidWeightEntry(value: unknown): value is WeightEntry {
  if (!isRecord(value)) return false
  return (
    isDateKey(value.date) &&
    isFiniteNumber(value.weightKg) &&
    value.weightKg > 0 &&
    (value.bmi === null || (isFiniteNumber(value.bmi) && value.bmi > 0))
  )
}

function isValidSavedWorkout(value: unknown): value is SavedWorkout {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0 &&
    Array.isArray(value.exerciseIds) &&
    value.exerciseIds.length > 0 &&
    value.exerciseIds.every(isExerciseId) &&
    typeof value.createdAt === 'string' &&
    Number.isFinite(new Date(value.createdAt).getTime())
  )
}

function isValidProgramProgress(value: unknown): value is ProgramProgress {
  if (!isRecord(value)) return false
  return (
    (value.enrolledProgramId === null ||
      typeof value.enrolledProgramId === 'string') &&
    Array.isArray(value.completedSessionKeys) &&
    value.completedSessionKeys.every((key) => typeof key === 'string')
  )
}

function isValidPayload(value: unknown): value is BackupPayload {
  if (!isRecord(value)) return false
  if (value.schemaVersion !== BACKUP_SCHEMA_VERSION) return false
  if (typeof value.appVersion !== 'string') return false
  if (
    typeof value.exportedAt !== 'string' ||
    !Number.isFinite(new Date(value.exportedAt).getTime())
  ) {
    return false
  }

  const dexie = value.dexie
  if (!isRecord(dexie)) return false
  if (!Array.isArray(dexie.sessions) || !dexie.sessions.every(isValidSession)) {
    return false
  }
  if (!Array.isArray(dexie.sets) || !dexie.sets.every(isValidSetLog)) {
    return false
  }
  const sessionIds = new Set(dexie.sessions.map((session) => session.id))
  if (!dexie.sets.every((log) => sessionIds.has(log.sessionId))) {
    return false
  }

  const local = value.localStorage
  if (!isRecord(local)) return false
  if (local.profile !== null && !isValidUserProfile(local.profile)) return false
  if (
    !Array.isArray(local.equipment) ||
    !local.equipment.every(isEquipmentId)
  ) {
    return false
  }
  if (!isValidProgramProgress(local.programs)) return false
  if (
    !Array.isArray(local.weightHistory) ||
    !local.weightHistory.every(isValidWeightEntry)
  ) {
    return false
  }
  if (
    !Array.isArray(local.savedWorkouts) ||
    !local.savedWorkouts.every(isValidSavedWorkout)
  ) {
    return false
  }
  if (local.locale !== 'es' && local.locale !== 'en') return false
  if (typeof local.wakeLock !== 'boolean') return false
  if (
    local.restPreference !== null &&
    (!isInteger(local.restPreference) ||
      local.restPreference < MIN_REST_SECONDS ||
      local.restPreference > MAX_REST_SECONDS)
  ) {
    return false
  }

  return true
}

export async function buildBackup(): Promise<BackupPayload> {
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    appVersion: getCurrentVersion(),
    exportedAt: new Date().toISOString(),
    dexie: {
      sessions: await db.sessions.toArray(),
      sets: await db.sets.toArray(),
    },
    localStorage: {
      profile: loadUserProfile(),
      equipment: loadEquipmentSelection(),
      programs: loadProgramProgress(),
      weightHistory: loadWeightHistory(),
      savedWorkouts: loadSavedWorkouts(),
      locale: loadLocale(),
      wakeLock: loadWakeLockEnabled(),
      restPreference: loadRestSeconds(),
    },
  }
}

export function backupFileName(now = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `morningforge-backup-${year}-${month}-${day}.json`
}

export function serializeBackup(payload: BackupPayload): string {
  return JSON.stringify(payload, null, 2)
}

export function parseBackup(text: string): BackupPayload | null {
  try {
    const parsed = JSON.parse(text) as unknown
    return isValidPayload(parsed) ? parsed : null
  } catch {
    return null
  }
}

function writeStorage(key: string, value: unknown): void {
  if (value === null) {
    window.localStorage.removeItem(key)
    return
  }
  window.localStorage.setItem(key, JSON.stringify(value))
}

function snapshotStorage(): Map<string, string | null> {
  const snapshot = new Map<string, string | null>()
  for (const key of BACKUP_STORAGE_KEYS) {
    snapshot.set(key, window.localStorage.getItem(key))
  }
  return snapshot
}

function restoreStorageSnapshot(snapshot: Map<string, string | null>): void {
  for (const [key, value] of snapshot) {
    try {
      if (value === null) {
        window.localStorage.removeItem(key)
      } else {
        window.localStorage.setItem(key, value)
      }
    } catch {
      // Ignorado: no hay más recuperación posible.
    }
  }
}

function writePayloadToLocalStorage(local: BackupLocalStorage): void {
  writeStorage(USER_PROFILE_STORAGE_KEY, local.profile)
  writeStorage(EQUIPMENT_STORAGE_KEY, local.equipment)
  writeStorage(PROGRAM_PROGRESS_STORAGE_KEY, local.programs)
  writeStorage(WEIGHT_HISTORY_STORAGE_KEY, local.weightHistory)
  writeStorage(SAVED_WORKOUTS_STORAGE_KEY, local.savedWorkouts)
  window.localStorage.setItem(LOCALE_STORAGE_KEY, local.locale)
  writeStorage(WAKE_LOCK_STORAGE_KEY, local.wakeLock)
  writeStorage(REST_PREFERENCE_STORAGE_KEY, {
    seconds: local.restPreference,
  })
}

export async function importBackup(
  payload: BackupPayload | string,
): Promise<ImportResult> {
  let active = false
  try {
    active = await hasActiveSession()
  } catch {
    active = false
  }
  if (active) {
    return { ok: false, reason: 'blocked-session' }
  }

  const parsed = typeof payload === 'string' ? parseBackup(payload) : payload
  if (parsed === null || !isValidPayload(parsed)) {
    return { ok: false, reason: 'invalid' }
  }

  const snapshot = snapshotStorage()
  try {
    writePayloadToLocalStorage(parsed.localStorage)
  } catch {
    restoreStorageSnapshot(snapshot)
    return { ok: false, reason: 'error' }
  }

  try {
    await db.transaction('rw', db.sessions, db.sets, async () => {
      await db.sessions.clear()
      await db.sets.clear()
      await db.sessions.bulkPut(parsed.dexie.sessions)
      await db.sets.bulkPut(parsed.dexie.sets)
    })
  } catch {
    restoreStorageSnapshot(snapshot)
    return { ok: false, reason: 'error' }
  }

  // La UI recarga la app; aquí solo se deja el idioma aplicado.
  try {
    saveLocale(parsed.localStorage.locale)
  } catch {
    // ignore
  }

  return { ok: true }
}

function triggerDownload(json: string, fileName: string): void {
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  anchor.rel = 'noopener'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export async function exportBackup(): Promise<ExportResult> {
  try {
    const payload = await buildBackup()
    const json = serializeBackup(payload)
    const fileName = backupFileName()
    const file = new File([json], fileName, { type: 'application/json' })

    if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'MorningForge' })
        return 'shared'
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return 'cancelled'
        }
        // Sin share disponible: se usa la descarga.
      }
    }

    triggerDownload(json, fileName)
    return 'downloaded'
  } catch {
    return 'error'
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Fallback para WebViews sin Clipboard API.
  }
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const copied = document.execCommand('copy')
    textarea.remove()
    return copied
  } catch {
    return false
  }
}

export async function copyBackup(): Promise<boolean> {
  try {
    const payload = await buildBackup()
    return await copyText(serializeBackup(payload))
  } catch {
    return false
  }
}

/** Alias para tests y validación externa. */
export const validateBackup = isValidPayload
