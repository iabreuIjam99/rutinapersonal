import { describe, it, expect } from 'vitest'
import { EXERCISES, PHASES, SESSIONS_PER_PHASE } from './routine'
import type { ExerciseId, Phase } from './routine'

const EXERCISE_IDS: readonly ExerciseId[] = [
  'calentamiento',
  'sentadilla-goblet',
  'remo-una-mano',
  'press-suelo',
  'flexiones-tabla',
  'plancha-core',
  'rueda-abdominal',
]

const EXERCISE_NAMES: readonly string[] = [
  'Calentamiento (hombros, cadera, rodillas)',
  'Sentadilla Goblet (mancuerna/kettlebell)',
  'Remo a una mano (por lado)',
  'Press de suelo (mancuernas)',
  'Flexiones en tabla (rodillas/inclinadas)',
  'Plancha de core',
  'Rueda abdominal (rango corto)',
]

describe('MorningForge v1 - Routine data', () => {
  describe('EXERCISES', () => {
    it('has exactly the 7 spec exercises in the correct order', () => {
      expect(EXERCISES).toHaveLength(7)
      expect(EXERCISES.map((exercise) => exercise.id)).toEqual(EXERCISE_IDS)
    })

    it('uses the exact spec names, parentheses included', () => {
      expect(EXERCISES.map((exercise) => exercise.name)).toEqual(EXERCISE_NAMES)
    })

    it('every exercise has a non-empty hint and a real icon component', () => {
      for (const exercise of EXERCISES) {
        expect(exercise.hint.trim().length).toBeGreaterThan(0)
        expect(exercise.icon).toBeTruthy()
        expect(exercise.icon).not.toBeNull()
      }
    })
  })

  describe('PHASES', () => {
    it('has exactly 3 phases in order adaptacion / progresion / intensidad', () => {
      expect(PHASES).toHaveLength(3)
      expect(PHASES.map((phase) => phase.id)).toEqual([
        'adaptacion',
        'progresion',
        'intensidad',
      ])
    })

    it('phase order values are 0 / 1 / 2', () => {
      expect(PHASES[0]!.order).toBe(0)
      expect(PHASES[1]!.order).toBe(1)
      expect(PHASES[2]!.order).toBe(2)
    })

    it('phase labels and taglines match the spec', () => {
      expect(PHASES[0]!.label).toBe('Adaptación')
      expect(PHASES[0]!.tagline).toBe('Aprende la técnica con equipo')
      expect(PHASES[1]!.label).toBe('Progresión')
      expect(PHASES[1]!.tagline).toBe('Más series, misma calidad')
      expect(PHASES[2]!.label).toBe('Intensidad')
      expect(PHASES[2]!.tagline).toBe('Consolida fuerza y control')
    })

    it('phase restSeconds are exactly 90 / 75 / 60', () => {
      expect(PHASES[0]!.restSeconds).toBe(90)
      expect(PHASES[1]!.restSeconds).toBe(75)
      expect(PHASES[2]!.restSeconds).toBe(60)
    })

    it('every phase has targets for exactly the 7 exercise ids', () => {
      for (const phase of PHASES) {
        expect(Object.keys(phase.targets).sort()).toEqual([...EXERCISE_IDS].sort())
        for (const exerciseId of EXERCISE_IDS) {
          expect(phase.targets[exerciseId]).toBeDefined()
        }
      }
    })

    it('calentamiento is { kind: reps, sets: 1, reps: 10 } in all three phases', () => {
      expect(PHASES[0]!.targets.calentamiento).toEqual({ kind: 'reps', sets: 1, reps: 10 })
      expect(PHASES[1]!.targets.calentamiento).toEqual({ kind: 'reps', sets: 1, reps: 10 })
      expect(PHASES[2]!.targets.calentamiento).toEqual({ kind: 'reps', sets: 1, reps: 10 })
    })

    it('sentadilla-goblet is 2x8 / 3x10 / 3x12', () => {
      expect(PHASES[0]!.targets['sentadilla-goblet']).toEqual({
        kind: 'reps',
        sets: 2,
        reps: 8,
      })
      expect(PHASES[1]!.targets['sentadilla-goblet']).toEqual({
        kind: 'reps',
        sets: 3,
        reps: 10,
      })
      expect(PHASES[2]!.targets['sentadilla-goblet']).toEqual({
        kind: 'reps',
        sets: 3,
        reps: 12,
      })
    })

    it('remo-una-mano is 2x8 / 3x10 / 3x12', () => {
      expect(PHASES[0]!.targets['remo-una-mano']).toEqual({
        kind: 'reps',
        sets: 2,
        reps: 8,
      })
      expect(PHASES[1]!.targets['remo-una-mano']).toEqual({
        kind: 'reps',
        sets: 3,
        reps: 10,
      })
      expect(PHASES[2]!.targets['remo-una-mano']).toEqual({
        kind: 'reps',
        sets: 3,
        reps: 12,
      })
    })

    it('press-suelo is 2x8 / 3x10 / 3x12', () => {
      expect(PHASES[0]!.targets['press-suelo']).toEqual({
        kind: 'reps',
        sets: 2,
        reps: 8,
      })
      expect(PHASES[1]!.targets['press-suelo']).toEqual({
        kind: 'reps',
        sets: 3,
        reps: 10,
      })
      expect(PHASES[2]!.targets['press-suelo']).toEqual({
        kind: 'reps',
        sets: 3,
        reps: 12,
      })
    })

    it('flexiones-tabla is 2x6 / 3x8 / 3x10', () => {
      expect(PHASES[0]!.targets['flexiones-tabla']).toEqual({
        kind: 'reps',
        sets: 2,
        reps: 6,
      })
      expect(PHASES[1]!.targets['flexiones-tabla']).toEqual({
        kind: 'reps',
        sets: 3,
        reps: 8,
      })
      expect(PHASES[2]!.targets['flexiones-tabla']).toEqual({
        kind: 'reps',
        sets: 3,
        reps: 10,
      })
    })

    it('plancha-core is 2x20s / 3x30s / 3x45s', () => {
      expect(PHASES[0]!.targets['plancha-core']).toEqual({
        kind: 'time',
        sets: 2,
        seconds: 20,
      })
      expect(PHASES[1]!.targets['plancha-core']).toEqual({
        kind: 'time',
        sets: 3,
        seconds: 30,
      })
      expect(PHASES[2]!.targets['plancha-core']).toEqual({
        kind: 'time',
        sets: 3,
        seconds: 45,
      })
    })

    it('rueda-abdominal is 2x5 / 3x6 / 3x8', () => {
      expect(PHASES[0]!.targets['rueda-abdominal']).toEqual({
        kind: 'reps',
        sets: 2,
        reps: 5,
      })
      expect(PHASES[1]!.targets['rueda-abdominal']).toEqual({
        kind: 'reps',
        sets: 3,
        reps: 6,
      })
      expect(PHASES[2]!.targets['rueda-abdominal']).toEqual({
        kind: 'reps',
        sets: 3,
        reps: 8,
      })
    })

    it('total sets per phase are 13 / 19 / 19', () => {
      const totalSets = (phase: Phase): number =>
        Object.values(phase.targets).reduce((sum, target) => sum + target.sets, 0)

      expect(totalSets(PHASES[0]!)).toBe(13)
      expect(totalSets(PHASES[1]!)).toBe(19)
      expect(totalSets(PHASES[2]!)).toBe(19)
    })

    it('every sets, rest and target value is greater than zero', () => {
      for (const phase of PHASES) {
        expect(phase.restSeconds).toBeGreaterThan(0)
        for (const exerciseId of EXERCISE_IDS) {
          const target = phase.targets[exerciseId]
          expect(target.sets).toBeGreaterThan(0)
          if (target.kind === 'reps') {
            expect(target.reps).toBeGreaterThan(0)
          } else {
            expect(target.seconds).toBeGreaterThan(0)
          }
        }
      }
    })
  })

  describe('SESSIONS_PER_PHASE', () => {
    it('is exactly 8', () => {
      expect(SESSIONS_PER_PHASE).toBe(8)
    })
  })
})
