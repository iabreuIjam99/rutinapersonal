import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { ConfirmDialog } from './ConfirmDialog'

function renderDialog(overrides: Partial<Parameters<typeof ConfirmDialog>[0]> = {}) {
  const onConfirm = vi.fn()
  const onCancel = vi.fn()
  const props = {
    open: true,
    title: '¿Abandonar la sesión?',
    description: 'Se descartará el progreso de esta sesión.',
    confirmLabel: 'Abandonar sesión',
    cancelLabel: 'Seguir entrenando',
    onConfirm,
    onCancel,
    ...overrides,
  }
  const result = render(<ConfirmDialog {...props} />)
  return { ...result, onConfirm, onCancel }
}

describe('ConfirmDialog', () => {
  it('no renderiza nada cuando está cerrado', () => {
    renderDialog({ open: false })

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('expone un nombre accesible y describe la acción', () => {
    renderDialog()

    const dialog = screen.getByRole('dialog', { name: '¿Abandonar la sesión?' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAccessibleDescription(
      'Se descartará el progreso de esta sesión.',
    )
  })

  it('mueve el foco dentro del diálogo al abrirse', () => {
    renderDialog()

    const cancel = screen.getByRole('button', { name: 'Seguir entrenando' })
    expect(cancel).toHaveFocus()
  })

  it('Escape cancela el diálogo', () => {
    const { onCancel } = renderDialog()

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('atrapa el foco entre los botones del diálogo', () => {
    renderDialog()

    const cancel = screen.getByRole('button', { name: 'Seguir entrenando' })
    const confirm = screen.getByRole('button', { name: 'Abandonar sesión' })

    confirm.focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(cancel).toHaveFocus()

    cancel.focus()
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(confirm).toHaveFocus()
  })

  it('pulsar fuera del panel cancela', () => {
    const { onCancel } = renderDialog()

    const dialog = screen.getByRole('dialog')
    const backdrop = dialog.previousElementSibling as HTMLElement
    fireEvent.click(backdrop)

    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('confirmar y cancelar llaman a sus callbacks', () => {
    const { onConfirm, onCancel } = renderDialog()

    fireEvent.click(screen.getByRole('button', { name: 'Abandonar sesión' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Seguir entrenando' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})
