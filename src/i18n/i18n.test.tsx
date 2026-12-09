import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'

import { en } from './en'
import { es } from './es'
import {
  LocaleProvider,
  loadLocale,
  saveLocale,
  useI18n,
} from './LocaleProvider'
import { LOCALE_STORAGE_KEY } from './types'

function Probe() {
  const { locale, setLocale, t, dict } = useI18n()
  return (
    <div>
      <span data-testid="locale">{locale}</span>
      <span data-testid="greeting">{t('home.greeting.morning')}</span>
      <span data-testid="interpolated">{t('history.sets', { count: 3 })}</span>
      <span data-testid="seconds-remaining">{t('rest.secondsRemaining', { count: 5 })}</span>
      <span data-testid="dictionary">{dict === en ? 'en' : dict === es ? 'es' : 'other'}</span>
      <button type="button" onClick={() => setLocale('en')}>
        switch
      </button>
    </div>
  )
}

beforeEach(() => {
  window.localStorage.clear()
  document.documentElement.lang = ''
})

describe('loadLocale / saveLocale', () => {
  it('defaults to es with empty storage and falls back for invalid values', () => {
    expect(loadLocale({ getItem: () => null })).toBe('es')
    expect(loadLocale({ getItem: () => 'fr' })).toBe('es')
    expect(loadLocale({ getItem: () => 'ES' })).toBe('es')
  })

  it('reads and writes the locale storage key', () => {
    expect(loadLocale({ getItem: (key) => (key === LOCALE_STORAGE_KEY ? 'en' : null) })).toBe('en')

    let written: string | null = null
    const storage = {
      setItem: (key: string, value: string) => {
        written = `${key}:${value}`
      },
    }
    expect(saveLocale('en', storage)).toBe(true)
    expect(written).toBe(`${LOCALE_STORAGE_KEY}:en`)
  })

  it('never throws when storage is blocked', () => {
    const blocked = {
      getItem: (): string | null => {
        throw new Error('blocked')
      },
      setItem: (): void => {
        throw new Error('blocked')
      },
    }

    expect(loadLocale(blocked)).toBe('es')
    expect(saveLocale('en', blocked)).toBe(false)
  })

  it('returns false when no storage is available', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('blocked')
    })

    expect(loadLocale()).toBe('es')
    expect(saveLocale('en')).toBe(false)
  })
})

describe('LocaleProvider', () => {
  it('defaults to es with empty storage', () => {
    render(
      <LocaleProvider>
        <Probe />
      </LocaleProvider>,
    )

    expect(screen.getByTestId('locale')).toHaveTextContent('es')
    expect(screen.getByTestId('greeting')).toHaveTextContent('Buenos días')
    expect(screen.getByTestId('dictionary')).toHaveTextContent('es')
    expect(document.documentElement.lang).toBe('es')
  })

  it('switches to en, persists it, updates document.lang and survives a remount', () => {
    const first = render(
      <LocaleProvider>
        <Probe />
      </LocaleProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'switch' }))

    expect(screen.getByTestId('locale')).toHaveTextContent('en')
    expect(screen.getByTestId('greeting')).toHaveTextContent('Good morning')
    expect(screen.getByTestId('seconds-remaining')).toHaveTextContent('5 seconds left')
    expect(screen.getByTestId('dictionary')).toHaveTextContent('en')
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en')
    expect(document.documentElement.lang).toBe('en')

    first.unmount()

    render(
      <LocaleProvider>
        <Probe />
      </LocaleProvider>,
    )

    expect(screen.getByTestId('locale')).toHaveTextContent('en')
    expect(screen.getByTestId('greeting')).toHaveTextContent('Good morning')
  })

  it('interpolates {var} placeholders', () => {
    render(
      <LocaleProvider>
        <Probe />
      </LocaleProvider>,
    )

    expect(screen.getByTestId('interpolated')).toHaveTextContent('3 series')
    expect(screen.getByTestId('seconds-remaining')).toHaveTextContent('5 segundos restantes')
  })

  it('keeps working when the provided storage throws', () => {
    const blocked = {
      getItem: (): string | null => {
        throw new Error('blocked')
      },
      setItem: (): void => {
        throw new Error('blocked')
      },
    }

    render(
      <LocaleProvider storage={blocked}>
        <Probe />
      </LocaleProvider>,
    )

    expect(screen.getByTestId('locale')).toHaveTextContent('es')
    fireEvent.click(screen.getByRole('button', { name: 'switch' }))
    expect(screen.getByTestId('locale')).toHaveTextContent('en')
  })
})

describe('dictionaries', () => {
  it('have exactly the same message keys', () => {
    expect(Object.keys(es.messages).sort()).toEqual(Object.keys(en.messages).sort())
  })
})
