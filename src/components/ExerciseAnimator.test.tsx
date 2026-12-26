import { describe, expect, it, vi, afterEach } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { ExerciseAnimator } from './ExerciseAnimator'

const HINT = 'Peso frente al pecho, rodillas hacia fuera, baja hasta paralelo'

function renderAnimator(
  exerciseId:
    | 'sentadilla-goblet'
    | 'calentamiento'
    | 'press-inclinado-banco' = 'sentadilla-goblet',
) {
  return render(<ExerciseAnimator exerciseId={exerciseId} hint={HINT} />)
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('ExerciseAnimator', () => {
  it('renders a compact animating thumbnail without hint or pause controls', () => {
    render(<ExerciseAnimator exerciseId="sentadilla-goblet" hint={HINT} compact />)

    expect(screen.getByTestId('exercise-animator')).toBeInTheDocument()
    expect(screen.queryByText(HINT)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /pausar/i })).not.toBeInTheDocument()
    expect(screen.getByTestId('exercise-frame-0')).toBeInTheDocument()
  })

  it('alterna 0 → 1 → 0 cada 850 ms', () => {
    vi.useFakeTimers()
    renderAnimator()
    const root = screen.getByTestId('exercise-animator')
    expect(root).toHaveAttribute('data-active', '0')
    act(() => {
      vi.advanceTimersByTime(850)
    })
    expect(root).toHaveAttribute('data-active', '1')
    act(() => {
      vi.advanceTimersByTime(850)
    })
    expect(root).toHaveAttribute('data-active', '0')
  })

  it('Pausar congela el frame y Reanudar continúa', () => {
    vi.useFakeTimers()
    renderAnimator()
    const root = screen.getByTestId('exercise-animator')

    const pause = screen.getByRole('button', { name: 'Pausar' })
    expect(pause).toHaveAttribute('aria-pressed', 'true')
    expect(pause).toHaveClass('min-h-[48px]')
    fireEvent.click(pause)

    act(() => {
      vi.advanceTimersByTime(1700)
    })
    expect(root).toHaveAttribute('data-active', '0')

    const resume = screen.getByRole('button', { name: 'Reanudar' })
    expect(resume).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(resume)
    act(() => {
      vi.advanceTimersByTime(850)
    })
    expect(root).toHaveAttribute('data-active', '1')
  })

  it('calentamiento usa el SVG y no ofrece pausa', () => {
    renderAnimator('calentamiento')
    expect(screen.getByTestId('exercise-svg')).toBeInTheDocument()
    expect(screen.getByTestId('exercise-svg')).toHaveAttribute(
      'aria-label',
      'Demostración de técnica',
    )
    expect(screen.queryByRole('button', { name: /pausar|reanudar/i })).not.toBeInTheDocument()
    expect(screen.queryByTestId('exercise-frame-0')).not.toBeInTheDocument()
  })

  it('si una foto falla cae al SVG', () => {
    renderAnimator()
    fireEvent.error(screen.getByTestId('exercise-frame-0'))
    expect(screen.getByTestId('exercise-svg')).toBeInTheDocument()
  })

  it('un diagrama se muestra completo, en contenedor redondeado, sin pausa ni timers', () => {
    vi.useFakeTimers()
    renderAnimator('press-inclinado-banco')
    const root = screen.getByTestId('exercise-animator')
    const container = screen.getByRole('img', { name: 'Demostración de la técnica' })
    const diagram = screen.getByTestId('exercise-diagram')

    expect(root).toHaveAttribute('data-active', '0')
    expect(container).toHaveClass('rounded-2xl')
    expect(container).toHaveClass('bg-ink-900')
    expect(diagram).toHaveAttribute(
      'src',
      '/exercises/press-inclinado-banco/diagram.jpg',
    )
    expect(diagram).toHaveClass('object-contain')
    expect(screen.queryByTestId('exercise-frame-0')).not.toBeInTheDocument()
    expect(screen.getByText(HINT)).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /pausar|reanudar/i }),
    ).not.toBeInTheDocument()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('la miniatura del diagrama usa object-contain y no muestra hint ni pausa', () => {
    render(<ExerciseAnimator exerciseId="press-inclinado-banco" hint={HINT} compact />)

    expect(screen.getByTestId('exercise-diagram')).toHaveClass('object-contain')
    expect(screen.getByTestId('exercise-diagram')).toHaveAttribute(
      'src',
      '/exercises/press-inclinado-banco/diagram.jpg',
    )
    expect(screen.queryByText(HINT)).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /pausar|reanudar/i }),
    ).not.toBeInTheDocument()
  })

  it('si un diagrama falla cae al SVG', () => {
    renderAnimator('press-inclinado-banco')
    fireEvent.error(screen.getByTestId('exercise-diagram'))
    expect(screen.getByTestId('exercise-svg')).toBeInTheDocument()
    expect(screen.queryByTestId('exercise-diagram')).not.toBeInTheDocument()
  })

  it('muestra el hint y solo rutas locales', () => {
    renderAnimator()
    expect(screen.getByText(HINT)).toBeInTheDocument()
    const srcs = [
      screen.getByTestId('exercise-frame-0').getAttribute('src'),
      screen.getByTestId('exercise-frame-1').getAttribute('src'),
    ]
    expect(srcs).toEqual(['/exercises/sentadilla-goblet/0.jpg', '/exercises/sentadilla-goblet/1.jpg'])
  })

  it('al desmontar no deja timers vivos', () => {
    vi.useFakeTimers()
    const { unmount } = renderAnimator()
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('en pausa o tras un fallo no queda ningún timer', () => {
    vi.useFakeTimers()
    renderAnimator()
    expect(vi.getTimerCount()).toBe(1)

    fireEvent.click(screen.getByRole('button', { name: 'Pausar' }))
    expect(vi.getTimerCount()).toBe(0)

    fireEvent.click(screen.getByRole('button', { name: 'Reanudar' }))
    expect(vi.getTimerCount()).toBe(1)

    fireEvent.error(screen.getByTestId('exercise-frame-0'))
    expect(vi.getTimerCount()).toBe(0)
  })

  it('con prefers-reduced-motion no alterna ni ofrece pausa', () => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })
    )
    renderAnimator()
    const root = screen.getByTestId('exercise-animator')

    act(() => {
      vi.advanceTimersByTime(2000)
    })

    expect(root).toHaveAttribute('data-active', '0')
    expect(screen.queryByRole('button', { name: /pausar|reanudar/i })).not.toBeInTheDocument()
    expect(vi.getTimerCount()).toBe(0)
  })
})
