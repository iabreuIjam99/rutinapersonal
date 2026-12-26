import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ExerciseId } from '../data/routine'
import { TechniqueSheet } from './TechniqueSheet'

vi.mock('../data/exerciseVideos', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../data/exerciseVideos')>()
  return {
    ...actual,
    getExerciseYoutubeId: (exerciseId: ExerciseId): string | undefined =>
      exerciseId === 'press-inclinado-banco'
        ? undefined
        : actual.getExerciseYoutubeId(exerciseId),
  }
})

beforeEach(() => {
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    get: () => true,
  })
})

afterEach(() => {
  Reflect.deleteProperty(window.navigator, 'onLine')
})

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

  it('abierto muestra nombre, hint y el reproductor', () => {
    render(<TechniqueSheet {...props} />)
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByRole('heading', { name: props.name })).toBeInTheDocument()
    expect(screen.getByText(props.hint)).toBeInTheDocument()
    expect(screen.getByTestId('exercise-video')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reproducir video' })).toBeInTheDocument()
    expect(document.querySelector('iframe')).toBeNull()
  })

  it('abierto con un ejercicio de banco muestra su diagrama único', () => {
    render(<TechniqueSheet {...props} exerciseId="press-inclinado-banco" />)

    expect(screen.getByTestId('exercise-diagram')).toHaveAttribute(
      'src',
      '/exercises/press-inclinado-banco/diagram.jpg',
    )
    expect(screen.queryByTestId('exercise-frame-0')).not.toBeInTheDocument()
  })

  it('sin ID muestra el fallback local sin aviso ni controles de video', () => {
    render(<TechniqueSheet {...props} exerciseId="press-inclinado-banco" />)

    expect(screen.getByTestId('exercise-animator')).toBeInTheDocument()
    expect(screen.getAllByText(props.hint)).toHaveLength(1)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Reproducir video' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(document.querySelector('iframe')).toBeNull()
  })

  it('cerrar y reabrir el panel reinicia la reproducción', () => {
    const videoProps = {
      ...props,
      exerciseId: 'remo-una-mano' as const,
      name: 'Remo a una mano',
    }
    const { rerender } = render(<TechniqueSheet {...videoProps} />)

    fireEvent.click(screen.getByRole('button', { name: 'Reproducir video' }))
    expect(screen.getByTestId('exercise-video-iframe')).toBeInTheDocument()

    rerender(<TechniqueSheet {...videoProps} open={false} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    rerender(<TechniqueSheet {...videoProps} open />)
    expect(document.querySelector('iframe')).toBeNull()
    expect(screen.getByRole('button', { name: 'Reproducir video' })).toBeInTheDocument()
    expect(screen.getByTestId('video-poster')).toHaveAttribute(
      'src',
      'https://img.youtube.com/vi/Pw3glZCQMGM/hqdefault.jpg',
    )
  })

  it('cambiar de ejercicio dentro del panel reinicia la reproducción', () => {
    const { rerender } = render(
      <TechniqueSheet {...props} exerciseId="remo-una-mano" name="Remo a una mano" />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Reproducir video' }))
    expect(screen.getByTestId('exercise-video-iframe')).toBeInTheDocument()

    rerender(
      <TechniqueSheet {...props} exerciseId="flexion-inclinada" name="Flexión inclinada" />,
    )

    expect(document.querySelector('iframe')).toBeNull()
    expect(screen.getByRole('button', { name: 'Reproducir video' })).toBeInTheDocument()
    expect(screen.getByTestId('video-poster')).toHaveAttribute(
      'src',
      'https://img.youtube.com/vi/NEdo_I3OuVk/hqdefault.jpg',
    )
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
