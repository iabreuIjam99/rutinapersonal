import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ExerciseId } from '../data/routine'
import { LocaleProvider } from '../i18n/LocaleProvider'
import { LOCALE_STORAGE_KEY } from '../i18n/types'
import { ExerciseVideoPlayer } from './ExerciseVideoPlayer'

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

const NAME = 'Sentadilla Goblet (mancuerna/kettlebell)'
const OTHER_NAME = 'Remo a una mano (por lado)'
const HINT = 'Peso frente al pecho'
const YOUTUBE_ID = 'dQw4w9WgXcQ'
const OTHER_ID = 'abcDEF12345'
const EMBED_URL = `https://www.youtube-nocookie.com/embed/${YOUTUBE_ID}?rel=0&modestbranding=1&autoplay=1&playsinline=1`
const WATCH_URL = `https://www.youtube.com/watch?v=${YOUTUBE_ID}`
const ALLOW =
  'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'

let online = true

function setOnline(value: boolean): void {
  online = value
}

function hasExternalImage(): boolean {
  return Array.from(document.querySelectorAll('img')).some((img) =>
    (img.getAttribute('src') ?? '').startsWith('https://'),
  )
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
  localStorage.clear()
})

function renderPlayer(exerciseId: ExerciseId = 'sentadilla-goblet', name: string = NAME) {
  return render(<ExerciseVideoPlayer exerciseId={exerciseId} name={name} hint={HINT} />)
}

