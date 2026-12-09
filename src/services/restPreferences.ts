import { MAX_REST_SECONDS, MIN_REST_SECONDS } from '../engine/rest'

export { MAX_REST_SECONDS, MIN_REST_SECONDS } from '../engine/rest'

export const REST_PREFERENCE_STORAGE_KEY = 'morningforge.v2.rest'

interface RestPreferencePayload {
  seconds: number | null
}

function defaultStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

export function loadRestSeconds(storage?: Pick<Storage, 'getItem'>): number | null {
  try {
    const stored = (storage ?? defaultStorage())?.getItem(REST_PREFERENCE_STORAGE_KEY) ?? null
    if (stored === null) return null
    const payload: RestPreferencePayload = JSON.parse(stored)
    if (payload.seconds === null || payload.seconds === undefined) return null
    if (!Number.isInteger(payload.seconds) || payload.seconds < MIN_REST_SECONDS || payload.seconds > MAX_REST_SECONDS) return null
    return payload.seconds
  } catch {
    return null
  }
}

export function saveRestSeconds(seconds: number | null, storage?: Pick<Storage, 'setItem'>): void {
  if (seconds === null) {
    try {
      ;(storage ?? defaultStorage())?.setItem(REST_PREFERENCE_STORAGE_KEY, JSON.stringify({ seconds: null }))
    } catch {
      // Silently ignore storage errors
    }
    return
  }

  if (!Number.isInteger(seconds) || seconds < MIN_REST_SECONDS || seconds > MAX_REST_SECONDS) {
    return
  }

  try {
    ;(storage ?? defaultStorage())?.setItem(REST_PREFERENCE_STORAGE_KEY, JSON.stringify({ seconds }))
  } catch {
    // Silently ignore storage errors
  }
}