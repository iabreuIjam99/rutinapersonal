import { describe, expect, it } from 'vitest'

import { EQUIPMENT_LABELS } from '../data/equipment'
import { EXERCISE_CATALOG } from '../data/exerciseCatalog'
import { PROGRAMS } from '../data/programs'
import { FULL_BODY_MUSCLES, PHASES } from '../data/routine'
import { BMI_CATEGORY_LABELS, IMPACT_LABELS } from '../engine/bmi'
import { en } from './en'
import { es } from './es'

const EXERCISE_IDS = EXERCISE_CATALOG.map((exercise) => exercise.id).sort()
const PROGRAM_IDS = PROGRAMS.map((program) => program.id).sort()
const PHASE_IDS = PHASES.map((phase) => phase.id).sort()
const PROGRAM_LEVELS = [...new Set(PROGRAMS.map((program) => program.level))].sort()

describe('catalog dictionaries', () => {
  it('cover every exercise in both locales with non-empty text', () => {
    expect(Object.keys(es.exercises).sort()).toEqual(EXERCISE_IDS)
    expect(Object.keys(en.exercises).sort()).toEqual(EXERCISE_IDS)

    for (const exercise of Object.values(es.exercises)) {
      expect(exercise.name.trim()).not.toBe('')
      expect(exercise.hint.trim()).not.toBe('')
    }
    for (const exercise of Object.values(en.exercises)) {
      expect(exercise.name.trim()).not.toBe('')
      expect(exercise.hint.trim()).not.toBe('')
    }
  })

  it('cover every program, week and session in both locales with non-empty text', () => {
    expect(Object.keys(es.programs).sort()).toEqual(PROGRAM_IDS)
    expect(Object.keys(en.programs).sort()).toEqual(PROGRAM_IDS)

    for (const program of PROGRAMS) {
      const esText = es.programs[program.id]
      const enText = en.programs[program.id]

      for (const text of [esText, enText]) {
        for (const field of [
          text.title,
          text.tagline,
          text.description,
          text.goal,
        ]) {
          expect(field.trim()).not.toBe('')
        }
        for (const weekNumber of [1, 2, 3, 4] as const) {
          expect(text.weeks[weekNumber].title.trim()).not.toBe('')
          expect(text.weeks[weekNumber].summary.trim()).not.toBe('')
        }
      }

      for (const week of program.weeks) {
        for (const session of week.sessions) {
          for (const text of [esText, enText]) {
            const sessionText = text.sessions[session.id]
            expect(sessionText).toBeDefined()
            expect(sessionText!.title.trim()).not.toBe('')
            expect(sessionText!.description.trim()).not.toBe('')
          }
        }
      }
    }
  })

  it('translate phases, program levels, muscles, equipment, BMI and impact', () => {
    expect(Object.keys(es.phases).sort()).toEqual(PHASE_IDS)
    expect(Object.keys(en.phases).sort()).toEqual(PHASE_IDS)
    expect(Object.keys(es.programLevels).sort()).toEqual(PROGRAM_LEVELS)
    expect(Object.keys(en.programLevels).sort()).toEqual(PROGRAM_LEVELS)
    expect(Object.keys(es.muscles).sort()).toEqual([...FULL_BODY_MUSCLES].sort())
    expect(Object.keys(en.muscles).sort()).toEqual([...FULL_BODY_MUSCLES].sort())
    expect(Object.keys(es.equipment).sort()).toEqual(
      Object.keys(EQUIPMENT_LABELS).sort(),
    )
    expect(Object.keys(en.equipment).sort()).toEqual(
      Object.keys(EQUIPMENT_LABELS).sort(),
    )
    expect(Object.keys(es.bmi).sort()).toEqual(
      Object.keys(BMI_CATEGORY_LABELS).sort(),
    )
    expect(Object.keys(en.bmi).sort()).toEqual(
      Object.keys(BMI_CATEGORY_LABELS).sort(),
    )
    expect(Object.keys(es.impact).sort()).toEqual(
      Object.keys(IMPACT_LABELS).sort(),
    )
    expect(Object.keys(en.impact).sort()).toEqual(
      Object.keys(IMPACT_LABELS).sort(),
    )

    for (const phase of Object.values(en.phases)) {
      expect(phase.label.trim()).not.toBe('')
      expect(phase.tagline.trim()).not.toBe('')
    }
    for (const value of Object.values(en.programLevels)) {
      expect(value.trim()).not.toBe('')
    }
    for (const value of Object.values(en.muscles)) {
      expect(value.trim()).not.toBe('')
    }
    for (const value of Object.values(en.equipment)) {
      expect(value.trim()).not.toBe('')
    }
    for (const value of Object.values(en.bmi)) {
      expect(value.trim()).not.toBe('')
    }
    for (const value of Object.values(en.impact)) {
      expect(value.trim()).not.toBe('')
    }
  })

  it('includes the bench equipment, bench diagrams and sixth program in both locales', () => {
    expect(es.equipment.bench).toBe('Banco ajustable')
    expect(en.equipment.bench).toBe('Adjustable bench')

    const benchIds = [
      'press-inclinado-banco',
      'remo-una-mano-banco',
      'press-hombros-sentado-banco',
      'curl-predicador-banco',
      'extension-triceps-sentado-banco',
      'sentadilla-banco-copa',
    ] as const
    for (const exerciseId of benchIds) {
      expect(es.exercises[exerciseId].hint).toContain('banco')
      expect(en.exercises[exerciseId].hint).toContain('bench')
    }

    expect(es.programs['principiante-banco-casa'].title).toBe('Principiante con Banco')
    expect(es.programs['principiante-banco-casa'].tagline).toBe(
      'Domina los básicos de fuerza en casa con tu banco ajustable y mancuernas.',
    )
    expect(en.programs['principiante-banco-casa'].title).toBe('Beginner Bench Full Body')
    expect(en.programs['principiante-banco-casa'].tagline).toBe(
      'Master essential home strength moves with your adjustable bench and dumbbells.',
    )
  })

  it('has no missing keys between es and en at any level', () => {
    expect(Object.keys(en.exercises).sort()).toEqual(
      Object.keys(es.exercises).sort(),
    )
    expect(Object.keys(en.programs).sort()).toEqual(
      Object.keys(es.programs).sort(),
    )
    expect(Object.keys(en.phases).sort()).toEqual(Object.keys(es.phases).sort())
    expect(Object.keys(en.programLevels).sort()).toEqual(
      Object.keys(es.programLevels).sort(),
    )
    expect(Object.keys(en.muscles).sort()).toEqual(
      Object.keys(es.muscles).sort(),
    )
    expect(Object.keys(en.equipment).sort()).toEqual(
      Object.keys(es.equipment).sort(),
    )
    expect(Object.keys(en.bmi).sort()).toEqual(Object.keys(es.bmi).sort())
    expect(Object.keys(en.impact).sort()).toEqual(Object.keys(es.impact).sort())

    for (const program of PROGRAMS) {
      const esText = es.programs[program.id]
      const enText = en.programs[program.id]
      expect(Object.keys(enText.weeks).sort()).toEqual(
        Object.keys(esText.weeks).sort(),
      )
      expect(Object.keys(enText.sessions).sort()).toEqual(
        Object.keys(esText.sessions).sort(),
      )
    }
  })
})
