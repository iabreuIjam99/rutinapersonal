import { describe, expect, it } from 'vitest'
import type { EquipmentId, ExerciseId, ImpactLevel, PhaseId } from './routine'
import { getExercise } from './exerciseCatalog'
import {
  PROGRAMS,
  getProgram,
  getProgramSession,
  phaseIdForProgramWeek,
  totalProgramSessions,
  type ProgramLevel,
} from './programs'

interface ExpectedProgramMetadata {
  id: string
  title: string
  level: ProgramLevel
  impact: ImpactLevel
  sessionsPerWeek: number
  estimatedMinutes: number
  equipment: EquipmentId[]
}

const EXPECTED_METADATA: readonly ExpectedProgramMetadata[] = [
  {
    id: 'cuerpo-completo-casa',
    title: 'Cuerpo Completo en Casa',
    level: 'Principiante',
    impact: 'low',
    sessionsPerWeek: 3,
    estimatedMinutes: 25,
    equipment: ['dumbbell', 'kettlebell', 'bodyweight'],
  },
  {
    id: 'titan-core-espalda',
    title: 'Titan Core y Espalda Fuerte',
    level: 'Principiante',
    impact: 'low',
    sessionsPerWeek: 3,
    estimatedMinutes: 20,
    equipment: ['ab-roller', 'bodyweight', 'dumbbell'],
  },
  {
    id: 'quema-metabolica-sin-saltos',
    title: 'Quema Metabólica Sin Saltos',
    level: 'Intermedio',
    impact: 'low',
    sessionsPerWeek: 4,
    estimatedMinutes: 30,
    equipment: ['kettlebell', 'dumbbell', 'bodyweight'],
  },
  {
    id: 'fuerza-total-mancuernas',
    title: 'Fuerza Total con Mancuernas',
    level: 'Intermedio',
    impact: 'moderate',
    sessionsPerWeek: 4,
    estimatedMinutes: 35,
    equipment: ['dumbbell', 'kettlebell'],
  },
  {
    id: 'empuje-tren-superior',
    title: 'Empuje y Tren Superior',
    level: 'Principiante',
    impact: 'moderate',
    sessionsPerWeek: 3,
    estimatedMinutes: 25,
    equipment: ['pushup-board', 'dumbbell'],
  },
  {
    id: 'principiante-banco-casa',
    title: 'Principiante con Banco',
    level: 'Principiante',
    impact: 'low',
    sessionsPerWeek: 3,
    estimatedMinutes: 25,
    equipment: ['bench', 'dumbbell'],
  },
]

interface ExpectedSessionTemplate {
  title: string
  exerciseIds: ExerciseId[]
}

