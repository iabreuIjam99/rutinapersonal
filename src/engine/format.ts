import type { ExerciseTarget } from '../data/routine'

export function localDateKey(ms: number): string {
  const date = new Date(ms)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  if (minutes === 0) {
    return String(seconds)
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function formatEstimate(totalSeconds: number): string {
  const minutes = Math.round(totalSeconds / 60)
  return `≈ ${minutes} min`
}

export function formatTarget(target: ExerciseTarget): string {
  if (target.kind === 'reps') {
    return `${target.reps} reps`
  }
  return `${target.seconds} s`
}

export function formatShortDate(dateKey: string): string {
  const [year = 1970, month = 1, day = 1] = dateKey.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  const monthLabel = date.toLocaleString('es-ES', { month: 'short' })
  return `${date.getDate()} ${monthLabel}`
}

export function greetingForHour(hour: number): string {
  if (hour >= 5 && hour < 12) {
    return 'Buenos días'
  }
  if (hour >= 12 && hour < 20) {
    return 'Buenas tardes'
  }
  return 'Buenas noches'
}

export function formatSessionDuration(seconds: number): string {
  if (seconds >= 60) {
    const minutes = Math.floor(seconds / 60)
    return `${minutes} min`
  }
  return `${seconds} s`
}