import { describe, expect, it } from 'vitest'
import type { UserProfile } from '../data/userProfile'
import {
  KG_PER_LB,
  METERS_PER_FOOT,
  METERS_PER_INCH,
  calculateBmi,
  getBmiCategory,
  heightInMeters,
  recommendImpactLevel,
  weightInKg,
} from './bmi'

const base: UserProfile = {
  firstName: 'Ana',
  lastName: 'Lopez',
  age: 30,
  weight: { value: 70, unit: 'kg' },
  height: { unit: 'cm', cm: 170 },
}

describe('bmi engine', () => {
  it('usa conversiones exactas definidas', () => {
    expect(KG_PER_LB).toBe(0.45359237)
    expect(METERS_PER_FOOT).toBe(0.3048)
    expect(METERS_PER_INCH).toBe(0.0254)

    expect(weightInKg({ ...base, weight: { value: 150, unit: 'lb' } })).toBeCloseTo(
      68.0388555,
      6,
    )
    expect(
      heightInMeters({ ...base, height: { unit: 'ft', feet: 5, inches: 4 } }),
    ).toBeCloseTo(1.6256, 6)
  })

  it('calcula IMC redondeado a 1 decimal', () => {
    // 150 lb, 5ft 4in => 25.747... => 25.7
    expect(
      calculateBmi({
        ...base,
        weight: { value: 150, unit: 'lb' },
        height: { unit: 'ft', feet: 5, inches: 4 },
      }),
    ).toBe(25.7)

    // 70 kg, 170 cm => 24.221... => 24.2
    expect(calculateBmi(base)).toBe(24.2)
  })

  it('clasifica por límites exactos', () => {
    expect(getBmiCategory(18.4)).toBe('bajo-peso')
    expect(getBmiCategory(18.5)).toBe('normal')
    expect(getBmiCategory(24.9)).toBe('normal')
    expect(getBmiCategory(25)).toBe('sobrepeso')
    expect(getBmiCategory(29.9)).toBe('sobrepeso')
    expect(getBmiCategory(30)).toBe('obesidad')
  })

  it('prioriza edad>=55 u obesidad para bajo impacto', () => {
    expect(recommendImpactLevel(31, 30)).toBe('low')
    expect(recommendImpactLevel(24, 55)).toBe('low')
    expect(recommendImpactLevel(27, 54)).toBe('moderate')
    expect(recommendImpactLevel(24.9, 20)).toBe('high')
    expect(recommendImpactLevel(NaN, 30)).toBe('high')
  })
})
