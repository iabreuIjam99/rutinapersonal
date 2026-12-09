export type WeightUnit = 'lb' | 'kg'

export type WeightInput = { value: number; unit: WeightUnit }

export type HeightInput =
  | { unit: 'cm'; cm: number }
  | { unit: 'ft'; feet: number; inches: number }

export interface UserProfile {
  firstName: string
  lastName: string
  age: number
  weight: WeightInput
  height: HeightInput
}

export const USER_PROFILE_STORAGE_KEY = 'morningforge.v2.profile'

function isFinitePositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isWeightInput(value: unknown): value is WeightInput {
  if (value == null || typeof value !== 'object') return false
  const weight = value as Record<string, unknown>
  return (
    (weight.unit === 'lb' || weight.unit === 'kg') &&
    isFinitePositiveNumber(weight.value)
  )
}

function isHeightInput(value: unknown): value is HeightInput {
  if (value == null || typeof value !== 'object') return false
  const height = value as Record<string, unknown>
  if (height.unit === 'cm') {
    return isFinitePositiveNumber(height.cm)
  }
  if (height.unit === 'ft') {
    return (
      typeof height.feet === 'number' &&
      typeof height.inches === 'number' &&
      Number.isFinite(height.feet) &&
      Number.isFinite(height.inches) &&
      height.feet >= 0 &&
      height.inches >= 0 &&
      height.inches < 12 &&
      height.feet + height.inches > 0
    )
  }
  return false
}

export function isValidUserProfile(value: unknown): value is UserProfile {
  if (value == null || typeof value !== 'object') return false
  const profile = value as Record<string, unknown>
  return (
    isNonEmptyString(profile.firstName) &&
    isNonEmptyString(profile.lastName) &&
    typeof profile.age === 'number' &&
    Number.isInteger(profile.age) &&
    profile.age > 0 &&
    isWeightInput(profile.weight) &&
    isHeightInput(profile.height)
  )
}

function normalizeProfile(profile: UserProfile): UserProfile {
  return {
    firstName: profile.firstName.trim(),
    lastName: profile.lastName.trim(),
    age: profile.age,
    weight: { ...profile.weight },
    height: { ...profile.height },
  }
}

function defaultStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

export function loadUserProfile(
  storage?: Pick<Storage, 'getItem'>,
): UserProfile | null {
  try {
    const stored = (storage ?? defaultStorage())?.getItem(USER_PROFILE_STORAGE_KEY) ?? null
    if (stored === null) return null
    const parsed = JSON.parse(stored) as unknown
    if (!isValidUserProfile(parsed)) return null
    return normalizeProfile(parsed)
  } catch {
    return null
  }
}

export function saveUserProfile(
  profile: UserProfile,
  storage?: Pick<Storage, 'setItem'>,
): boolean {
  if (!isValidUserProfile(profile)) return false
  try {
    ;(storage ?? defaultStorage())?.setItem(
      USER_PROFILE_STORAGE_KEY,
      JSON.stringify(normalizeProfile(profile)),
    )
    return true
  } catch {
    // The app remains usable if the browser blocks local storage.
    return false
  }
}
