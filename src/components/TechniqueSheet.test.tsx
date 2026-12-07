import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { TechniqueSheet } from './TechniqueSheet'

const props = {
  open: true,
  exerciseId: 'sentadilla-goblet' as const,
  name: 'Sentadilla Goblet (mancuerna/kettlebell)',
  hint: 'Peso frente al pecho',
  onClose: vi.fn(),
}

describe('TechniqueSheet', () => {
  it('cerrado no renderiza nada', () => {
    render(<TechniqueSheet {...props} open={false} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('abierto muestra nombre, hint y el animador', () => {
    render(<TechniqueSheet {...props} />)
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByRole('heading', { name: props.name })).toBeInTheDocument()
    expect(screen.getByText(props.hint)).toBeInTheDocument()
    expect(screen.getByTestId('exercise-animator')).toBeInTheDocument()
  })

  it('Cerrar y Escape llaman a onClose', () => {
    const onClose = vi.fn()
    render(<TechniqueSheet {...props} onClose={onClose} />)
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})
