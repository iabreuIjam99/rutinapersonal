import { describe, expect, it } from 'vitest'
import {
  filterCompatibleExercises,
  generateWorkout,
  moveExercise,
  replacementOptions,
  toggleFullBody,
} from './workoutBuilder'
import type { BuilderExercise } from '../data/routine'

const catalog: readonly BuilderExercise[] = [
  {
    id: 'sentadilla-goblet',
    primaryMuscle: 'quadriceps',
    equipmentOptions: [['dumbbell'], ['kettlebell']],
  },
  {
    id: 'remo-una-mano',
    primaryMuscle: 'back',
    equipmentOptions: [['dumbbell'], ['kettlebell']],
  },
  {
    id: 'press-suelo',
    primaryMuscle: 'chest',
    equipmentOptions: [['dumbbell']],
  },
  {
    id: 'flexiones-tabla',
    primaryMuscle: 'chest',
    equipmentOptions: [['bodyweight'], ['pushup-board']],
  },
  {
    id: 'plancha-core',
    primaryMuscle: 'core',
    equipmentOptions: [['bodyweight']],
  },
  {
    id: 'rueda-abdominal',
    primaryMuscle: 'core',
    equipmentOptions: [['ab-roller']],
  },
  {
    id: 'calentamiento',
    primaryMuscle: 'shoulders',
    equipmentOptions: [['bodyweight']],
    builderEligible: false,
  },
]

const equipment = ['bodyweight', 'dumbbell', 'ab-roller'] as const
const muscles = ['chest', 'back', 'quadriceps', 'core'] as const

describe('workout builder engine', () => {
  it('filters by selected primary muscles and any fully available equipment option', () => {
    const compatible = filterCompatibleExercises(catalog, equipment, muscles)

    expect(compatible.map(({ id }) => id)).toEqual([
      'sentadilla-goblet',
      'remo-una-mano',
      'press-suelo',
      'flexiones-tabla',
      'plancha-core',
      'rueda-abdominal',
    ])
  })

  it('requires bodyweight exercises to have bodyweight selected', () => {
    const compatible = filterCompatibleExercises(catalog, ['dumbbell'], muscles)

    expect(compatible.map(({ id }) => id)).toEqual([
      'sentadilla-goblet',
      'remo-una-mano',
      'press-suelo',
    ])

    expect(
      filterCompatibleExercises(
        [{ ...catalog[0]!, equipmentOptions: [[]] }],
        ['dumbbell'],
        ['quadriceps'],
      ),
    ).toEqual([])
  })

  it('does not offer the warm-up-only movement as a generated exercise', () => {
    expect(
      filterCompatibleExercises(catalog, ['bodyweight'], ['shoulders']),
    ).toEqual([])
  })

  it('treats a push-up board as bodyweight support', () => {
    const compatible = filterCompatibleExercises(catalog, ['pushup-board'], ['core'])
    expect(compatible.map(({ id }) => id)).toEqual(['plancha-core'])
  })

  it('supports barbell as an alternative when an exercise declares it', () => {
    const barbellCatalog: readonly BuilderExercise[] = [
      {
        id: 'peso-muerto-rumano',
        primaryMuscle: 'hamstrings-glutes',
        equipmentOptions: [['dumbbell'], ['barbell']],
      },
    ]

    expect(
      filterCompatibleExercises(barbellCatalog, ['barbell'], ['hamstrings-glutes']).map(
        ({ id }) => id,
      ),
    ).toEqual(['peso-muerto-rumano'])
    expect(filterCompatibleExercises(barbellCatalog, ['band'], ['hamstrings-glutes'])).toEqual([])
  })

  it('generates a balanced 5–7 exercise plan without duplicates', () => {
    const result = generateWorkout(catalog, equipment, muscles, () => 0)

    expect(result.status).toBe('ready')
    if (result.status !== 'ready') return

    expect(result.exerciseIds.length).toBeGreaterThanOrEqual(5)
    expect(result.exerciseIds.length).toBeLessThanOrEqual(7)
    expect(new Set(result.exerciseIds).size).toBe(result.exerciseIds.length)
    expect(new Set(result.exerciseIds.map((id) =>
      catalog.find((exercise) => exercise.id === id)?.primaryMuscle,
    ))).toEqual(new Set(muscles))
  })

  it('keeps a full plan when the injected random source returns its upper bound', () => {
    const result = generateWorkout(catalog, equipment, muscles, () => 1)

    expect(result.status).toBe('ready')
    if (result.status === 'ready') {
      expect(result.exerciseIds).toHaveLength(6)
      expect(new Set(result.exerciseIds).size).toBe(6)
    }
  })

  it('reports insufficient compatible exercises instead of producing fewer than five', () => {
    const result = generateWorkout(catalog.slice(0, 4), equipment, muscles, () => 0)

    expect(result).toEqual({
      status: 'insufficient',
      availableIds: [
        'sentadilla-goblet',
        'remo-una-mano',
        'press-suelo',
        'flexiones-tabla',
      ],
    })
  })

  it('offers only unused alternatives for the same primary muscle and available equipment', () => {
    expect(
      replacementOptions(
        catalog,
        'press-suelo',
        ['press-suelo', 'flexiones-tabla'],
        equipment,
        muscles,
      ),
    ).toEqual([])

    expect(
      replacementOptions(catalog, 'press-suelo', ['press-suelo'], equipment, muscles),
    ).toEqual(['flexiones-tabla'])

    expect(
      replacementOptions(catalog, 'flexiones-tabla', ['flexiones-tabla'], equipment, muscles),
    ).toEqual(['press-suelo'])
  })

  it('moves an exercise one position and leaves the list unchanged at its boundaries', () => {
    const ids = ['sentadilla-goblet', 'remo-una-mano', 'plancha-core'] as const

    expect(moveExercise(ids, 1, -1)).toEqual([
      'remo-una-mano',
      'sentadilla-goblet',
      'plancha-core',
    ])
    expect(moveExercise(ids, 0, -1)).toEqual(ids)
    expect(moveExercise(ids, 2, 1)).toEqual(ids)
  })

  it('selects all eight groups or clears the set when Full Body is already selected', () => {
    const allMuscles = [
      'chest',
      'back',
      'shoulders',
      'biceps',
      'triceps',
      'core',
      'quadriceps',
      'hamstrings-glutes',
    ] as const

    expect(toggleFullBody(['chest'])).toEqual(allMuscles)
    expect(toggleFullBody(allMuscles)).toEqual([])
  })
})
