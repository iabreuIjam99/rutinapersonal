import { describe, expect, it } from 'vitest'
import {
  BASE_ROUTINE_IDS,
  PHASES,
  SESSIONS_PER_PHASE,
  type BaseExerciseId,
  type ExerciseTarget,
  type PhaseId,
} from './routine'
import { EXERCISE_CATALOG, getExercise } from './exerciseCatalog'

const BASE_IDS: readonly BaseExerciseId[] = [
  'calentamiento',
  'sentadilla-goblet',
  'remo-una-mano',
  'press-suelo',
  'flexiones-tabla',
  'plancha-core',
  'rueda-abdominal',
]

const BASE_NAMES = [
  'Calentamiento (hombros, cadera, rodillas)',
  'Sentadilla Goblet (mancuerna/kettlebell)',
  'Remo a una mano (por lado)',
  'Press de suelo (mancuernas)',
  'Flexiones en tabla (rodillas/inclinadas)',
  'Plancha de core',
  'Rueda abdominal (rango corto)',
]

const baseTarget = (
  kind: ExerciseTarget['kind'],
  sets: number,
  value: number,
): ExerciseTarget =>
  kind === 'time'
    ? { kind, sets, seconds: value }
    : { kind, sets, reps: value }

describe('MorningForge routine and phases', () => {
  it('keeps the seven v1 exercises and their exact order and Spanish names', () => {
    expect(BASE_ROUTINE_IDS).toEqual(BASE_IDS)
    expect(BASE_ROUTINE_IDS.map((id) => getExercise(id).name)).toEqual(BASE_NAMES)
  })

  it('keeps all v1 exercise hints and icons available from the shared catalog', () => {
    for (const id of BASE_IDS) {
      const exercise = getExercise(id)
      expect(exercise.hint.trim()).not.toBe('')
      expect(exercise.icon).toBeTruthy()
    }
  })

  it('has the three phases in order with the preserved labels and rests', () => {
    expect(PHASES).toHaveLength(3)
    expect(PHASES.map(({ id, order }) => [id, order])).toEqual([
      ['adaptacion', 0],
      ['progresion', 1],
      ['intensidad', 2],
    ])
    expect(PHASES.map(({ label, tagline, restSeconds }) => [label, tagline, restSeconds])).toEqual([
      ['Adaptación', 'Aprende la técnica con equipo', 90],
      ['Progresión', 'Más series, misma calidad', 75],
      ['Intensidad', 'Consolida fuerza y control', 60],
    ])
  })

  it('preserves every exact v1 target across all phases in the shared catalog', () => {
    const expected: Record<BaseExerciseId, Record<PhaseId, ExerciseTarget>> = {
      calentamiento: {
        adaptacion: baseTarget('reps', 1, 10),
        progresion: baseTarget('reps', 1, 10),
        intensidad: baseTarget('reps', 1, 10),
      },
      'sentadilla-goblet': {
        adaptacion: baseTarget('reps', 2, 8),
        progresion: baseTarget('reps', 3, 10),
        intensidad: baseTarget('reps', 3, 12),
      },
      'remo-una-mano': {
        adaptacion: baseTarget('reps', 2, 8),
        progresion: baseTarget('reps', 3, 10),
        intensidad: baseTarget('reps', 3, 12),
      },
      'press-suelo': {
        adaptacion: baseTarget('reps', 2, 8),
        progresion: baseTarget('reps', 3, 10),
        intensidad: baseTarget('reps', 3, 12),
      },
      'flexiones-tabla': {
        adaptacion: baseTarget('reps', 2, 6),
        progresion: baseTarget('reps', 3, 8),
        intensidad: baseTarget('reps', 3, 10),
      },
      'plancha-core': {
        adaptacion: baseTarget('time', 2, 20),
        progresion: baseTarget('time', 3, 30),
        intensidad: baseTarget('time', 3, 45),
      },
      'rueda-abdominal': {
        adaptacion: baseTarget('reps', 2, 5),
        progresion: baseTarget('reps', 3, 6),
        intensidad: baseTarget('reps', 3, 8),
      },
    }

    for (const id of BASE_IDS) {
      expect(getExercise(id).targetsByPhase).toEqual(expected[id])
    }
  })

  it('retains the base routine totals of 13 / 19 / 19 sets', () => {
    const totals = PHASES.map(({ id }) =>
      BASE_ROUTINE_IDS.reduce((sum, exerciseId) => sum + getExercise(exerciseId).targetsByPhase[id].sets, 0),
    )

    expect(totals).toEqual([13, 19, 19])
  })

  it('uses the documented 8 completed sessions per phase', () => {
    expect(SESSIONS_PER_PHASE).toBe(8)
  })

  it('provides valid positive targets for every catalog entry and phase', () => {
    const phaseIds = PHASES.map(({ id }) => id)
    expect(EXERCISE_CATALOG).toHaveLength(40)

    for (const exercise of EXERCISE_CATALOG) {
      expect(exercise.equipmentOptions.length).toBeGreaterThan(0)
      expect(exercise.primaryMuscle).toBeTruthy()
      expect(exercise.secondaryMuscles).toBeInstanceOf(Array)

      for (const phaseId of phaseIds) {
        const target = exercise.targetsByPhase[phaseId]
        expect(target.sets).toBeGreaterThan(0)
        if (target.kind === 'reps') expect(target.reps).toBeGreaterThan(0)
        else expect(target.seconds).toBeGreaterThan(0)
      }
    }
  })
})
