import type { ImpactLevel } from '../data/routine'
import type { UserProfile } from '../data/userProfile'

export const KG_PER_LB = 0.45359237
export const METERS_PER_FOOT = 0.3048
export const METERS_PER_INCH = 0.0254

export type BmiCategory = 'bajo-peso' | 'normal' | 'sobrepeso' | 'obesidad'

export const BMI_CATEGORY_LABELS: Record<BmiCategory, string> = {
  'bajo-peso': 'Bajo peso',
  normal: 'Normal',
  sobrepeso: 'Sobrepeso',
  obesidad: 'Obesidad',
}

export const IMPACT_LABELS: Record<ImpactLevel, string> = {
  low: 'Bajo impacto',
  moderate: 'Impacto medio',
  high: 'Intenso',
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10
}

export function weightInKg(profile: UserProfile): number {
  if (profile.weight.unit === 'kg') return profile.weight.value
  return profile.weight.value * KG_PER_LB
}

export function heightInMeters(profile: UserProfile): number {
  if (profile.height.unit === 'cm') return profile.height.cm / 100
  return profile.height.feet * METERS_PER_FOOT + profile.height.inches * METERS_PER_INCH
}

export function calculateBmi(profile: UserProfile): number {
  const kg = weightInKg(profile)
  const meters = heightInMeters(profile)
  if (!Number.isFinite(kg) || !Number.isFinite(meters) || kg <= 0 || meters <= 0) {
    return NaN
  }
  return roundToOneDecimal(kg / (meters * meters))
}

export function getBmiCategory(bmi: number): BmiCategory {
  if (!Number.isFinite(bmi) || bmi < 18.5) return 'bajo-peso'
  if (bmi < 25) return 'normal'
  if (bmi < 30) return 'sobrepeso'
  return 'obesidad'
}

export function recommendImpactLevel(bmi: number, age: number): ImpactLevel {
  if ((Number.isFinite(bmi) && bmi >= 30) || age >= 55) return 'low'
  if (Number.isFinite(bmi) && bmi >= 25) return 'moderate'
  return 'high'
}
