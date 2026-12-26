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

  it('abierto con un ejercicio de banco muestra su diagrama único', () => {
    render(<TechniqueSheet {...props} exerciseId="press-inclinado-banco" />)

    expect(screen.getByTestId('exercise-diagram')).toHaveAttribute(
      'src',
      '/exercises/press-inclinado-banco/diagram.jpg',
    )
    expect(screen.queryByTestId('exercise-frame-0')).not.toBeInTheDocument()
  })

  it('Cerrar y Escape llaman a onClose', () => {
    const onClose = vi.fn()
    render(<TechniqueSheet {...props} onClose={onClose} />)
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('al abrir lleva el foco dentro del diálogo y lo devuelve al cerrar', () => {
    const opener = document.createElement('button')
    opener.textContent = 'abridor'
    document.body.append(opener)
    opener.focus()

    const { rerender } = render(<TechniqueSheet {...props} open={false} />)
    rerender(<TechniqueSheet {...props} />)

    const dialog = screen.getByRole('dialog')
    expect(dialog.contains(document.activeElement)).toBe(true)

    rerender(<TechniqueSheet {...props} open={false} />)
    expect(document.activeElement).toBe(opener)

    opener.remove()
  })

  it('Tab no escapa del diálogo', () => {
    render(<TechniqueSheet {...props} />)
    const dialog = screen.getByRole('dialog')

    fireEvent.keyDown(document, { key: 'Tab' })

    expect(dialog.contains(document.activeElement)).toBe(true)
  })

  it('clic en el backdrop cierra y clic dentro no', () => {
    const onClose = vi.fn()
    render(<TechniqueSheet {...props} onClose={onClose} />)
    const dialog = screen.getByRole('dialog')

    fireEvent.click(screen.getByRole('heading', { name: props.name }))
    expect(onClose).not.toHaveBeenCalled()

    fireEvent.click(dialog)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
