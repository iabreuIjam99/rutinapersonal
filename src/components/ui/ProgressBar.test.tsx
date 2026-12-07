import { describe, expect, test } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ProgressBar } from './ProgressBar'

describe('ProgressBar', () => {
  test('expone aria-valuenow y aria-valuemax', () => {
    render(<ProgressBar value={3} max={8} />)
    const bar = screen.getByRole('progressbar')
    expect(bar).toHaveAttribute('aria-valuenow', '3')
    expect(bar).toHaveAttribute('aria-valuemax', '8')
  })

  test('relleno mide 37.5%', () => {
    render(<ProgressBar value={3} max={8} />)
    const fill = screen.getByTestId('progress-fill')
    expect(fill).toHaveStyle('width: 37.5%')
  })

  test('aria-label por defecto es "Progreso"', () => {
    render(<ProgressBar value={0} max={1} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-label', 'Progreso')
  })
})
