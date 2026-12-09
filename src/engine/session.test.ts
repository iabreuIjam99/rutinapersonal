import { describe, it, expect } from 'vitest'
import {
  SECONDS_PER_REP,
  buildSessionPlan,
  estimateSessionSeconds,
  type PlanEntry,
} from './session'
import { PHASES } from '../data/routine'

describe('session.ts', () => {
  describe('SECONDS_PER_REP', () => {
    it('es 3', () => {
      expect(SECONDS_PER_REP).toBe(3)
    })
  })

  describe('PlanEntry', () => {
    it('tiene los campos correctos', () => {
      const entry: PlanEntry = {
        exerciseId: 'calentamiento',
        setNumber: 1,
        setsTotal: 1,
        target: { kind: 'reps', sets: 1, reps: 10 },
        restAfterSeconds: 90,
        isLastOfSession: false,
      }
      expect(entry.exerciseId).toBe('calentamiento')
      expect(entry.setNumber).toBe(1)
      expect(entry.setsTotal).toBe(1)
      expect(entry.target.kind).toBe('reps')
      expect(entry.restAfterSeconds).toBe(90)
      expect(entry.isLastOfSession).toBe(false)
    })
  })

  describe('buildSessionPlan', () => {
    it('fase adaptación tiene 13 entradas', () => {
      expect(buildSessionPlan(PHASES[0]!)).toHaveLength(13)
    })

    it('fase progresión tiene 19 entradas', () => {
      expect(buildSessionPlan(PHASES[1]!)).toHaveLength(19)
    })

    it('fase intensidad tiene 19 entradas', () => {
      expect(buildSessionPlan(PHASES[2]!)).toHaveLength(19)
    })

    it('la primera entrada es calentamiento serie 1 de 1', () => {
      const plan = buildSessionPlan(PHASES[0]!)
      expect(plan[0]!.exerciseId).toBe('calentamiento')
      expect(plan[0]!.setNumber).toBe(1)
      expect(plan[0]!.setsTotal).toBe(1)
    })

    it('la segunda y tercera entradas son sentadilla-goblet serie 1 y 2 de 2', () => {
      const plan = buildSessionPlan(PHASES[0]!)
      expect(plan[1]!.exerciseId).toBe('sentadilla-goblet')
      expect(plan[1]!.setNumber).toBe(1)
      expect(plan[1]!.setsTotal).toBe(2)
      expect(plan[2]!.exerciseId).toBe('sentadilla-goblet')
      expect(plan[2]!.setNumber).toBe(2)
      expect(plan[2]!.setsTotal).toBe(2)
    })

    it('la cuarta entrada es remo-una-mano serie 1 de 2', () => {
      const plan = buildSessionPlan(PHASES[0]!)
      expect(plan[3]!.exerciseId).toBe('remo-una-mano')
      expect(plan[3]!.setNumber).toBe(1)
      expect(plan[3]!.setsTotal).toBe(2)
    })

    it('cada entrada salvo la última lleva restAfterSeconds de la fase', () => {
      const plan = buildSessionPlan(PHASES[0]!)
      for (let i = 0; i < plan.length - 1; i++) {
        expect(plan[i]!.restAfterSeconds).toBe(PHASES[0]!.restSeconds)
      }
      expect(plan[plan.length - 1]!.restAfterSeconds).toBe(0)
    })

    it('la última entrada tiene isLastOfSession true y restAfterSeconds 0', () => {
      const plan = buildSessionPlan(PHASES[0]!)
      const last = plan[plan.length - 1]!
      expect(last.isLastOfSession).toBe(true)
      expect(last.restAfterSeconds).toBe(0)
    })

    it('fase progresión: segunda entrada sentadilla-goblet serie 1 de 3 y tercera serie 2 de 3', () => {
      const plan = buildSessionPlan(PHASES[1]!)
      expect(plan[1]!.exerciseId).toBe('sentadilla-goblet')
      expect(plan[1]!.setNumber).toBe(1)
      expect(plan[1]!.setsTotal).toBe(3)
      expect(plan[2]!.exerciseId).toBe('sentadilla-goblet')
      expect(plan[2]!.setNumber).toBe(2)
      expect(plan[2]!.setsTotal).toBe(3)
    })

    it('fase intensidad: segunda entrada sentadilla-goblet serie 1 de 3 y tercera serie 2 de 3', () => {
      const plan = buildSessionPlan(PHASES[2]!)
      expect(plan[1]!.exerciseId).toBe('sentadilla-goblet')
      expect(plan[1]!.setNumber).toBe(1)
      expect(plan[1]!.setsTotal).toBe(3)
      expect(plan[2]!.exerciseId).toBe('sentadilla-goblet')
      expect(plan[2]!.setNumber).toBe(2)
      expect(plan[2]!.setsTotal).toBe(3)
    })

    it('construye solo los ejercicios seleccionados y conserva su orden', () => {
      const plan = buildSessionPlan(PHASES[0]!, ['rueda-abdominal', 'sentadilla-goblet'])

      expect(plan.map(({ exerciseId }) => exerciseId)).toEqual([
        'rueda-abdominal',
        'rueda-abdominal',
        'sentadilla-goblet',
        'sentadilla-goblet',
      ])
      expect(plan.at(-1)?.restAfterSeconds).toBe(0)
      expect(plan.slice(0, -1).every(({ restAfterSeconds }) => restAfterSeconds === 90)).toBe(true)
    })

    it('toma los objetivos de fase del catálogo para ejercicios del constructor', () => {
      const adaptation = buildSessionPlan(PHASES[0]!, ['flexion-inclinada'])
      const progression = buildSessionPlan(PHASES[1]!, ['flexion-inclinada'])

      expect(adaptation).toHaveLength(2)
      expect(adaptation[0]).toMatchObject({
        exerciseId: 'flexion-inclinada',
        target: { kind: 'reps', sets: 2, reps: 8 },
      })
      expect(progression).toHaveLength(3)
      expect(progression[0]).toMatchObject({
        exerciseId: 'flexion-inclinada',
        target: { kind: 'reps', sets: 3, reps: 10 },
      })
      expect(progression.at(-1)?.restAfterSeconds).toBe(0)
    })
    it('usa el descanso indicado en lugar del de la fase', () => {
      const plan = buildSessionPlan(PHASES[0]!, ['sentadilla-goblet'], 45)

      expect(plan.slice(0, -1).every(({ restAfterSeconds }) => restAfterSeconds === 45)).toBe(true)
      expect(plan.at(-1)?.restAfterSeconds).toBe(0)
    })
  })

  describe('estimateSessionSeconds', () => {
    it('refleja el descanso elegido por el usuario', () => {
      expect(estimateSessionSeconds(buildSessionPlan(PHASES[0]!, undefined, 45))).toBe(820)
    })
    it('fase adaptación es 1360', () => {
      expect(estimateSessionSeconds(buildSessionPlan(PHASES[0]!))).toBe(1360)
    })

    it('fase progresión es 1866', () => {
      expect(estimateSessionSeconds(buildSessionPlan(PHASES[1]!))).toBe(1866)
    })

    it('fase intensidad es 1731', () => {
      expect(estimateSessionSeconds(buildSessionPlan(PHASES[2]!))).toBe(1731)
    })
  })
})
