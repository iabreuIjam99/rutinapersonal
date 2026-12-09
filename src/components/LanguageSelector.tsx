import type { MouseEvent } from 'react'

import { useI18n } from '../i18n/LocaleProvider'
import type { Locale } from '../i18n/types'

export type LanguageSelectorVariant = 'full' | 'compact'

export interface LanguageSelectorProps {
  variant?: LanguageSelectorVariant
}

const OPTIONS: ReadonlyArray<{ locale: Locale; label: string; short: string }> = [
  { locale: 'es', label: 'Español', short: 'ES' },
  { locale: 'en', label: 'English', short: 'EN' },
]

const BASE_BUTTON =
  'inline-flex min-h-[48px] items-center justify-center rounded-full font-semibold transition motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember-400 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-950'

function fullButtonClasses(active: boolean): string {
  return [
    BASE_BUTTON,
    'px-4 text-sm',
    active ? 'bg-ember-500 text-ink-50' : 'bg-ink-800 text-ink-200',
  ].join(' ')
}

function FullSelector() {
  const { t, locale, setLocale } = useI18n()

  return (
    <div
      role="group"
      aria-label={t('language.aria')}
      className="inline-flex items-center gap-1 rounded-full border border-ink-700 bg-ink-900 p-1"
    >
      {OPTIONS.map((option) => {
        const active = option.locale === locale
        return (
          <button
            key={option.locale}
            type="button"
            aria-pressed={active}
            onClick={() => setLocale(option.locale)}
            className={fullButtonClasses(active)}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

function CompactSelector() {
  const { t, locale, setLocale } = useI18n()
  const next: Locale = locale === 'es' ? 'en' : 'es'

  const toggle = (event: MouseEvent<HTMLButtonElement>): void => {
    event.preventDefault()
    setLocale(next)
  }

  return (
    <button
      type="button"
      aria-label={t('language.toggle')}
      onClick={toggle}
      className={`${BASE_BUTTON} gap-1 border border-ink-700 bg-ink-900 px-3 text-xs tracking-wide`}
    >
      {OPTIONS.map((option, index) => (
        <span key={option.locale} className="inline-flex items-center gap-1">
          {index > 0 && (
            <span aria-hidden="true" className="text-ink-600">
              /
            </span>
          )}
          <span
            aria-hidden="true"
            className={
              option.locale === locale ? 'text-ember-400' : 'text-ink-400'
            }
          >
            {option.short}
          </span>
        </span>
      ))}
    </button>
  )
}

export function LanguageSelector({ variant = 'full' }: LanguageSelectorProps) {
  return variant === 'compact' ? <CompactSelector /> : <FullSelector />
}
