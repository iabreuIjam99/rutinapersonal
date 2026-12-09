import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'

import { LocaleProvider, useI18n } from '../i18n/LocaleProvider'
import { LOCALE_STORAGE_KEY } from '../i18n/types'
import { LanguageSelector } from './LanguageSelector'

function GreetingProbe() {
  const { t } = useI18n()
  return <p data-testid="greeting">{t('home.greeting.morning')}</p>
}

function renderFull() {
  return render(
    <LocaleProvider>
      <LanguageSelector />
      <GreetingProbe />
    </LocaleProvider>,
  )
}

beforeEach(() => {
  window.localStorage.clear()
  document.documentElement.lang = ''
})

describe('LanguageSelector', () => {
  it('renders both language options with the active one pressed', () => {
    renderFull()

    const spanish = screen.getByRole('button', { name: 'Español' })
    const english = screen.getByRole('button', { name: 'English' })

    expect(spanish).toHaveAttribute('aria-pressed', 'true')
    expect(english).toHaveAttribute('aria-pressed', 'false')
    expect(spanish).toHaveClass('min-h-[48px]')
    expect(english).toHaveClass('min-h-[48px]')
  })

  it('toggles es to en, persists the locale, updates lang and re-renders', () => {
    renderFull()

    expect(screen.getByTestId('greeting')).toHaveTextContent('Buenos días')
    expect(document.documentElement.lang).toBe('es')

    fireEvent.click(screen.getByRole('button', { name: 'English' }))

    expect(screen.getByRole('button', { name: 'Español' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByTestId('greeting')).toHaveTextContent('Good morning')
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en')
    expect(document.documentElement.lang).toBe('en')

    fireEvent.click(screen.getByRole('button', { name: 'Español' }))

    expect(screen.getByTestId('greeting')).toHaveTextContent('Buenos días')
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('es')
    expect(document.documentElement.lang).toBe('es')
  })

  it('compact variant toggles in one tap and names the action in the active language', () => {
    render(
      <LocaleProvider>
        <LanguageSelector variant="compact" />
        <GreetingProbe />
      </LocaleProvider>,
    )

    const button = screen.getByRole('button', { name: 'Cambiar idioma' })
    expect(button).toHaveClass('min-h-[48px]')
    expect(button).toHaveTextContent(/ES/)
    expect(button).toHaveTextContent(/EN/)

    fireEvent.click(button)

    expect(screen.getByTestId('greeting')).toHaveTextContent('Good morning')
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en')
    expect(
      screen.getByRole('button', { name: 'Change language' }),
    ).toBeInTheDocument()
  })
})