const EXPECTED_TEMPLATES: Record<string, readonly ExpectedSessionTemplate[]> = {
  'cuerpo-completo-casa': [
    {
      title: 'Full body suave',
      exerciseIds: [
        'calentamiento',
        'sentadilla-goblet',
        'remo-una-mano',
        'press-suelo',
        'puente-gluteo',
        'plancha-core',
        'bicho-muerto',
      ],
    },
    {
      title: 'Piernas y core',
      exerciseIds: [
        'calentamiento',
        'sentadilla',
        'puente-una-pierna',
        'superman',
        'cocoon',
        'plancha-core',
        'crunch-inverso',
      ],
    },
    {
      title: 'Tren superior',
      exerciseIds: [
        'calentamiento',
        'remo-una-mano',
        'press-suelo',
        'elevacion-lateral',
        'curl-biceps',
        'extension-triceps',
        'plancha-core',
      ],
    },
  ],
  'titan-core-espalda': [
    {
      title: 'Core estable',
      exerciseIds: [
        'calentamiento',
        'plancha-core',
        'bicho-muerto',
        'cocoon',
        'superman',
        'remo-una-mano',
        'rueda-abdominal',
      ],
    },
    {
      title: 'Espalda fuerte',
      exerciseIds: [
        'calentamiento',
        'superman',
        'remo-una-mano',
        'puente-gluteo',
        'puente-una-pierna',
        'plancha-core',
        'rueda-abdominal',
      ],
    },
    {
      title: 'Anti-extensión',
      exerciseIds: [
        'calentamiento',
        'plancha-core',
        'bicho-muerto',
        'crunch-inverso',
        'superman',
        'remo-una-mano',
        'rueda-abdominal',
      ],
    },
  ],
  'quema-metabolica-sin-saltos': [
    {
      title: 'Circuito full body',
      exerciseIds: [
        'calentamiento',
        'sentadilla-goblet',
        'remo-una-mano',
        'press-suelo',
        'puente-gluteo',
        'plancha-core',
      ],
    },
    {
      title: 'Piernas y glúteo',
      exerciseIds: [
        'calentamiento',
        'sentadilla-mancuernas',
        'puente-una-pierna',
        'superman',
        'cocoon',
        'plancha-core',
      ],
    },
    {
      title: 'Tren superior activo',
      exerciseIds: [
        'calentamiento',
        'remo-una-mano',
        'press-suelo',
        'elevacion-lateral',
        'curl-martillo',
        'extension-triceps',
        'plancha-core',
      ],
    },
    {
      title: 'Core y cardio suave',
      exerciseIds: [
        'calentamiento',
        'bicho-muerto',
        'crunch-inverso',
        'plancha-core',
        'sentadilla',
        'puente-gluteo',
      ],
    },
  ],
  'fuerza-total-mancuernas': [
    {
      title: 'Empuje y piernas',
      exerciseIds: [
        'calentamiento',
        'sentadilla-goblet',
        'press-suelo',
        'press-militar',
        'extension-triceps',
        'plancha-core',
      ],
    },
    {
      title: 'Tirón y bisagra',
      exerciseIds: [
        'calentamiento',
        'remo-inclinado',
        'peso-muerto-rumano',
        'remo-una-mano',
        'curl-biceps',
        'superman',
      ],
    },
    {
      title: 'Full body fuerza',
      exerciseIds: [
        'calentamiento',
        'sentadilla-mancuernas',
        'press-suelo',
        'remo-inclinado',
        'elevacion-lateral',
        'plancha-core',
      ],
    },
    {
      title: 'Superior e inferior',
      exerciseIds: [
        'calentamiento',
        'remo-kettlebell',
        'press-militar',
        'puente-una-pierna',
        'curl-martillo',
        'extension-triceps',
        'plancha-core',
      ],
    },
  ],
  'empuje-tren-superior': [
    {
      title: 'Empuje base',
      exerciseIds: [
        'calentamiento',
        'flexion-inclinada',
        'press-suelo',
        'press-militar',
        'extension-triceps',
        'plancha-core',
      ],
    },
    {
      title: 'Espalda y brazos',
      exerciseIds: [
        'calentamiento',
        'remo-una-mano',
        'flexion-inclinada',
        'curl-biceps',
        'curl-martillo',
        'superman',
      ],
    },
    {
      title: 'Hombros y core',
      exerciseIds: [
        'calentamiento',
        'elevacion-lateral',
        'elevacion-escapular',
        'rotacion-externa',
        'flexion-inclinada',
        'plancha-core',
      ],
    },
  ],
  'principiante-banco-casa': [
    {
      title: 'Empuje y piernas con banco',
      exerciseIds: [
        'calentamiento',
        'sentadilla-banco-copa',
        'press-inclinado-banco',
        'press-hombros-sentado-banco',
        'remo-una-mano-banco',
        'curl-predicador-banco',
        'extension-triceps-sentado-banco',
      ],
    },
    {
      title: 'Tirón y brazos con banco',
      exerciseIds: [
        'calentamiento',
        'sentadilla-banco-copa',
        'remo-una-mano-banco',
        'press-hombros-sentado-banco',
        'press-inclinado-banco',
        'curl-predicador-banco',
        'extension-triceps-sentado-banco',
      ],
    },
    {
      title: 'Full body con banco',
      exerciseIds: [
        'calentamiento',
        'sentadilla-banco-copa',
        'press-inclinado-banco',
        'remo-una-mano-banco',
        'press-hombros-sentado-banco',
        'extension-triceps-sentado-banco',
        'curl-predicador-banco',
      ],
    },
  ],
}

const EXPECTED_WEEK_THEMES: readonly { title: string; summary: string }[] = [
  { title: 'Arranque', summary: 'Aprende el patrón, respira y prioriza la técnica.' },
  { title: 'Consistencia', summary: 'Repite sin prisa; la constancia manda.' },
  { title: 'Progresión', summary: 'Suma series y controla cada repetición.' },
  { title: 'Cierre fuerte', summary: 'Consolida el trabajo y celebra el ciclo.' },
]

