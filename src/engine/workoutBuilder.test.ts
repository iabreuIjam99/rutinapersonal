import { describe, expect, it } from 'vitest'
import {
  filterCompatibleExercises,
  generateWorkout,
  moveExercise,
  recalculatePlanForImpact,
  replacementOptions,
  toggleFullBody,
} from './workoutBuilder'
import type { BuilderExercise } from '../data/routine'

const catalog: readonly BuilderExercise[] = [
  {
    id: 'sentadilla-goblet',
    primaryMuscle: 'quadriceps',
    equipmentOptions: [['dumbbell'], ['kettlebell']],
    impact: 'low',
  },
  {
    id: 'remo-una-mano',
    primaryMuscle: 'back',
    equipmentOptions: [['dumbbell'], ['kettlebell']],
    impact: 'low',
  },
  {
    id: 'press-suelo',
    primaryMuscle: 'chest',
    equipmentOptions: [['dumbbell']],
    impact: 'low',
  },
  {
    id: 'flexiones-tabla',
    primaryMuscle: 'chest',
    equipmentOptions: [['bodyweight'], ['pushup-board']],
    impact: 'moderate',
  },
  {
    id: 'plancha-core',
    primaryMuscle: 'core',
    equipmentOptions: [['bodyweight']],
    impact: 'low',
  },
  {
    id: 'rueda-abdominal',
    primaryMuscle: 'core',
    equipmentOptions: [['ab-roller']],
    impact: 'moderate',
  },
  {
    id: 'calentamiento',
    primaryMuscle: 'shoulders',
    equipmentOptions: [['bodyweight']],
    builderEligible: false,
    impact: 'low',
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

  it('requires every item in an equipment option (AND) for bench exercises', () => {
    const benchCatalog: readonly BuilderExercise[] = [
      {
        id: 'press-inclinado-banco',
        primaryMuscle: 'chest',
        equipmentOptions: [['bench', 'dumbbell']],
        impact: 'low',
      },
    ]

    expect(
      filterCompatibleExercises(benchCatalog, ['bench', 'dumbbell'], ['chest']).map(
        ({ id }) => id,
      ),
    ).toEqual(['press-inclinado-banco'])
    expect(filterCompatibleExercises(benchCatalog, ['bench'], ['chest'])).toEqual([])
    expect(filterCompatibleExercises(benchCatalog, ['dumbbell'], ['chest'])).toEqual([])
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

  it('filtra por techo de impacto low/moderate/high', () => {
    const impactCatalog: readonly BuilderExercise[] = [
      ...catalog.filter((e) => e.builderEligible !== false),
      { id: 'sentadilla-bulgara', primaryMuscle: 'quadriceps', equipmentOptions: [['dumbbell']], impact: 'high' },
      { id: 'sentadilla-mancuernas', primaryMuscle: 'quadriceps', equipmentOptions: [['dumbbell']], impact: 'low' },
      { id: 'curl-biceps', primaryMuscle: 'biceps', equipmentOptions: [['dumbbell']], impact: 'low' },
    ]
    const eq = ['bodyweight', 'dumbbell', 'ab-roller'] as const
    const ms = ['chest', 'back', 'quadriceps', 'core', 'biceps'] as const

    const low = filterCompatibleExercises(impactCatalog, eq, ms, 'low').map((e) => e.id)
    expect(low).toContain('sentadilla-goblet')
    expect(low).not.toContain('flexiones-tabla')
    expect(low).not.toContain('sentadilla-bulgara')

    const moderate = filterCompatibleExercises(impactCatalog, eq, ms, 'moderate').map((e) => e.id)
    expect(moderate).toContain('flexiones-tabla')
    expect(moderate).not.toContain('sentadilla-bulgara')

    const high = filterCompatibleExercises(impactCatalog, eq, ms, 'high').map((e) => e.id)
    expect(high).toContain('sentadilla-bulgara')
  })

  it('replacementOptions respeta el techo de impacto', () => {
    const impactCatalog: readonly BuilderExercise[] = [
      { id: 'press-suelo', primaryMuscle: 'chest', equipmentOptions: [['dumbbell']], impact: 'low' },
      { id: 'flexiones-tabla', primaryMuscle: 'chest', equipmentOptions: [['bodyweight']], impact: 'moderate' },
      { id: 'plancha-core', primaryMuscle: 'core', equipmentOptions: [['bodyweight']], impact: 'low' },
      { id: 'rueda-abdominal', primaryMuscle: 'core', equipmentOptions: [['bodyweight']], impact: 'moderate' },
      { id: 'sentadilla', primaryMuscle: 'quadriceps', equipmentOptions: [['bodyweight']], impact: 'low' },
      { id: 'zancadas', primaryMuscle: 'quadriceps', equipmentOptions: [['bodyweight']], impact: 'high' },
    ]
    expect(
      replacementOptions(impactCatalog, 'press-suelo', ['press-suelo'], ['bodyweight', 'dumbbell'], ['chest'], 'low'),
    ).toEqual([])
    expect(
      replacementOptions(impactCatalog, 'press-suelo', ['press-suelo'], ['bodyweight', 'dumbbell'], ['chest'], 'moderate'),
    ).toEqual(['flexiones-tabla'])
  })

  it('generateWorkout devuelve insufficient si el techo low deja menos de 5', () => {
    const result = generateWorkout(catalog, equipment, muscles, () => 0, 'low')
    expect(result.status).toBe('insufficient')
    if (result.status === 'insufficient') {
      expect(result.availableIds).not.toContain('flexiones-tabla')
      expect(result.availableIds).not.toContain('rueda-abdominal')
    }
  })

  it('recalculatePlanForImpact conserva válidos y rellena', () => {
    const impactCatalog: readonly BuilderExercise[] = [
      { id: 'sentadilla-goblet', primaryMuscle: 'quadriceps', equipmentOptions: [['dumbbell']], impact: 'low' },
      { id: 'remo-una-mano', primaryMuscle: 'back', equipmentOptions: [['dumbbell']], impact: 'low' },
      { id: 'press-suelo', primaryMuscle: 'chest', equipmentOptions: [['dumbbell']], impact: 'low' },
      { id: 'plancha-core', primaryMuscle: 'core', equipmentOptions: [['bodyweight']], impact: 'low' },
      { id: 'sentadilla', primaryMuscle: 'quadriceps', equipmentOptions: [['bodyweight']], impact: 'low' },
      { id: 'flexiones-tabla', primaryMuscle: 'chest', equipmentOptions: [['bodyweight']], impact: 'moderate' },
      { id: 'rueda-abdominal', primaryMuscle: 'core', equipmentOptions: [['bodyweight']], impact: 'moderate' },
      { id: 'zancadas', primaryMuscle: 'quadriceps', equipmentOptions: [['dumbbell']], impact: 'high' },
    ]
    const eq = ['bodyweight', 'dumbbell'] as const
    const ms = ['chest', 'back', 'quadriceps', 'core'] as const
    const current = ['sentadilla-goblet', 'flexiones-tabla', 'remo-una-mano', 'zancadas', 'press-suelo', 'rueda-abdominal'] as const
    const result = recalculatePlanForImpact(impactCatalog, current, eq, ms, 'low', () => 0)
    expect(result.status).toBe('ready')
    if (result.status === 'ready') {
      expect(result.exerciseIds).toContain('sentadilla-goblet')
      expect(result.exerciseIds).toContain('remo-una-mano')
      expect(result.exerciseIds).toContain('press-suelo')
      expect(result.exerciseIds).not.toContain('flexiones-tabla')
      expect(result.exerciseIds).not.toContain('zancadas')
      expect(result.exerciseIds).not.toContain('rueda-abdominal')
      expect(result.exerciseIds.length).toBeGreaterThanOrEqual(5)
    }
  })

  it('mantiene el tamaño del plan al recalcular si ya tiene cinco o más', () => {
    const allLowCatalog: readonly BuilderExercise[] = [
      { id: 'sentadilla-goblet', primaryMuscle: 'quadriceps', equipmentOptions: [['dumbbell']], impact: 'low' },
      { id: 'remo-una-mano', primaryMuscle: 'back', equipmentOptions: [['dumbbell']], impact: 'low' },
      { id: 'press-suelo', primaryMuscle: 'chest', equipmentOptions: [['dumbbell']], impact: 'low' },
      { id: 'plancha-core', primaryMuscle: 'core', equipmentOptions: [['bodyweight']], impact: 'low' },
      { id: 'sentadilla', primaryMuscle: 'quadriceps', equipmentOptions: [['bodyweight']], impact: 'low' },
      { id: 'puente-gluteo', primaryMuscle: 'hamstrings-glutes', equipmentOptions: [['bodyweight']], impact: 'low' },
    ]
    const current = [
      'sentadilla-goblet',
      'remo-una-mano',
      'press-suelo',
      'plancha-core',
      'sentadilla',
      'puente-gluteo',
    ] as const

    const result = recalculatePlanForImpact(
      allLowCatalog,
      current,
      ['bodyweight', 'dumbbell'],
      ['chest', 'back', 'quadriceps', 'core', 'hamstrings-glutes'],
      'low',
      () => 0,
    )

    expect(result).toEqual({ status: 'ready', exerciseIds: [...current] })
  })
})
