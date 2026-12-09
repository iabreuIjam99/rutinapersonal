import { describe, expect, test, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LocaleProvider } from '../i18n/LocaleProvider'
import { LOCALE_STORAGE_KEY } from '../i18n/types'
import { BottomNav } from './BottomNav'

describe('BottomNav', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  test('renderiza cuatro enlaces y marca el activo con aria-current="page"', () => {
    render(
      <MemoryRouter initialEntries={['/programs']}>
        <BottomNav />
      </MemoryRouter>
    )

    const enlaces = screen.getAllByRole('link')
    expect(enlaces).toHaveLength(4)

    const activo = screen.getByRole('link', { name: /programas/i })
    expect(activo).toHaveAttribute('aria-current', 'page')

    expect(screen.getByRole('link', { name: /hoy/i })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('link', { name: /historial/i })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('link', { name: /progreso/i })).not.toHaveAttribute('aria-current')
  })

  test('la barra queda anclada al borde inferior y respeta el safe-area', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <BottomNav />
      </MemoryRouter>
    )

    const nav = screen.getByRole('navigation')
    expect(nav).toHaveClass('fixed')
    expect(nav).toHaveClass('bottom-0')
    expect(nav).toHaveClass('pb-[calc(0.5rem+env(safe-area-inset-bottom))]')
  })

  test('en inglés muestra Today, Programs, History y Progress', () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'en')

    render(
      <LocaleProvider>
        <MemoryRouter initialEntries={['/']}>
          <BottomNav />
        </MemoryRouter>
      </LocaleProvider>
    )

    expect(screen.getByRole('link', { name: 'Today' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('link', { name: 'Programs' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'History' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Progress' })).toBeInTheDocument()
  })
})
