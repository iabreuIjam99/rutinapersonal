import { describe, expect, test } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CountdownRing } from './CountdownRing'

describe('CountdownRing', () => {
  test('muestra el tiempo restante con role timer y aria-label', () => {
    render(<CountdownRing remainingSeconds={30} totalSeconds={45} />)
    const timer = screen.getByRole('timer')
    expect(timer).toHaveAttribute('aria-label', '30 segundos restantes')
    expect(screen.getByText('0:30')).toBeInTheDocument()
  })
})
