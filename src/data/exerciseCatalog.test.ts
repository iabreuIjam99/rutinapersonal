import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { BASE_ROUTINE_IDS, FULL_BODY_MUSCLES, PHASES } from './routine'
import { EXERCISE_CATALOG, getExercise } from './exerciseCatalog'
import {
  exerciseDiagramSource,
  exerciseMedia,
  exercisePhotoSources,
} from './exercisePhotos'
import { filterCompatibleExercises } from '../engine/workoutBuilder'

const BENCH_EXERCISES = [
  'press-inclinado-banco',
  'remo-una-mano-banco',
  'press-hombros-sentado-banco',
  'curl-predicador-banco',
  'extension-triceps-sentado-banco',
  'sentadilla-banco-copa',
] as const

describe('offline exercise catalog', () => {
  it('contains 46 unique entries and preserves every v1 exercise id', () => {
    const ids = EXERCISE_CATALOG.map(({ id }) => id)

    expect(ids).toHaveLength(46)
    expect(new Set(ids).size).toBe(ids.length)
    for (const exerciseId of BASE_ROUTINE_IDS) {
      expect(ids).toContain(exerciseId)
    }
    expect(FULL_BODY_MUSCLES).toHaveLength(8)
    expect(EXERCISE_CATALOG.find(({ id }) => id === 'calentamiento')?.builderEligible).toBe(false)
  })

  it('defines compatible equipment, muscles, and targets for every phase', () => {
    const phaseIds = PHASES.map(({ id }) => id)

    for (const exercise of EXERCISE_CATALOG) {
      expect(exercise.name.length).toBeGreaterThan(0)
      expect(exercise.hint.length).toBeGreaterThan(0)
      expect(exercise.primaryMuscle).toBeTruthy()
      expect(exercise.secondaryMuscles).toBeInstanceOf(Array)
      expect(exercise.equipmentOptions.length).toBeGreaterThan(0)

      for (const phaseId of phaseIds) {
        const target = exercise.targetsByPhase[phaseId]
        expect(target.sets).toBeGreaterThan(0)
        if (target.kind === 'reps') expect(target.reps).toBeGreaterThan(0)
        if (target.kind === 'time') expect(target.seconds).toBeGreaterThan(0)
      }
    }
  })

  it('maps all 39 dataset exercises to two local image frames and keeps warm-up SVG-only', () => {
    const withDataset = EXERCISE_CATALOG.filter(({ datasetId }) => datasetId != null)

    expect(withDataset).toHaveLength(39)
    for (const exercise of withDataset) {
      expect(exercisePhotoSources(exercise.id)).toEqual([
        `/exercises/${exercise.id}/0.jpg`,
        `/exercises/${exercise.id}/1.jpg`,
      ])
      expect(existsSync(join(process.cwd(), 'public', 'exercises', exercise.id, '0.jpg'))).toBe(true)
      expect(existsSync(join(process.cwd(), 'public', 'exercises', exercise.id, '1.jpg'))).toBe(true)
    }

    expect(getWarmup()).toBeUndefined()
    expect(exercisePhotoSources('calentamiento')).toBeNull()
    expect(exerciseDiagramSource('calentamiento')).toBeNull()
    expect(exerciseMedia('calentamiento')).toEqual({ kind: 'svg' })
  })

  it('maps the six local bench exercises to one diagram and no frame pair', () => {
    for (const exerciseId of BENCH_EXERCISES) {
      const exercise = getExercise(exerciseId)
      const diagram = `/exercises/${exerciseId}/diagram.jpg`

      expect(exercise.datasetId).toBeUndefined()
      expect(exercise.media).toBe('diagram')
      expect(exercisePhotoSources(exerciseId)).toBeNull()
      expect(exerciseDiagramSource(exerciseId)).toBe(diagram)
      expect(exerciseMedia(exerciseId)).toEqual({ kind: 'diagram', src: diagram })
      expect(
        existsSync(join(process.cwd(), 'public', 'exercises', exerciseId, 'diagram.jpg')),
      ).toBe(true)
    }
  })

  it('adds six low-impact beginner bench exercises requiring bench and dumbbell together', () => {
    const expectedMuscles: Record<
      (typeof BENCH_EXERCISES)[number],
      readonly [string, readonly string[]]
    > = {
      'press-inclinado-banco': ['chest', ['shoulders', 'triceps']],
      'remo-una-mano-banco': ['back', ['biceps']],
      'press-hombros-sentado-banco': ['shoulders', ['triceps']],
      'curl-predicador-banco': ['biceps', []],
      'extension-triceps-sentado-banco': ['triceps', []],
      'sentadilla-banco-copa': ['quadriceps', ['hamstrings-glutes']],
    }

    for (const exerciseId of BENCH_EXERCISES) {
      const exercise = getExercise(exerciseId)
      expect(exercise.impact).toBe('low')
      expect(exercise.equipmentOptions).toEqual([['bench', 'dumbbell']])
      expect(exercise.primaryMuscle).toBe(expectedMuscles[exerciseId][0])
      expect(exercise.secondaryMuscles).toEqual(expectedMuscles[exerciseId][1])
      expect(exercise.builderEligible).not.toBe(false)
      expect(exercise.hint).toMatch(/banco/i)

      for (const phaseId of PHASES.map(({ id }) => id)) {
        const target = exercise.targetsByPhase[phaseId]
        expect(target.sets).toBeGreaterThan(0)
        expect(target.kind).toBe('reps')
      }
    }
  })

  it('requires bench AND dumbbell for the bench exercises in the builder', () => {
    const idsFor = (equipment: readonly ('bench' | 'dumbbell')[]) =>
      filterCompatibleExercises(EXERCISE_CATALOG, equipment, FULL_BODY_MUSCLES).map(
        ({ id }) => id,
      )

    expect(idsFor(['bench'])).not.toEqual(expect.arrayContaining([...BENCH_EXERCISES]))
    expect(idsFor(['dumbbell'])).not.toEqual(expect.arrayContaining([...BENCH_EXERCISES]))
    for (const exerciseId of BENCH_EXERCISES) {
      expect(idsFor(['bench'])).not.toContain(exerciseId)
      expect(idsFor(['dumbbell'])).not.toContain(exerciseId)
      expect(idsFor(['bench', 'dumbbell'])).toContain(exerciseId)
    }
  })

  it('makes every selectable non-bench equipment option yield at least one builder exercise', () => {
    const equipmentIds = [
      'bodyweight',
      'dumbbell',
      'kettlebell',
      'pushup-board',
      'ab-roller',
      'barbell',
      'band',
    ] as const

    for (const equipmentId of equipmentIds) {
      expect(
        filterCompatibleExercises(EXERCISE_CATALOG, [equipmentId], FULL_BODY_MUSCLES).length,
      ).toBeGreaterThan(0)
    }
  })

  it('etiqueta impacto válido y cada grupo tiene al menos 2 ejercicios low elegibles', () => {
    const valid = new Set(['low', 'moderate', 'high'])
    for (const exercise of EXERCISE_CATALOG) {
      expect(valid.has(exercise.impact)).toBe(true)
    }

    for (const muscle of FULL_BODY_MUSCLES) {
      const lowEligible = EXERCISE_CATALOG.filter(
        (exercise) =>
          exercise.primaryMuscle === muscle &&
          exercise.impact === 'low' &&
          exercise.builderEligible !== false,
      )
      expect(lowEligible.length).toBeGreaterThanOrEqual(2)
    }
  })
})

function getWarmup() {
  return EXERCISE_CATALOG.find(({ id }) => id === 'calentamiento')?.datasetId
}
