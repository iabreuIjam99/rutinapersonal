import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { BASE_ROUTINE_IDS, FULL_BODY_MUSCLES, PHASES } from './routine'
import { EXERCISE_CATALOG } from './exerciseCatalog'
import { exercisePhotoSources } from './exercisePhotos'
import { filterCompatibleExercises } from '../engine/workoutBuilder'

describe('offline exercise catalog', () => {
  it('contains 30–40 unique entries and preserves every v1 exercise id', () => {
    const ids = EXERCISE_CATALOG.map(({ id }) => id)

    expect(ids.length).toBeGreaterThanOrEqual(30)
    expect(ids.length).toBeLessThanOrEqual(40)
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
  })

  it('makes every selectable equipment option yield at least one builder exercise', () => {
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
