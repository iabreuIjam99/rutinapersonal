import { describe, it, expect, beforeEach } from 'vitest'
import { buildSessionPlan } from './session'
import { PHASES } from '../data/routine'
import { sessionReducer, currentEntry } from './sessionReducer'
import type { ActiveSession, SessionAction } from './sessionReducer'

const plan = buildSessionPlan(PHASES[0]!)
const FIRST_REST_MS = plan[0]!.restAfterSeconds * 1000

function start(now = 0): ActiveSession {
  return sessionReducer(null, {
    type: 'START',
    sessionId: 'test-session',
    phaseId: 'adaptacion',
    plan,
    now,
  } as SessionAction)!
}

const complete = (now: number): SessionAction => ({ type: 'COMPLETE_SET', now })
const skip = (now: number): SessionAction => ({ type: 'SKIP_REST', now })
const tick = (now: number): SessionAction => ({ type: 'TICK', now })
const adjust = (deltaSeconds: number): SessionAction => ({ type: 'ADJUST_REST', deltaSeconds })

describe('sessionReducer', () => {
  describe('START', () => {
    it('crea una sesión activa con cursor 0 y completed vacío', () => {
      const session = start(1000)
      expect(session.status).toBe('active')
      expect(session.cursor).toBe(0)
      expect(session.completed).toHaveLength(0)
      expect(session.sessionId).toBe('test-session')
      expect(session.phaseId).toBe('adaptacion')
      expect(session.startedAt).toBe(1000)
      expect(session.finishedAt).toBeNull()
      expect(session.restEndsAt).toBeNull()
      expect(session.plan).toHaveLength(13)
    })

    it('cualquier acción sobre estado nulo devuelve null', () => {
      expect(sessionReducer(null, complete(0))).toBeNull()
      expect(sessionReducer(null, skip(0))).toBeNull()
      expect(sessionReducer(null, tick(0))).toBeNull()
      expect(sessionReducer(null, { type: 'RESET' })).toBeNull()
    })

    it('propaga workoutKind recibido en START', () => {
      const session = sessionReducer(null, {
        type: 'START',
        sessionId: 'test-session',
        phaseId: 'adaptacion',
        plan,
        now: 0,
        workoutKind: 'builder',
      } as SessionAction)!
      expect(session.workoutKind).toBe('builder')
    })

    it('sin workoutKind en START la sesión mantiene el campo ausente (base)', () => {
      expect(start(0).workoutKind).toBeUndefined()
    })

    it('propaga programRef recibido en START', () => {
      const programRef = { programId: 'cuerpo-completo-casa', sessionId: 'w1-s1' }
      const session = sessionReducer(null, {
        type: 'START',
        sessionId: 'test-session',
        phaseId: 'adaptacion',
        plan,
        now: 0,
        programRef,
      } as SessionAction)!
      expect(session.programRef).toEqual(programRef)
    })

    it('sin programRef en START la sesión mantiene el campo ausente', () => {
      expect(start(0).programRef).toBeUndefined()
    })

    it('START sobre estado existente propaga programRef', () => {
      const programRef = { programId: 'titan-core-espalda', sessionId: 'w2-s3' }
      const next = sessionReducer(start(0), {
        type: 'START',
        sessionId: 'test-session',
        phaseId: 'adaptacion',
        plan,
        now: 100,
        programRef,
      } as SessionAction)!
      expect(next.programRef).toEqual(programRef)
    })
  })

  describe('COMPLETE_SET', () => {
    let session: ActiveSession

    beforeEach(() => {
      session = start(0)
    })

    it('completa la primera serie y pasa a resting con restEndsAt', () => {
      const result = sessionReducer(session, complete(100))!
      expect(result.status).toBe('resting')
      expect(result.cursor).toBe(0)
      expect(result.restEndsAt).toBe(100 + FIRST_REST_MS)
      expect(result.restTotalSeconds).toBe(plan[0]!.restAfterSeconds)
      expect(result.completed).toHaveLength(1)
      expect(result.completed[0]!.entry).toBe(plan[0])
      expect(result.completed[0]!.completedAt).toBe(100)
      expect(result.finishedAt).toBeNull()
    })

    it('completar la última entrada termina la sesión sin descanso', () => {
      const atLast: ActiveSession = { ...session, cursor: plan.length - 1 }
      const result = sessionReducer(atLast, complete(5000))!
      expect(result.status).toBe('finished')
      expect(result.finishedAt).toBe(5000)
      expect(result.restEndsAt).toBeNull()
      expect(result.completed).toHaveLength(1)
    })

    it('con restAfterSeconds 0 y no última avanza el cursor sin descanso', () => {
      const zeroRestPlan = [
        { ...plan[0]!, restAfterSeconds: 0, isLastOfSession: false },
        { ...plan[1]!, restAfterSeconds: 0, isLastOfSession: true },
      ]
      const custom: ActiveSession = { ...session, plan: zeroRestPlan, cursor: 0 }
      const result = sessionReducer(custom, complete(100))!
      expect(result.status).toBe('active')
      expect(result.cursor).toBe(1)
      expect(result.restEndsAt).toBeNull()
    })

    it('se ignora en resting (mismo objeto de estado)', () => {
      const resting = sessionReducer(session, complete(100))!
      expect(sessionReducer(resting, complete(200))).toBe(resting)
    })

    it('se ignora en finished (mismo objeto de estado)', () => {
      const finished: ActiveSession = { ...session, status: 'finished', finishedAt: 0 }
      expect(sessionReducer(finished, complete(200))).toBe(finished)
    })
  })

  describe('SKIP_REST', () => {
    it('en resting avanza cursor, vuelve a active y limpia restEndsAt', () => {
      const resting = sessionReducer(start(0), complete(100))!
      const result = sessionReducer(resting, skip(200))!
      expect(result.status).toBe('active')
      expect(result.cursor).toBe(1)
      expect(result.restEndsAt).toBeNull()
      expect(result.restTotalSeconds).toBeNull()
    })

    it('se ignora en active', () => {
      const active = start(0)
      expect(sessionReducer(active, skip(0))).toBe(active)
    })

    it('se ignora en finished', () => {
      const finished: ActiveSession = { ...start(0), status: 'finished', finishedAt: 0 }
      expect(sessionReducer(finished, skip(0))).toBe(finished)
    })
  })

  describe('ADJUST_REST', () => {
    it('extiende el descanso en curso sin mover el cursor', () => {
      const resting = sessionReducer(start(0), complete(100))!
      const result = sessionReducer(resting, adjust(15))!

      expect(result.status).toBe('resting')
      expect(result.cursor).toBe(0)
      expect(result.restTotalSeconds).toBe(resting.restTotalSeconds! + 15)
      expect(result.restEndsAt).toBe(resting.restEndsAt! + 15_000)
    })

    it('acorta el descanso en curso', () => {
      const resting = sessionReducer(start(0), complete(100))!
      const result = sessionReducer(resting, adjust(-15))!

      expect(result.restTotalSeconds).toBe(resting.restTotalSeconds! - 15)
      expect(result.restEndsAt).toBe(resting.restEndsAt! - 15_000)
    })

    it('no baja del mínimo de 15 segundos', () => {
      const resting: ActiveSession = {
        ...sessionReducer(start(0), complete(100))!,
        restTotalSeconds: 20,
        restEndsAt: 20_000,
      }
      const result = sessionReducer(resting, adjust(-15))!

      expect(result.restTotalSeconds).toBe(15)
      expect(result.restEndsAt).toBe(15_000)
    })

    it('no supera el máximo de 300 segundos', () => {
      const resting: ActiveSession = {
        ...sessionReducer(start(0), complete(100))!,
        restTotalSeconds: 295,
        restEndsAt: 295_000,
      }
      const result = sessionReducer(resting, adjust(15))!

      expect(result.restTotalSeconds).toBe(300)
      expect(result.restEndsAt).toBe(300_000)
    })

    it('se ignora fuera de resting', () => {
      const active = start(0)
      expect(sessionReducer(active, adjust(15))).toBe(active)
      const finished: ActiveSession = { ...active, status: 'finished', finishedAt: 0 }
      expect(sessionReducer(finished, adjust(15))).toBe(finished)
    })

    it('se ignora con un delta no finito', () => {
      const resting = sessionReducer(start(0), complete(100))!
      expect(sessionReducer(resting, adjust(Number.NaN))).toBe(resting)
    })
  })

  describe('TICK', () => {
    it('antes de restEndsAt no cambia nada', () => {
      const resting = sessionReducer(start(0), complete(100))!
      const result = sessionReducer(resting, tick(resting.restEndsAt! - 1))
      expect(result).toBe(resting)
    })

    it('justo en restEndsAt avanza a active', () => {
      const resting = sessionReducer(start(0), complete(100))!
      const result = sessionReducer(resting, tick(resting.restEndsAt!))!
      expect(result.status).toBe('active')
      expect(result.cursor).toBe(1)
      expect(result.restEndsAt).toBeNull()
      expect(result.restTotalSeconds).toBeNull()
    })

    it('muy después de restEndsAt avanza igualmente (throttling)', () => {
      const resting = sessionReducer(start(0), complete(100))!
      const result = sessionReducer(resting, tick(resting.restEndsAt! + 600_000))!
      expect(result.status).toBe('active')
      expect(result.cursor).toBe(1)
    })

    it('se ignora en active y en finished', () => {
      const active = start(0)
      expect(sessionReducer(active, tick(0))).toBe(active)
      const finished: ActiveSession = { ...active, status: 'finished', finishedAt: 0 }
      expect(sessionReducer(finished, tick(0))).toBe(finished)
    })
  })

  describe('RESET', () => {
    it('devuelve null', () => {
      expect(sessionReducer(start(0), { type: 'RESET' })).toBeNull()
    })
  })

  describe('currentEntry', () => {
    it('retorna la entrada del cursor', () => {
      expect(currentEntry(start(0))).toBe(plan[0])
    })

    it('retorna null cuando la sesión terminó', () => {
      const finished: ActiveSession = { ...start(0), status: 'finished', finishedAt: 0 }
      expect(currentEntry(finished)).toBeNull()
    })

    it('retorna null con cursor fuera de límites', () => {
      const outOfBounds: ActiveSession = { ...start(0), cursor: plan.length }
      expect(currentEntry(outOfBounds)).toBeNull()
      expect(currentEntry({ ...start(0), cursor: -1 })).toBeNull()
    })
  })
})
