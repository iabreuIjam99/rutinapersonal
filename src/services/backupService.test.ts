import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db/db'
import { resetDatabase } from '../db/testing'
import { addSession, addSetLog } from '../db/sessions.repo'
import {
  buildBackup,
  importBackup,
  parseBackup,
  serializeBackup,
} from './backupService'
import {
  USER_PROFILE_STORAGE_KEY,
  loadUserProfile,
} from '../data/userProfile'
import {
  EQUIPMENT_STORAGE_KEY,
  loadEquipmentSelection,
} from './equipmentPreferences'
import { PROGRAM_PROGRESS_STORAGE_KEY } from '../data/programProgress'
import { WEIGHT_HISTORY_STORAGE_KEY } from '../data/weightHistory'
import { SAVED_WORKOUTS_STORAGE_KEY } from '../data/savedWorkouts'
import { LOCALE_STORAGE_KEY } from '../i18n/types'
import { WAKE_LOCK_STORAGE_KEY } from './wakeLockPreference'
import { REST_PREFERENCE_STORAGE_KEY } from './restPreferences'
import type { SessionRecord } from '../db/types'

const session: SessionRecord = {
  id: 's1',
  date: '2026-01-02',
  startedAt: 1000,
  finishedAt: 2000,
  phaseId: 'adaptacion',
  status: 'completed',
  totalSets: 2,
  completedSets: 2,
  durationSeconds: 60,
  workoutKind: 'builder',
}

const profile = {
  firstName: 'Ana',
  lastName: 'Lopez',
  age: 30,
  weight: { value: 70, unit: 'kg' as const },
  height: { unit: 'cm' as const, cm: 170 },
}

describe('backupService', () => {
  beforeEach(async () => {
    await resetDatabase()
    localStorage.clear()
  })

  it('exporta e importa un roundtrip completo', async () => {
    await addSession(session)
    const setId = await addSetLog({
      sessionId: 's1',
      exerciseId: 'plancha-core',
      setNumber: 1,
      targetKind: 'time',
      targetValue: 30,
      completedAt: 1500,
      date: '2026-01-02',
    })

    localStorage.setItem(USER_PROFILE_STORAGE_KEY, JSON.stringify(profile))
    localStorage.setItem(EQUIPMENT_STORAGE_KEY, JSON.stringify(['dumbbell', 'bench']))
    localStorage.setItem(
      PROGRAM_PROGRESS_STORAGE_KEY,
      JSON.stringify({
        enrolledProgramId: 'cuerpo-completo-casa',
        completedSessionKeys: ['cuerpo-completo-casa:w1-s1'],
      }),
    )
    localStorage.setItem(
      WEIGHT_HISTORY_STORAGE_KEY,
      JSON.stringify([{ date: '2026-01-02', weightKg: 70, bmi: 24.2 }]),
    )
    localStorage.setItem(
      SAVED_WORKOUTS_STORAGE_KEY,
      JSON.stringify([
        {
          id: 'w1',
          name: 'Mi rutina',
          exerciseIds: ['plancha-core'],
          createdAt: '2026-01-02T10:00:00.000Z',
        },
      ]),
    )
    localStorage.setItem(LOCALE_STORAGE_KEY, 'en')
    localStorage.setItem(WAKE_LOCK_STORAGE_KEY, 'false')
    localStorage.setItem(
      REST_PREFERENCE_STORAGE_KEY,
      JSON.stringify({ seconds: 45 }),
    )

    const backup = await buildBackup()
    expect(backup.schemaVersion).toBe(1)
    expect(backup.dexie.sessions).toHaveLength(1)
    expect(backup.dexie.sets[0]!.id).toBe(setId)
    expect(backup.localStorage.restPreference).toBe(45)
    expect(backup.localStorage.equipment).toEqual(['dumbbell', 'bench'])

    const json = serializeBackup(backup)
    expect(parseBackup(json)).toEqual(backup)

    await resetDatabase()
    localStorage.clear()

    await expect(importBackup(json)).resolves.toEqual({ ok: true })

    const sessions = await db.sessions.toArray()
    const sets = await db.sets.toArray()
    expect(sessions).toHaveLength(1)
    expect(sets).toHaveLength(1)
    expect(sets[0]!.id).toBe(setId)
    expect(loadUserProfile()).toEqual(profile)
    expect(loadEquipmentSelection()).toEqual(['dumbbell', 'bench'])
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en')
    expect(localStorage.getItem(WAKE_LOCK_STORAGE_KEY)).toBe('false')
    expect(
      JSON.parse(localStorage.getItem(REST_PREFERENCE_STORAGE_KEY) ?? '{}'),
    ).toEqual({ seconds: 45 })
  })

  it('rechaza un JSON inválido sin tocar los datos', async () => {
    await addSession(session)

    await expect(importBackup('{oops')).resolves.toEqual({
      ok: false,
      reason: 'invalid',
    })
    expect(await db.sessions.count()).toBe(1)
  })

  it('rechaza un esquema desconocido', async () => {
    const backup = await buildBackup()
    const tampered = { ...backup, schemaVersion: 99 }

    await expect(importBackup(tampered as never)).resolves.toEqual({
      ok: false,
      reason: 'invalid',
    })
  })

  it('bloquea la importación con una sesión activa', async () => {
    await addSession({ ...session, status: 'active', finishedAt: null })
    const backup = await buildBackup()

    await expect(importBackup(backup)).resolves.toEqual({
      ok: false,
      reason: 'blocked-session',
    })
  })
})
