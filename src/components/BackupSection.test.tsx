import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { BackupSection } from './BackupSection'
import { buildBackup, serializeBackup } from '../services/backupService'
import { resetDatabase } from '../db/testing'

describe('BackupSection', () => {
  beforeEach(async () => {
    await resetDatabase()
    localStorage.clear()
  })

  it('valida un JSON pegado y restaura tras confirmar', async () => {
    const onRestored = vi.fn()
    const backup = await buildBackup()
    render(<BackupSection onRestored={onRestored} />)

    fireEvent.change(screen.getByLabelText('O pega el JSON aquí'), {
      target: { value: serializeBackup(backup) },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Revisar y restaurar' }))

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Restaurar' }))

    await waitFor(() => expect(onRestored).toHaveBeenCalledTimes(1))
    expect(screen.getByText('Respaldo restaurado. Recargando…')).toBeInTheDocument()
  })

  it('muestra error con un JSON inválido', () => {
    render(<BackupSection onRestored={vi.fn()} />)

    fireEvent.change(screen.getByLabelText('O pega el JSON aquí'), {
      target: { value: '{oops' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Revisar y restaurar' }))

    expect(
      screen.getByText('El archivo no es un respaldo válido de MorningForge.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('avisa cuando no hay nada que revisar', () => {
    render(<BackupSection onRestored={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'Revisar y restaurar' }))

    expect(
      screen.getByText('Elige un archivo o pega un respaldo.'),
    ).toBeInTheDocument()
  })

  it('cancelar la confirmación no restaura', async () => {
    const onRestored = vi.fn()
    const backup = await buildBackup()
    render(<BackupSection onRestored={onRestored} />)

    fireEvent.change(screen.getByLabelText('O pega el JSON aquí'), {
      target: { value: serializeBackup(backup) },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Revisar y restaurar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(onRestored).not.toHaveBeenCalled()
  })
})