describe('training program catalog', () => {
  it('contains exactly six programs with unique ids in the expected order', () => {
    expect(PROGRAMS).toHaveLength(6)

    const ids = PROGRAMS.map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual(EXPECTED_METADATA.map(({ id }) => id))
  })

  it('builds four weeks with the expected theme, session count and session shape', () => {
    for (const program of PROGRAMS) {
      expect(program.weeksCount).toBe(4)
      expect(program.weeks).toHaveLength(4)
      expect(program.weeks.map(({ weekNumber }) => weekNumber)).toEqual([1, 2, 3, 4])

      program.weeks.forEach((week, weekIndex) => {
        expect(week.title).toBe(EXPECTED_WEEK_THEMES[weekIndex]?.title)
        expect(week.summary).toBe(EXPECTED_WEEK_THEMES[weekIndex]?.summary)
        expect(week.sessions).toHaveLength(program.sessionsPerWeek)

        week.sessions.forEach((session, sessionIndex) => {
          expect(session.id).toBe(`w${week.weekNumber}-s${sessionIndex + 1}`)
          expect(session.title.length).toBeGreaterThan(0)
          expect(session.description.length).toBeGreaterThan(0)
          expect(session.exerciseIds.length).toBeGreaterThanOrEqual(5)
          expect(session.exerciseIds.length).toBeLessThanOrEqual(7)
        })
      })
    }
  })

  it('ships the verbatim session templates for every week', () => {
    for (const program of PROGRAMS) {
      const templates = EXPECTED_TEMPLATES[program.id]
      expect(templates).toBeDefined()

      for (const week of program.weeks) {
        expect(week.sessions.map(({ title }) => title)).toEqual(
          templates?.map(({ title }) => title),
        )
        expect(week.sessions.map(({ exerciseIds }) => exerciseIds)).toEqual(
          templates?.map(({ exerciseIds }) => exerciseIds),
        )
      }
    }
  })

  it('resolves every exercise id through the exercise catalog', () => {
    for (const program of PROGRAMS) {
      for (const week of program.weeks) {
        for (const session of week.sessions) {
          for (const exerciseId of session.exerciseIds) {
            expect(() => getExercise(exerciseId)).not.toThrow()
            expect(getExercise(exerciseId).id).toBe(exerciseId)
          }
        }
      }
    }
  })

  it('keeps every exercise compatible with the program equipment or bodyweight', () => {
    for (const program of PROGRAMS) {
      const programEquipment = new Set<EquipmentId>(program.equipment)

      for (const week of program.weeks) {
        for (const session of week.sessions) {
          for (const exerciseId of session.exerciseIds) {
            const exercise = getExercise(exerciseId)
            const compatible = exercise.equipmentOptions.some((group) =>
              group.every(
                (equipmentId) =>
                  equipmentId === 'bodyweight' || programEquipment.has(equipmentId),
              ),
            )

            expect(
              compatible,
              `${program.id}/${session.id}/${exerciseId} is not compatible`,
            ).toBe(true)
          }
        }
      }
    }
  })

  it('builds every beginner bench session from the warm-up and the six new exercises', () => {
    const program = getProgram('principiante-banco-casa')
    expect(program).toBeDefined()
    if (!program) return

    expect(program.weeks).toHaveLength(4)
    expect(program.sessionsPerWeek).toBe(3)
    expect(totalProgramSessions(program)).toBe(12)

    const expectedIds = [
      'calentamiento',
      'press-inclinado-banco',
      'remo-una-mano-banco',
      'press-hombros-sentado-banco',
      'curl-predicador-banco',
      'extension-triceps-sentado-banco',
      'sentadilla-banco-copa',
    ]
    for (const week of program.weeks) {
      for (const session of week.sessions) {
        expect(session.exerciseIds).toHaveLength(7)
        expect(new Set(session.exerciseIds)).toEqual(new Set(expectedIds))
      }
    }
  })

  it('matches the exact metadata for each program', () => {
    for (const expected of EXPECTED_METADATA) {
      const program = getProgram(expected.id)
      expect(program, `missing program ${expected.id}`).toBeDefined()
      if (!program) continue

      expect(program.title).toBe(expected.title)
      expect(program.level).toBe(expected.level)
      expect(program.impact).toBe(expected.impact)
      expect(program.sessionsPerWeek).toBe(expected.sessionsPerWeek)
      expect(program.estimatedMinutes).toBe(expected.estimatedMinutes)
      expect(program.equipment).toEqual(expected.equipment)
      expect(program.tagline.length).toBeGreaterThan(0)
      expect(program.description.length).toBeGreaterThan(0)
      expect(program.goal.length).toBeGreaterThan(0)
    }
  })

  it('maps program weeks to phases', () => {
    const expected: readonly [number, PhaseId][] = [
      [1, 'adaptacion'],
      [2, 'progresion'],
      [3, 'progresion'],
      [4, 'intensidad'],
    ]

    for (const [weekNumber, phaseId] of expected) {
      expect(phaseIdForProgramWeek(weekNumber)).toBe(phaseId)
    }
  })

  it('finds the right program week and session and returns undefined for unknown ids', () => {
    const result = getProgramSession('cuerpo-completo-casa', 'w2-s2')
    expect(result).toBeDefined()
    expect(result?.program.id).toBe('cuerpo-completo-casa')
    expect(result?.week.weekNumber).toBe(2)
    expect(result?.session.id).toBe('w2-s2')
    expect(result?.session.title).toBe('Piernas y core')

    expect(getProgramSession('cuerpo-completo-casa', 'w9-s1')).toBeUndefined()
    expect(getProgramSession('programa-inexistente', 'w1-s1')).toBeUndefined()
    expect(getProgram('programa-inexistente')).toBeUndefined()
  })

  it('counts all sessions in a program', () => {
    for (const program of PROGRAMS) {
      const expected = program.sessionsPerWeek === 3 ? 12 : 16
      expect(totalProgramSessions(program)).toBe(expected)
      expect(totalProgramSessions(program)).toBe(
        program.sessionsPerWeek * program.weeksCount,
      )
    }
  })
})
