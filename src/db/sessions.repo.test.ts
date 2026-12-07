import { describe, it, expect, beforeEach } from 'vitest'
import { resetDatabase } from './testing'
import { db } from './db'
import { addSession, addSetLog, countCompletedSessions, listRecentSessions, listCompletedDates, countCompletedByPhase, abandonOpenSessions } from './sessions.repo'
import type { SessionRecord, SetLog } from './types'

describe('MorningForge v1 - Session Repository', () => {
  beforeEach(resetDatabase)

  describe('addSession', () => {
    it('inserts a session and returns its id', async () => {
      const record: SessionRecord = {
        id: 'test-1',
        date: '2026-12-07',
        startedAt: Date.now(),
        finishedAt: null,
        phaseId: 'adaptacion',
        status: 'active',
        totalSets: 0,
        completedSets: 0,
        durationSeconds: 0,
      }
      const id = await addSession(record)
      expect(id).toBe('test-1')

      const saved = await db.sessions.get('test-1')
      expect(saved).toBeDefined()
      expect(saved!.status).toBe('active')
    })
  })

  describe('countCompletedSessions', () => {
    it('counts only status === completed', async () => {
      await addSession({
        id: 's1', date: '2026-12-07', startedAt: Date.now(), finishedAt: Date.now(),
        phaseId: 'adaptacion', status: 'completed', totalSets: 1, completedSets: 1, durationSeconds: 10,
      })
      await addSession({
        id: 's2', date: '2026-12-07', startedAt: Date.now(), finishedAt: null,
        phaseId: 'adaptacion', status: 'active', totalSets: 0, completedSets: 0, durationSeconds: 0,
      })
      await addSession({
        id: 's3', date: '2026-12-07', startedAt: Date.now(), finishedAt: null,
        phaseId: 'adaptacion', status: 'abandoned', totalSets: 0, completedSets: 0, durationSeconds: 0,
      })

      const count = await countCompletedSessions()
      expect(count).toBe(1)
    })
  })

  describe('listRecentSessions', () => {
    it('returns completed only, startedAt desc, respects limit', async () => {
      await addSession({
        id: 'r1', date: '2026-12-07', startedAt: 1000, finishedAt: 2000,
        phaseId: 'adaptacion', status: 'completed', totalSets: 1, completedSets: 1, durationSeconds: 10,
      })
      await addSession({
        id: 'r2', date: '2026-12-07', startedAt: 500, finishedAt: 1500,
        phaseId: 'adaptacion', status: 'completed', totalSets: 1, completedSets: 1, durationSeconds: 10,
      })
      await addSession({
        id: 'r3', date: '2026-12-07', startedAt: 1500, finishedAt: 2500,
        phaseId: 'adaptacion', status: 'active', totalSets: 0, completedSets: 0, durationSeconds: 0,
      })

      const recent = await listRecentSessions(2)
      expect(recent).toHaveLength(2)
      expect(recent[0]!.id).toBe('r1') // startedAt 1000 > 500, so r1 first desc
      expect(recent[1]!.id).toBe('r2')
    })

    it('excludes abandoned sessions', async () => {
      await addSession({
        id: 'a1', date: '2026-12-07', startedAt: Date.now(), finishedAt: null,
        phaseId: 'adaptacion', status: 'abandoned', totalSets: 0, completedSets: 0, durationSeconds: 0,
      })

      const recent = await listRecentSessions(10)
      expect(recent).toHaveLength(0)
    })
  })

  describe('listCompletedDates', () => {
    it('returns unique dates ascending', async () => {
      await addSession({
        id: 'd1', date: '2026-12-07', startedAt: Date.now(), finishedAt: Date.now(),
        phaseId: 'adaptacion', status: 'completed', totalSets: 1, completedSets: 1, durationSeconds: 10,
      })
      await addSession({
        id: 'd2', date: '2026-12-08', startedAt: Date.now(), finishedAt: Date.now(),
        phaseId: 'adaptacion', status: 'completed', totalSets: 1, completedSets: 1, durationSeconds: 10,
      })
      await addSession({
        id: 'd3', date: '2026-12-07', startedAt: Date.now(), finishedAt: Date.now(),
        phaseId: 'adaptacion', status: 'completed', totalSets: 1, completedSets: 1, durationSeconds: 10,
      })

      const dates = await listCompletedDates()
      expect(dates).toEqual(['2026-12-07', '2026-12-08'])
    })

    it('deduplicates dates', async () => {
      await addSession({
        id: 'du1', date: '2026-12-07', startedAt: Date.now(), finishedAt: Date.now(),
        phaseId: 'adaptacion', status: 'completed', totalSets: 1, completedSets: 1, durationSeconds: 10,
      })
      await addSession({
        id: 'du2', date: '2026-12-07', startedAt: Date.now(), finishedAt: Date.now(),
        phaseId: 'adaptacion', status: 'completed', totalSets: 1, completedSets: 1, durationSeconds: 10,
      })

      const dates = await listCompletedDates()
      expect(dates).toEqual(['2026-12-07'])
    })
  })

  describe('countCompletedByPhase', () => {
    it('returns all three phases initialized to 0', async () => {
      const counts = await countCompletedByPhase()
      expect(counts).toHaveProperty('adaptacion')
      expect(counts).toHaveProperty('progresion')
      expect(counts).toHaveProperty('intensidad')
    })

    it('counts completed sessions per phase', async () => {
      await addSession({
        id: 'p1', date: '2026-12-07', startedAt: Date.now(), finishedAt: Date.now(),
        phaseId: 'adaptacion', status: 'completed', totalSets: 1, completedSets: 1, durationSeconds: 10,
      })
      await addSession({
        id: 'p2', date: '2026-12-07', startedAt: Date.now(), finishedAt: Date.now(),
        phaseId: 'adaptacion', status: 'completed', totalSets: 1, completedSets: 1, durationSeconds: 10,
      })
      await addSession({
        id: 'p3', date: '2026-12-07', startedAt: Date.now(), finishedAt: Date.now(),
        phaseId: 'progresion', status: 'completed', totalSets: 1, completedSets: 1, durationSeconds: 10,
      })

      const counts = await countCompletedByPhase()
      expect(counts.adaptacion).toBe(2)
      expect(counts.progresion).toBe(1)
      expect(counts.intensidad).toBe(0)
    })
  })

  describe('abandonOpenSessions', () => {
    it('converts active sessions to abandoned with finishedAt = now', async () => {
      const now = Date.now()
      await addSession({
        id: 'ab1', date: '2026-12-07', startedAt: Date.now(), finishedAt: null,
        phaseId: 'adaptacion', status: 'active', totalSets: 1, completedSets: 1, durationSeconds: 10,
      })
      await addSession({
        id: 'ab2', date: '2026-12-07', startedAt: Date.now(), finishedAt: null,
        phaseId: 'adaptacion', status: 'active', totalSets: 1, completedSets: 1, durationSeconds: 10,
      })
      await addSession({
        id: 'ab3', date: '2026-12-07', startedAt: Date.now(), finishedAt: null,
        phaseId: 'adaptacion', status: 'abandoned', totalSets: 0, completedSets: 0, durationSeconds: 0,
      })

      const modified = await abandonOpenSessions(now)
      expect(modified).toBe(2)

      const s1 = await db.sessions.get('ab1')
      const s2 = await db.sessions.get('ab2')
      const s3 = await db.sessions.get('ab3')

      expect(s1!.status).toBe('abandoned')
      expect(s1!.finishedAt).toBe(now)
      expect(s2!.status).toBe('abandoned')
      expect(s2!.finishedAt).toBe(now)
      expect(s3!.status).toBe('abandoned') // already abandoned, should stay
      expect(s3!.finishedAt).toBeNull() // wasn't changed
    })
  })

  describe('addSetLog', () => {
    it('inserts a set log with autoincrement id and retrieves by sessionId', async () => {
      await addSession({
        id: 'set-1', date: '2026-12-07', startedAt: Date.now(), finishedAt: null,
        phaseId: 'adaptacion', status: 'active', totalSets: 0, completedSets: 0, durationSeconds: 0,
      })

      const log: SetLog = {
        sessionId: 'set-1',
        exerciseId: 'sentadilla-goblet',
        setNumber: 1,
        targetKind: 'reps',
        targetValue: 10,
        completedAt: Date.now(),
        date: '2026-12-07',
      }

      const id = await addSetLog(log)
      expect(typeof id).toBe('number')

      const sets = await db.sets.where('sessionId').equals('set-1').toArray()
      expect(sets).toHaveLength(1)
      expect(sets[0]!.exerciseId).toBe('sentadilla-goblet')
      expect(sets[0]!.setNumber).toBe(1)
    })
  })
})