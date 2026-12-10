import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { SaveWorkoutDialog } from './SaveWorkoutDialog'

describe('SaveWorkoutDialog', () => {
  it('guarda el nombre recortado', () => {
    const onSave = vi.fn()
    render(
      <SaveWorkoutDialog
        open
        error={null}
        onSave={onSave}
        onClose={vi.fn()}
      />,
    )

    fireEvent.change(screen.getByLabelText('Nombre de la rutina'), {
      target: { value: '  Tren superior  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar rutina' }))

    expect(onSave).toHaveBeenCalledWith('Tren superior')
  })

  it('valida un nombre vacío sin llamar a onSave', () => {
    const onSave = vi.fn()
    render(
      <SaveWorkoutDialog
        open
        error={null}
        onSave={onSave}
        onClose={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Guardar rutina' }))

    expect(onSave).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Escribe un nombre.')
  })

  it('muestra el error del límite de rutinas', () => {
    render(
      <SaveWorkoutDialog
        open
        error="max-reached"
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Has llegado al máximo de 20 rutinas.',
    )
  })

  it('se cierra con Escape', () => {
    const onClose = vi.fn()
    render(
      <SaveWorkoutDialog
        open
        error={null}
        onSave={vi.fn()}
        onClose={onClose}
      />,
    )

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
