import { describe, it, expect, beforeEach, vi } from 'vitest'
import { resetDatabase } from '../db/testing'
import { startSession, recordSet, finalizeSession, abandonSession, loadDashboard, loadHistory } from './sessionService'
import { db } from '../db/db'
import {
  addSession,
  countCompletedSessions,
  countCompletedByPhase,
  listRecentSessions,
} from '../db/sessions.repo'
import { getProgramSession } from '../data/programs'
import { PROGRAM_PROGRESS_STORAGE_KEY } from '../data/programProgress'
import { saveRestSeconds } from './restPreferences'
import type { ExerciseId } from '../data/routine'
import type { SessionRecord } from '../db/types'
import type { PlanEntry } from '../engine/session'
import type { ActiveSession } from '../engine/sessionReducer'

describe('MorningForge v1 - Session Service', () => {
  beforeEach(async () => {
    await resetDatabase()
    localStorage.clear()
  })

  describe('startSession', () => {
    it('usa la preferencia de descanso guardada', async () => {
      saveRestSeconds(45)
      const { plan } = await startSession()

      expect(plan.slice(0, -1).every(({ restAfterSeconds }) => restAfterSeconds === 45)).toBe(true)
      expect(plan.at(-1)?.restAfterSeconds).toBe(0)
    })

    it('sin preferencia usa el descanso de la fase', async () => {
      const { plan } = await startSession()
      expect(plan[0]!.restAfterSeconds).toBe(90)
    })
    it('with 0 completed sessions → phase adaptacion with 13 sets', async () => {
      const { record, plan } = await startSession()
      expect(record.phaseId).toBe('adaptacion')
      expect(plan).toHaveLength(13)
    })

    it('with 8 completed sessions pre-inserted → phase progresion', async () => {
      for (let i = 0; i < 8; i++) {
        await addSession({
          id: `s${i}`,
          date: '2026-12-07',
          startedAt: Date.now(),
          finishedAt: Date.now(),
          phaseId: 'adaptacion',
          status: 'completed',
          totalSets: 13,
          completedSets: 13,
          durationSeconds: 1360,
        })
      }
      const { record, plan } = await startSession()
      expect(record.phaseId).toBe('progresion')
      expect(plan).toHaveLength(19)
    })

    it('with 16 completed sessions pre-inserted → phase intensidad', async () => {
      for (let i = 0; i < 16; i++) {
        await addSession({
          id: `s${i}`,
          date: '2026-12-07',
          startedAt: Date.now(),
          finishedAt: Date.now(),
          phaseId: 'adaptacion',
          status: 'completed',
          totalSets: 13,
          completedSets: 13,
          durationSeconds: 1360,
        })
      }
      const { record, plan } = await startSession()
      expect(record.phaseId).toBe('intensidad')
      expect(plan).toHaveLength(19)
    })

    it('con exerciseIds crea el plan elegido en orden, con su totalSets y workoutKind builder', async () => {
      const now = new Date(2026, 11, 9, 8, 0, 0).getTime()
      const exerciseIds: readonly ExerciseId[] = [
        'plancha-core',
        'sentadilla-goblet',
        'flexiones-tabla',
      ]

      const { record, plan } = await startSession(now, { exerciseIds, workoutKind: 'builder' })

      // Orden del constructor: bloques de series por ejercicio, en el orden recibido
      expect(plan.map((entry) => entry.exerciseId)).toEqual([
        'plancha-core',
        'plancha-core',
        'sentadilla-goblet',
        'sentadilla-goblet',
        'flexiones-tabla',
        'flexiones-tabla',
      ])
      expect(record.status).toBe('active')
      expect(record.totalSets).toBe(plan.length)
      expect(record.totalSets).toBe(6)
      expect(record.workoutKind).toBe('builder')
      expect(record.startedAt).toBe(now)

      const saved = await db.sessions.get(record.id)
      expect(saved).toMatchObject({ status: 'active', totalSets: 6, workoutKind: 'builder' })
    })

    it('con exerciseIds y sin workoutKind explícito asume builder', async () => {
      const { record } = await startSession(Date.now(), {
        exerciseIds: ['sentadilla-goblet'],
      })
      expect(record.workoutKind).toBe('builder')
      expect(record.totalSets).toBe(2)
    })

    it('sin opciones mantiene la rutina base y no escribe workoutKind (registro v1 intacto)', async () => {
      const { record, plan } = await startSession()
      expect(plan).toHaveLength(13)
      expect(record.workoutKind).toBeUndefined()

      const saved = await db.sessions.get(record.id)
      expect(saved!.workoutKind).toBeUndefined()
    })
  })

  describe('startSession con programa', () => {
    const programRef = { programId: 'cuerpo-completo-casa', sessionId: 'w1-s1' } as const

    beforeEach(() => {
      localStorage.clear()
    })

    it('usa la fase de la semana, workoutKind program y los ejercicios del catálogo', async () => {
      const now = new Date(2026, 11, 9, 8, 0, 0).getTime()
      const { record, plan } = await startSession(now, {
        programRef,
        // El llamador no puede imponer los ejercicios de una sesión de programa.
        exerciseIds: ['plancha-core'],
      })

      const programSession = getProgramSession(programRef.programId, programRef.sessionId)
      expect(programSession).toBeDefined()

      expect(record.phaseId).toBe('adaptacion')
      expect(record.workoutKind).toBe('program')
      expect(record.totalSets).toBe(plan.length)
      expect([...new Set(plan.map((entry) => entry.exerciseId))]).toEqual(
        programSession!.session.exerciseIds,
      )

      const saved = await db.sessions.get(record.id)
      expect(saved).toMatchObject({ phaseId: 'adaptacion', workoutKind: 'program' })
    })

    it('una sesión de la semana 4 registra phaseId intensidad', async () => {
      const { record, plan } = await startSession(Date.now(), {
        programRef: { programId: 'cuerpo-completo-casa', sessionId: 'w4-s1' },
      })
      expect(record.phaseId).toBe('intensidad')
      expect(record.workoutKind).toBe('program')
      expect(plan.length).toBeGreaterThan(0)
      expect(plan[0]!.restAfterSeconds).toBe(60)
    })

    it('la preferencia sustituye el descanso de la semana del programa', async () => {
      saveRestSeconds(45)
      const { plan } = await startSession(Date.now(), {
        programRef: { programId: 'cuerpo-completo-casa', sessionId: 'w4-s1' },
      })
      expect(plan[0]!.restAfterSeconds).toBe(45)
    })

    it('rechaza un programRef inválido y no crea ninguna sesión', async () => {
      await expect(
        startSession(Date.now(), {
          programRef: { programId: 'no-existe', sessionId: 'w1-s1' },
        }),
      ).rejects.toThrow('Unknown program session')

      await expect(
        startSession(Date.now(), {
          programRef: { programId: 'cuerpo-completo-casa', sessionId: 'w9-s9' },
        }),
      ).rejects.toThrow('Unknown program session')

      expect(await db.sessions.count()).toBe(0)
    })

    it('finalizeSession marca la sesión completada del programa una sola vez', async () => {
      const now = Date.now()
      const { record, plan } = await startSession(now, { programRef })

      const session: ActiveSession = {
        sessionId: record.id,
        phaseId: record.phaseId,
        plan,
        cursor: plan.length - 1,
        status: 'finished',
        startedAt: now - 60_000,
        finishedAt: now,
        restEndsAt: null,
        restTotalSeconds: null,
        completed: plan.map((entry) => ({ entry, completedAt: now })),
        workoutKind: 'program',
        programRef,
      }

      await finalizeSession(session, now)
      await finalizeSession(session, now)

      const saved = await db.sessions.get(record.id)
      expect(saved!.status).toBe('completed')

      const stored = JSON.parse(
        localStorage.getItem(PROGRAM_PROGRESS_STORAGE_KEY) ?? '{}',
      ) as { completedSessionKeys?: string[] }
      expect(stored.completedSessionKeys).toEqual(['cuerpo-completo-casa:w1-s1'])
    })

    it('un fallo de almacenamiento de progreso no hace fallar la finalización', async () => {
      const now = Date.now()
      const { record, plan } = await startSession(now, { programRef })

      const session: ActiveSession = {
        sessionId: record.id,
        phaseId: record.phaseId,
        plan,
        cursor: plan.length - 1,
        status: 'finished',
        startedAt: now - 60_000,
        finishedAt: now,
        restEndsAt: null,
        restTotalSeconds: null,
        completed: plan.map((entry) => ({ entry, completedAt: now })),
        workoutKind: 'program',
        programRef,
      }

      const setItem = vi
        .spyOn(Storage.prototype, 'setItem')
        .mockImplementation(() => {
          throw new Error('quota')
        })

      try {
        await expect(finalizeSession(session, now)).resolves.toBeUndefined()
      } finally {
        setItem.mockRestore()
      }

      const saved = await db.sessions.get(record.id)
      expect(saved!.status).toBe('completed')
    })
  })

  describe('conteo de sesiones y workoutKind', () => {
    it('cuenta todas las completed sin importar workoutKind, incluidas las v1 sin campo', async () => {
      const base: Omit<SessionRecord, 'id'> = {
        date: '2026-12-07',
        startedAt: 1_000,
        finishedAt: 2_000,
        phaseId: 'adaptacion',
        status: 'completed',
        totalSets: 13,
        completedSets: 13,
        durationSeconds: 1_360,
      }
      await addSession({ id: 'v1', ...base })
      await addSession({ id: 'base-1', ...base, workoutKind: 'base' })
      await addSession({ id: 'builder-1', ...base, workoutKind: 'builder' })
      await addSession({
        id: 'abandoned-builder',
        ...base,
        status: 'abandoned',
        finishedAt: null,
        workoutKind: 'builder',
      })

      expect(await countCompletedSessions()).toBe(3)
      expect((await countCompletedByPhase()).adaptacion).toBe(3)
      expect((await listRecentSessions(10)).map(({ id }) => id).sort()).toEqual([
        'base-1',
        'builder-1',
        'v1',
      ])

      const dashboard = await loadDashboard(new Date(2026, 11, 7, 12, 0, 0).getTime())
      expect(dashboard.completedSessions).toBe(3)
      expect(dashboard.completedByPhase.adaptacion).toBe(3)

      // Un registro v1 (sin workoutKind) se sigue leyendo sin problemas
      expect((await db.sessions.get('v1'))!.workoutKind).toBeUndefined()
    })
  })

  describe('recordSet', () => {
    it('maps target.kind → targetKind and reps/seconds → targetValue with local date', async () => {
      await resetDatabase()
      await startSession()
      const sessionId = (await startSession()).record.id

      // Record a rep set
      await recordSet(sessionId, {
        exerciseId: 'sentadilla-goblet',
        setNumber: 1,
        setsTotal: 2,
        target: { kind: 'reps', sets: 2, reps: 8 },
        restAfterSeconds: 90,
        isLastOfSession: false,
      } as PlanEntry)

      // Record a time set
      await recordSet(sessionId, {
        exerciseId: 'plancha-core',
        setNumber: 2,
        setsTotal: 3,
        target: { kind: 'time', sets: 3, seconds: 30 },
        restAfterSeconds: 0,
        isLastOfSession: false,
      } as PlanEntry)

      const sets = await db.sets.where('sessionId').equals(sessionId).toArray()
      expect(sets).toHaveLength(2)

      // First set: rep mapping
      expect(sets[0]!.targetKind).toBe('reps')
      expect(sets[0]!.targetValue).toBe(8)
      expect(sets[0]!.exerciseId).toBe('sentadilla-goblet')
      expect(sets[0]!.setNumber).toBe(1)

      // Second set: time mapping
      expect(sets[1]!.targetKind).toBe('time')
      expect(sets[1]!.targetValue).toBe(30)
      expect(sets[1]!.exerciseId).toBe('plancha-core')
      expect(sets[1]!.setNumber).toBe(2)
    })
  })

  describe('finalizeSession', () => {
    it('marca completed, finishedAt y completedSets/duration correctos', async () => {
      await resetDatabase()
      const { record, plan } = await startSession()
      const now = Date.now()

      const activeSession: ActiveSession = {
        sessionId: record.id,
        phaseId: 'adaptacion',
        plan,
        cursor: plan.length - 1,
        status: 'active',
        startedAt: now - 300000, // 5 min ago
        finishedAt: null,
        restEndsAt: null,
        restTotalSeconds: null,
        completed: plan.map((entry) => ({ entry, completedAt: now })),
      }

      await finalizeSession(activeSession, now)

      const saved = await db.sessions.get(record.id)
      expect(saved!.status).toBe('completed')
      expect(saved!.finishedAt).toBe(now)
      expect(saved!.completedSets).toBe(plan.length) // 13
      expect(saved!.durationSeconds).toBe(Math.round(300000 / 1000)) // 300
    })
  })

  describe('abandonSession', () => {
    it('marca abandoned y conserva completedSets', async () => {
      await resetDatabase()
      const { record, plan } = await startSession()

      const activeSession: ActiveSession = {
        sessionId: record.id,
        phaseId: 'adaptacion',
        plan,
        cursor: 0,
        status: 'active',
        startedAt: Date.now(),
        finishedAt: null,
        restEndsAt: null,
        restTotalSeconds: null,
        completed: [],
      }

      await abandonSession(activeSession, Date.now())

      const saved = await db.sessions.get(record.id)
      expect(saved!.status).toBe('abandoned')
      // completedSets should be 0 (initial value, conserved from before)
      expect(saved!.completedSets).toBe(0)
    })
  })

  describe('loadDashboard', () => {
    it('con 8 sesiones completadas consecutivas → completedSessions 8, fase progresión, streak 8, estimateSeconds 1866, completedByPhase.adaptacion 8, lastSession no nulo', async () => {
      // Insert 8 completed sessions with consecutive dates ending today (2026-12-07)
      // For streak=8 with todayKey=2026-12-07, need dates: 2026-11-30 through 2026-12-07
      const dates = [
        '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03',
        '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07'
      ]
      for (let i = 0; i < 8; i++) {
        await addSession({
          id: `s${i}`,
          date: dates[i]!,
          startedAt: Date.now(),
          finishedAt: Date.now(),
          phaseId: 'adaptacion',
          status: 'completed',
          totalSets: 13,
          completedSets: 13,
          durationSeconds: 1360,
        })
      }

      const fixedNow = new Date(2026, 11, 7, 12, 0, 0).getTime()
      const dashboard = await loadDashboard(fixedNow)
      expect(dashboard.completedSessions).toBe(8)
      expect(dashboard.progress.phase.id).toBe('progresion')
      expect(dashboard.streak).toBe(8)
      expect(dashboard.estimateSeconds).toBe(1866)
      expect(dashboard.completedByPhase.adaptacion).toBe(8)
      expect(dashboard.lastSession).not.toBeNull()
    })

    it('DB vacío → 0/adaptación/streak 0/13 plan entries/lastSession null', async () => {
      const dashboard = await loadDashboard(Date.now())
      expect(dashboard.completedSessions).toBe(0)
      expect(dashboard.progress.phase.id).toBe('adaptacion')
      expect(dashboard.streak).toBe(0)
      expect(dashboard.todayPlan).toHaveLength(13)
      expect(dashboard.lastSession).toBeNull()
    })

    it('la estimación refleja la preferencia de descanso guardada', async () => {
      saveRestSeconds(45)
      const dashboard = await loadDashboard(Date.now())

      expect(dashboard.todayPlan[0]!.restAfterSeconds).toBe(45)
      expect(dashboard.estimateSeconds).toBe(820)
    })

    it('no abandona una sesión abierta: el abandono ocurre solo al arrancar la app', async () => {
      await addSession({
        id: 'open',
        date: '2026-12-07',
        startedAt: Date.now(),
        finishedAt: null,
        phaseId: 'adaptacion',
        status: 'active',
        totalSets: 13,
        completedSets: 0,
        durationSeconds: 0,
      })

      await loadDashboard()

      const saved = await db.sessions.get('open')
      expect(saved!.status).toBe('active')
    })
  })

  describe('loadHistory', () => {
    it('loadHistory(2) respeta límite y orden descendente', async () => {
      await resetDatabase()

      const now = Date.now()
      for (let i = 0; i < 3; i++) {
        await addSession({
          id: `h${i}`,
          date: '2026-12-07',
          startedAt: now - i * 100000,
          finishedAt: now - i * 100000 + 300000,
          phaseId: 'adaptacion',
          status: 'completed',
          totalSets: 13,
          completedSets: 13,
          durationSeconds: 300000,
        })
      }

      const recent = await loadHistory(2)
      expect(recent).toHaveLength(2)
      // Most recent should be the one with highest startedAt
      expect(recent[0]!.id).toBe('h0') // startedAt: now
      expect(recent[1]!.id).toBe('h1') // startedAt: now - 100000
    })
  })
})