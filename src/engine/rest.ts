export const MIN_REST_SECONDS = 15
export const MAX_REST_SECONDS = 300
export const REST_PRESETS = [30, 45, 60, 90, 120, 180] as const

export function clampRestSeconds(value: number): number {
  if (!Number.isFinite(value)) {
    return MIN_REST_SECONDS
  }
  return Math.min(MAX_REST_SECONDS, Math.max(MIN_REST_SECONDS, Math.round(value)))
}