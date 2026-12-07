import { describe, expect, test } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { BottomNav } from './BottomNav'

describe('BottomNav', () => {
  test('renderiza tres enlaces y marca el activo con aria-current="page"', () => {
    render(
      <MemoryRouter initialEntries={['/history']}>
        <BottomNav />
      </MemoryRouter>
    )

    const enlaces = screen.getAllByRole('link')
    expect(enlaces).toHaveLength(3)

    const activo = screen.getByRole('link', { name: /historial/i })
    expect(activo).toHaveAttribute('aria-current', 'page')

    expect(screen.getByRole('link', { name: /hoy/i })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('link', { name: /progreso/i })).not.toHaveAttribute('aria-current')
  })
})
