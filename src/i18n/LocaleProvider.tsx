import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'

import { en } from './en'
import { es } from './es'
import type { Dictionary, Locale, MessageKey } from './types'
import { LOCALE_STORAGE_KEY } from './types'

const DICTIONARIES: Record<Locale, Dictionary> = { es, en }

type LocaleStorage = Pick<Storage, 'getItem' | 'setItem'>

function defaultStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

export function loadLocale(storage?: Pick<Storage, 'getItem'>): Locale {
  try {
    const stored = (storage ?? defaultStorage())?.getItem(LOCALE_STORAGE_KEY)
    return stored === 'en' ? 'en' : 'es'
  } catch {
    return 'es'
  }
}

export function saveLocale(
  locale: Locale,
  storage?: Pick<Storage, 'setItem'>,
): boolean {
  try {
    const resolved = storage ?? defaultStorage()
    if (resolved === null) return false
    resolved.setItem(LOCALE_STORAGE_KEY, locale)
    return true
  } catch {
    // The app remains usable if the browser blocks local storage.
    return false
  }
}

function interpolate(
  template: string,
  vars?: Record<string, string | number>,
): string {
  if (vars === undefined) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name]
    return value === undefined ? match : String(value)
  })
}

function translate(
  dict: Dictionary,
  key: MessageKey,
  vars?: Record<string, string | number>,
): string {
  return interpolate(dict.messages[key], vars)
}

export interface I18nValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (key: MessageKey, vars?: Record<string, string | number>) => string
  dict: Dictionary
}

const I18nContext = createContext<I18nValue | null>(null)

const fallbackValue: I18nValue = {
  locale: 'es',
  setLocale: () => {},
  t: (key, vars) => translate(es, key, vars),
  dict: es,
}

export interface LocaleProviderProps {
  children: ReactNode
  storage?: LocaleStorage
}

export function LocaleProvider({ children, storage }: LocaleProviderProps) {
  const [locale, setLocaleState] = useState<Locale>(() => loadLocale(storage))
  const dict = DICTIONARIES[locale]

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale
    }
  }, [locale])

  const setLocale = useCallback(
    (next: Locale) => {
      setLocaleState(next)
      saveLocale(next, storage)
    },
    [storage],
  )

  const t = useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) =>
      translate(dict, key, vars),
    [dict],
  )

  const value = useMemo<I18nValue>(
    () => ({ locale, setLocale, t, dict }),
    [locale, setLocale, t, dict],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nValue {
  // Outside a provider we intentionally fall back to Spanish so legacy or
  // not-yet-migrated component tests keep rendering without a provider.
  return useContext(I18nContext) ?? fallbackValue
}
