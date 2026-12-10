import type { UserProfile } from './userProfile'
import { calculateBmi, weightInKg } from '../engine/bmi'

export const WEIGHT_HISTORY_STORAGE_KEY = 'morningforge.v2.weightHistory'

export interface WeightEntry {
  date: string
  weightKg: number
  bmi: number | null
}

function isValidDateString(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

function isFinitePositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

function defaultStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

/**
 * Load weight history from storage.
 * Returns empty array if storage is blocked, JSON is corrupt, or values are invalid.
 * Accepts optional storage parameter; if not provided, uses window.localStorage.
 */
export function loadWeightHistory(
  storage?: Pick<Storage, 'getItem'>,
): WeightEntry[] {
  try {
    // Matching pattern from userProfile.ts loadUserProfile
    const store = storage ?? defaultStorage()
    const item = store?.getItem(WEIGHT_HISTORY_STORAGE_KEY)
    if (item === null || item === undefined) return []
    let parsed: unknown
    try {
      parsed = JSON.parse(item)
    } catch {
      return []
    }
    if (!Array.isArray(parsed)) return []
    // Validate and filter entries - keep only valid ones
    const validEntries: WeightEntry[] = []
    for (const entry of parsed as WeightEntry[]) {
      if (
        entry != null &&
        typeof entry === 'object' &&
        'date' in entry &&
        'weightKg' in entry &&
        'bmi' in entry &&
        isValidDateString(entry.date) &&
        isFinitePositiveNumber(entry.weightKg) &&
        (entry.bmi === null || (typeof entry.bmi === 'number' && Number.isFinite(entry.bmi) && entry.bmi > 0))
      ) {
        validEntries.push(entry)
      }
    }
    // Sort chronologically ascending
    return validEntries.sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    )
  } catch {
    return []
  }
}

/**
 * Save weight history to storage.
 * Validates and sorts/deduplicates entries before saving.
 * Returns false if storage fails, true on success.
 * Accepts optional storage parameter; if not provided, uses window.localStorage.
 */
export function saveWeightHistory(
  entries: readonly WeightEntry[],
  storage?: Pick<Storage, 'setItem'>,
): boolean {
  try {
    // Validate entries and keep track by date for deduplication
    const byDate = new Map<string, WeightEntry>()

    for (const entry of entries) {
      if (
        entry != null &&
        typeof entry === 'object' &&
        'date' in entry &&
        'weightKg' in entry &&
        'bmi' in entry &&
        isValidDateString(entry.date) &&
        isFinitePositiveNumber(entry.weightKg) &&
        (entry.bmi === null || (typeof entry.bmi === 'number' && Number.isFinite(entry.bmi) && entry.bmi > 0))
      ) {
        const date = entry.date
        // Keep first valid entry per date (recordWeight handles replacement logic)
        if (!byDate.has(date)) {
          byDate.set(date, entry)
        }
      }
    }

    // Sort chronologically ascending; first entry per date wins.
    const deduplicated = Array.from(byDate.values()).sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    )

    const store = storage ?? defaultStorage()
    if (!store) return false
    store.setItem(WEIGHT_HISTORY_STORAGE_KEY, JSON.stringify(deduplicated))
    return true
  } catch {
    return false
  }
}

/**
 * Find the weight entry for a specific date.
 * Returns the entry or null if not found.
 */
export function entryForDate(
  entries: readonly WeightEntry[],
  date: string,
): WeightEntry | null {
  if (!isValidDateString(date)) return null
  const matching = entries.find(
    (entry) => entry.date === date,
  )
  return matching ?? null
}

/**
 * Record a new weight entry for a given date.
 * Validates the entry; if invalid, returns the loaded list unchanged.
 * Deduplicates by date: replaces existing entry for that date.
 * Returns the sorted list.
 */
export function recordWeight(
  date: string,
  weightKg: number,
  bmi: number | null,
  storage?: Pick<Storage, 'getItem' | 'setItem'>,
): WeightEntry[] {
  // Validate date
  if (!isValidDateString(date)) {
    const loaded = loadWeightHistory(storage)
    return loaded
  }

  // Validate weightKg
  if (!isFinitePositiveNumber(weightKg)) {
    const loaded = loadWeightHistory(storage)
    return loaded
  }

  // Validate bmi
  if (bmi !== null && (typeof bmi !== 'number' || !Number.isFinite(bmi) || bmi <= 0)) {
    const loaded = loadWeightHistory(storage)
    return loaded
  }

  const roundedWeight = Math.round(weightKg * 100) / 100
  const roundedBmi = bmi != null ? Math.round(bmi * 10) / 10 : null

  const newEntry: WeightEntry = {
    date,
    weightKg: roundedWeight,
    bmi: roundedBmi,
  }

  // Load existing history
  const current = loadWeightHistory(storage)

  // Check if an entry for this date already exists (deduplication: replace)
  const index = current.findIndex((e) => e.date === date)

  if (index >= 0) {
    // Replace existing entry
    const updated = [...current]
    updated[index] = newEntry
    saveWeightHistory(updated, storage)
    return [...updated].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    )
  } else {
    // Add new entry
    const updated = [...current, newEntry]
    saveWeightHistory(updated, storage)
    return [...updated].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    )
  }
}

/**
 * Seed weight history from a user profile.
 * Only creates an entry if the weight history is empty.
 * Uses the profile's weight (converting lb to kg if needed) and calculates BMI.
 * Persists the entry and returns it.
 * If data already exists, returns existing data without touching storage.
 */
export function seedWeightHistoryFromProfile(
  profile: UserProfile,
  date: string,
  storage?: Pick<Storage, 'getItem' | 'setItem'>,
): WeightEntry[] {
  // Load current history
  const current = loadWeightHistory(storage)

  // If already has data, return existing without touching storage
  if (current.length > 0) {
    return current
  }

  // Validate date
  if (!isValidDateString(date)) {
    return []
  }

  // Calculate weight in kg and BMI
  const weightKg = Math.round(weightInKg(profile) * 100) / 100
  const bmiValue = calculateBmi(profile)
  const bmi = isFinite(bmiValue) && bmiValue > 0 ? Math.round(bmiValue * 10) / 10 : null

  const newEntry: WeightEntry = {
    date,
    weightKg,
    bmi,
  }

  // Save and return
  const saved = saveWeightHistory([newEntry], storage)
  return saved ? [newEntry] : []
}