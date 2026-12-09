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

export type FormatLocale = 'es' | 'en'

const DATE_LOCALES: Record<FormatLocale, string> = {
  es: 'es-ES',
  en: 'en-US',
}

export function formatShortDate(
  dateKey: string,
  locale: FormatLocale = 'es',
): string {
  const [year = 1970, month = 1, day = 1] = dateKey.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  const monthLabel = date.toLocaleString(DATE_LOCALES[locale], { month: 'short' })
  return `${date.getDate()} ${monthLabel}`
}

export type GreetingKey =
  | 'home.greeting.morning'
  | 'home.greeting.afternoon'
  | 'home.greeting.evening'

const GREETINGS: Record<FormatLocale, Record<GreetingKey, string>> = {
  es: {
    'home.greeting.morning': 'Buenos días',
    'home.greeting.afternoon': 'Buenas tardes',
    'home.greeting.evening': 'Buenas noches',
  },
  en: {
    'home.greeting.morning': 'Good morning',
    'home.greeting.afternoon': 'Good afternoon',
    'home.greeting.evening': 'Good evening',
  },
}

/** Message key for the greeting that matches the given hour. */
export function greetingKeyForHour(hour: number): GreetingKey {
  if (hour >= 5 && hour < 12) {
    return 'home.greeting.morning'
  }
  if (hour >= 12 && hour < 20) {
    return 'home.greeting.afternoon'
  }
  return 'home.greeting.evening'
}

export function greetingForHour(
  hour: number,
  locale: FormatLocale = 'es',
): string {
  return GREETINGS[locale][greetingKeyForHour(hour)]
}

export function formatSessionDuration(seconds: number): string {
  if (seconds >= 60) {
    const minutes = Math.floor(seconds / 60)
    return `${minutes} min`
  }
  return `${seconds} s`
}