describe('ExerciseVideoPlayer', () => {
  it('online con ID muestra preview 16:9, botón reproducible y enlace, sin iframe', () => {
    renderPlayer()

    const frame = screen.getByTestId('exercise-video-frame')
    expect(frame).toHaveClass(
      'aspect-video',
      'w-full',
      'overflow-hidden',
      'rounded-2xl',
      'border',
      'border-ink-700',
      'bg-ink-950',
    )
    expect(screen.getByTestId('video-poster')).toHaveAttribute(
      'src',
      `https://img.youtube.com/vi/${YOUTUBE_ID}/hqdefault.jpg`,
    )

    const play = screen.getByRole('button', { name: 'Reproducir video' })
    expect(play).toHaveClass('min-h-[48px]')
    const playIcon = play.querySelector('svg')
    expect(playIcon).not.toBeNull()
    expect(playIcon).toHaveAttribute('aria-hidden', 'true')

    const link = screen.getByRole('link', { name: 'Abrir en YouTube' })
    expect(link).toHaveAttribute('href', WATCH_URL)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link).toHaveClass('min-h-[48px]')
    const linkIcon = link.querySelector('svg')
    expect(linkIcon).not.toBeNull()
    expect(linkIcon).toHaveAttribute('aria-hidden', 'true')

    expect(screen.getAllByText(HINT)).toHaveLength(1)
    expect(screen.queryByTestId('exercise-animator')).not.toBeInTheDocument()
    expect(screen.queryByTestId('exercise-video-iframe')).not.toBeInTheDocument()
    expect(document.querySelector('iframe')).toBeNull()
  })

  it('al pulsar reproducir monta el iframe con URL exacta y atributos seguros', () => {
    renderPlayer()

    fireEvent.click(screen.getByRole('button', { name: 'Reproducir video' }))

    const iframe = screen.getByTestId('exercise-video-iframe')
    expect(iframe.tagName).toBe('IFRAME')
    expect(iframe).toHaveAttribute('src', EMBED_URL)
    expect(iframe).toHaveAttribute('title', `Video de técnica: ${NAME}`)
    expect(iframe).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin')
    expect(iframe).toHaveAttribute('allowfullscreen')
    expect(iframe).toHaveAttribute('allow', ALLOW)
    expect(iframe).toHaveClass('h-full', 'w-full')

    expect(screen.queryByTestId('video-poster')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Reproducir video' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Abrir en YouTube' })).toHaveAttribute(
      'href',
      WATCH_URL,
    )
    expect(screen.getAllByText(HINT)).toHaveLength(1)
    expect(screen.queryByTestId('exercise-animator')).not.toBeInTheDocument()
  })

  it('si el póster falla se oculta, el fondo sigue oscuro y el botón permite reproducir', () => {
    renderPlayer()

    fireEvent.error(screen.getByTestId('video-poster'))

    expect(screen.queryByTestId('video-poster')).not.toBeInTheDocument()
    expect(screen.getByTestId('exercise-video-frame')).toHaveClass('bg-ink-950')
    expect(screen.getByRole('button', { name: 'Reproducir video' })).toBeInTheDocument()
    expect(document.querySelector('iframe')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Reproducir video' }))

    expect(screen.getByTestId('exercise-video-iframe')).toHaveAttribute('src', EMBED_URL)
  })

  it('al cambiar de ejercicio o recuperar la conexión se vuelve a intentar cargar el póster', () => {
    const { rerender } = renderPlayer()
    fireEvent.error(screen.getByTestId('video-poster'))
    expect(screen.queryByTestId('video-poster')).not.toBeInTheDocument()

    rerender(
      <ExerciseVideoPlayer exerciseId="remo-una-mano" name={OTHER_NAME} hint={HINT} />,
    )
    expect(screen.getByTestId('video-poster')).toHaveAttribute(
      'src',
      `https://img.youtube.com/vi/${OTHER_ID}/hqdefault.jpg`,
    )

    fireEvent.error(screen.getByTestId('video-poster'))
    expect(screen.queryByTestId('video-poster')).not.toBeInTheDocument()

    act(() => {
      setOnline(false)
      window.dispatchEvent(new Event('offline'))
    })
    act(() => {
      setOnline(true)
      window.dispatchEvent(new Event('online'))
    })

    expect(screen.getByTestId('video-poster')).toHaveAttribute(
      'src',
      `https://img.youtube.com/vi/${OTHER_ID}/hqdefault.jpg`,
    )
  })

  it('sin ID usa el animador local sin aviso, sin controles de video y sin imagen externa', () => {
    renderPlayer('plancha-core')

    expect(screen.getByTestId('exercise-animator')).toBeInTheDocument()
    expect(screen.getAllByText(HINT)).toHaveLength(1)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Reproducir video' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.queryByTestId('exercise-video-frame')).not.toBeInTheDocument()
    expect(document.querySelector('iframe')).toBeNull()
    expect(hasExternalImage()).toBe(false)
  })

  it('sin ID y offline no muestra aviso', () => {
    setOnline(false)
    renderPlayer('plancha-core')

    expect(screen.getByTestId('exercise-animator')).toBeInTheDocument()
    expect(screen.getAllByText(HINT)).toHaveLength(1)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(document.querySelector('iframe')).toBeNull()
    expect(hasExternalImage()).toBe(false)
  })

  it('con ID pero offline muestra animador local y aviso offline sin controles', () => {
    setOnline(false)
    renderPlayer()

    expect(screen.getByTestId('exercise-animator')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Sin conexión. Mostrando la guía local.',
    )
    expect(screen.getAllByText(HINT)).toHaveLength(1)
    expect(
      screen.queryByRole('button', { name: 'Reproducir video' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.queryByTestId('exercise-video-frame')).not.toBeInTheDocument()
    expect(document.querySelector('iframe')).toBeNull()
    expect(hasExternalImage()).toBe(false)
  })

  it('pasar a offline mientras se reproduce desmonta el iframe y al volver muestra preview', () => {
    renderPlayer()
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir video' }))
    expect(screen.getByTestId('exercise-video-iframe')).toBeInTheDocument()

    act(() => {
      setOnline(false)
      window.dispatchEvent(new Event('offline'))
    })

    expect(document.querySelector('iframe')).toBeNull()
    expect(screen.getByTestId('exercise-animator')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Sin conexión. Mostrando la guía local.',
    )
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getAllByText(HINT)).toHaveLength(1)

    act(() => {
      setOnline(true)
      window.dispatchEvent(new Event('online'))
    })

    expect(document.querySelector('iframe')).toBeNull()
    expect(screen.queryByTestId('exercise-animator')).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reproducir video' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Abrir en YouTube' })).toHaveAttribute(
      'href',
      WATCH_URL,
    )
    expect(screen.getAllByText(HINT)).toHaveLength(1)
  })

  it('si el iframe falla muestra el fallback local, aviso de error y mantiene el enlace', () => {
    renderPlayer()
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir video' }))

    fireEvent.error(screen.getByTestId('exercise-video-iframe'))

    expect(document.querySelector('iframe')).toBeNull()
    expect(screen.getByTestId('exercise-animator')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'No se pudo reproducir el video. Mostrando la guía local.',
    )
    expect(screen.getAllByText(HINT)).toHaveLength(1)
    expect(screen.queryByRole('button', { name: 'Reproducir video' })).not.toBeInTheDocument()

    const link = screen.getByRole('link', { name: 'Abrir en YouTube' })
    expect(link).toHaveAttribute('href', WATCH_URL)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link).toHaveClass('min-h-[48px]')
  })

  it('cambiar de ejercicio reinicia la reproducción y el error', () => {
    const { rerender } = renderPlayer()
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir video' }))
    expect(screen.getByTestId('exercise-video-iframe')).toBeInTheDocument()

    rerender(
      <ExerciseVideoPlayer exerciseId="remo-una-mano" name={OTHER_NAME} hint={HINT} />,
    )

    expect(document.querySelector('iframe')).toBeNull()
    expect(screen.getByTestId('video-poster')).toHaveAttribute(
      'src',
      `https://img.youtube.com/vi/${OTHER_ID}/hqdefault.jpg`,
    )
    expect(screen.getByRole('button', { name: 'Reproducir video' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Abrir en YouTube' })).toHaveAttribute(
      'href',
      `https://www.youtube.com/watch?v=${OTHER_ID}`,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Reproducir video' }))
    fireEvent.error(screen.getByTestId('exercise-video-iframe'))
    expect(screen.getByRole('status')).toHaveTextContent(
      'No se pudo reproducir el video. Mostrando la guía local.',
    )

    rerender(
      <ExerciseVideoPlayer exerciseId="sentadilla-goblet" name={NAME} hint={HINT} />,
    )

    expect(document.querySelector('iframe')).toBeNull()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reproducir video' })).toBeInTheDocument()
    expect(screen.getByTestId('video-poster')).toHaveAttribute(
      'src',
      `https://img.youtube.com/vi/${YOUTUBE_ID}/hqdefault.jpg`,
    )
  })

  it('en inglés muestra los textos traducidos', () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'en')
    render(
      <LocaleProvider>
        <ExerciseVideoPlayer exerciseId="sentadilla-goblet" name={NAME} hint={HINT} />
      </LocaleProvider>,
    )

    expect(screen.getByRole('button', { name: 'Play video' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open on YouTube' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Play video' }))
    expect(screen.getByTestId('exercise-video-iframe')).toHaveAttribute(
      'title',
      `Technique video: ${NAME}`,
    )

    fireEvent.error(screen.getByTestId('exercise-video-iframe'))
    expect(screen.getByRole('status')).toHaveTextContent(
      'The video could not play. Showing the local guide.',
    )

    act(() => {
      setOnline(false)
      window.dispatchEvent(new Event('offline'))
    })
    expect(screen.getByRole('status')).toHaveTextContent(
      "You're offline. Showing the local guide.",
    )
  })
})
