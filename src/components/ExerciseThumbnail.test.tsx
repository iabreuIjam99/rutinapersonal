import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ExerciseId } from '../data/routine'
import { ExerciseThumbnail } from './ExerciseThumbnail'

const { getYoutubeIdMock } = vi.hoisted(() => ({
  getYoutubeIdMock: vi.fn<(exerciseId: ExerciseId) => string | undefined>(),
}))

vi.mock('../data/exerciseVideos', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../data/exerciseVideos')>()
  return {
    ...actual,
    getExerciseYoutubeId: getYoutubeIdMock,
  }
})

const HINT = 'Peso frente al pecho'
const YOUTUBE_ID = 'dQw4w9WgXcQ'
const OTHER_ID = 'abcDEF12345'

let online = true

function setOnline(value: boolean): void {
  online = value
}

beforeEach(() => {
  online = true
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    get: () => online,
  })
  getYoutubeIdMock.mockReset()
  getYoutubeIdMock.mockImplementation((exerciseId) =>
    exerciseId === 'sentadilla-goblet'
      ? YOUTUBE_ID
      : exerciseId === 'remo-una-mano'
        ? OTHER_ID
        : undefined,
  )
})

afterEach(() => {
  Reflect.deleteProperty(window.navigator, 'onLine')
})

function renderThumbnail(exerciseId: ExerciseId = 'sentadilla-goblet') {
  return render(
    <ExerciseThumbnail exerciseId={exerciseId} hint={HINT} className="h-full w-full" />,
  )
}

function hasExternalImage(): boolean {
  return Array.from(document.querySelectorAll('img')).some((img) =>
    (img.getAttribute('src') ?? '').startsWith('https://'),
  )
}

describe('ExerciseThumbnail', () => {
  it('online con ID muestra la miniatura hqdefault, lazy, object-cover y el icono Play sin iframe ni animador', () => {
    const { container } = renderThumbnail()

    const img = screen.getByTestId('youtube-thumbnail')
    expect(img.tagName).toBe('IMG')
    expect(img).toHaveAttribute(
      'src',
      `https://img.youtube.com/vi/${YOUTUBE_ID}/hqdefault.jpg`,
    )
    expect(img).toHaveAttribute('loading', 'lazy')
    expect(img).toHaveAttribute('decoding', 'async')
    expect(img).toHaveAttribute('alt', '')
    expect(img).toHaveAttribute('aria-hidden', 'true')
    expect(img).toHaveAttribute('referrerpolicy', 'no-referrer')
    expect(img).toHaveClass('h-full', 'w-full', 'object-cover')

    const wrapper = screen.getByTestId('exercise-thumbnail')
    expect(wrapper).toHaveClass('rounded-2xl')
    expect(wrapper).toHaveClass('h-full', 'w-full')

    const play = screen.getByTestId('thumbnail-play')
    expect(play.tagName.toLowerCase()).toBe('svg')
    expect(play).toHaveAttribute('aria-hidden', 'true')

    expect(screen.queryByTestId('exercise-animator')).not.toBeInTheDocument()
    expect(container.querySelector('iframe')).toBeNull()
  })

  it('sin ID usa el animador local compacto y no renderiza imagen externa ni Play', () => {
    renderThumbnail('plancha-core')

    const animator = screen.getByTestId('exercise-animator')
    expect(animator).toBeInTheDocument()
    expect(animator).toHaveClass('h-full', 'w-full')
    expect(screen.queryByTestId('youtube-thumbnail')).not.toBeInTheDocument()
    expect(screen.queryByTestId('thumbnail-play')).not.toBeInTheDocument()
    expect(screen.queryByText(HINT)).not.toBeInTheDocument()
    expect(hasExternalImage()).toBe(false)
    expect(document.querySelector('iframe')).toBeNull()
  })

  it('offline con ID cae al animador local sin imagen externa ni iframe', () => {
    setOnline(false)
    renderThumbnail('sentadilla-goblet')

    expect(screen.getByTestId('exercise-animator')).toBeInTheDocument()
    expect(screen.queryByTestId('youtube-thumbnail')).not.toBeInTheDocument()
    expect(screen.queryByTestId('thumbnail-play')).not.toBeInTheDocument()
    expect(hasExternalImage()).toBe(false)
    expect(document.querySelector('iframe')).toBeNull()
  })

  it('si la miniatura falla con onError muestra el animador local', () => {
    renderThumbnail()

    fireEvent.error(screen.getByTestId('youtube-thumbnail'))

    expect(screen.getByTestId('exercise-animator')).toBeInTheDocument()
    expect(screen.queryByTestId('youtube-thumbnail')).not.toBeInTheDocument()
    expect(hasExternalImage()).toBe(false)
    expect(document.querySelector('iframe')).toBeNull()
  })

  it('cambiar de ejercicio limpia el error y vuelve a mostrar la miniatura', () => {
    const { rerender } = renderThumbnail('sentadilla-goblet')
    fireEvent.error(screen.getByTestId('youtube-thumbnail'))
    expect(screen.queryByTestId('youtube-thumbnail')).not.toBeInTheDocument()

    rerender(
      <ExerciseThumbnail exerciseId="remo-una-mano" hint={HINT} className="h-full w-full" />,
    )

    const img = screen.getByTestId('youtube-thumbnail')
    expect(img).toHaveAttribute(
      'src',
      `https://img.youtube.com/vi/${OTHER_ID}/hqdefault.jpg`,
    )
    expect(screen.queryByTestId('exercise-animator')).not.toBeInTheDocument()
  })

  it('cambiar online limpia el error y al volver online reaparece la miniatura', () => {
    renderThumbnail()
    fireEvent.error(screen.getByTestId('youtube-thumbnail'))
    expect(screen.getByTestId('exercise-animator')).toBeInTheDocument()

    act(() => {
      setOnline(false)
      window.dispatchEvent(new Event('offline'))
    })
    expect(screen.getByTestId('exercise-animator')).toBeInTheDocument()
    expect(screen.queryByTestId('youtube-thumbnail')).not.toBeInTheDocument()

    act(() => {
      setOnline(true)
      window.dispatchEvent(new Event('online'))
    })
    expect(screen.getByTestId('youtube-thumbnail')).toBeInTheDocument()
    expect(screen.queryByTestId('exercise-animator')).not.toBeInTheDocument()
  })
})
