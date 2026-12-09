import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { RestTimePicker } from './RestTimePicker'

describe('RestTimePicker', () => {
  it('muestra automático y los presets en español por defecto', () => {
    render(<RestTimePicker value={null} onChange={vi.fn()} />)

    expect(
      screen.getByRole('group', { name: 'Tiempo de descanso entre series' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Automático' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: '30 s' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '180 s' })).toBeInTheDocument()
  })

  it('notifica el preset pulsado', () => {
    const onChange = vi.fn()
    render(<RestTimePicker value={null} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: '45 s' }))
    expect(onChange).toHaveBeenCalledWith(45)
  })

  it('notifica automático al pulsar esa opción', () => {
    const onChange = vi.fn()
    render(<RestTimePicker value={90} onChange={onChange} />)

    expect(screen.getByRole('button', { name: '90 s' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Automático' }))
    expect(onChange).toHaveBeenCalledWith(null)
  })
})
