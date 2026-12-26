import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { ActiveSession } from '../engine/sessionReducer'
import { SessionContext } from '../services/SessionProvider'
import type { SessionContextValue } from '../services/SessionProvider'
import { SessionPage } from './SessionPage'

vi.mock('../services/deviceFeedback', () => ({
  hapticTap: vi.fn(),
  hapticRestEnd: vi.fn(),
  keepScreenAwake: vi.fn().mockResolvedValue(vi.fn()),
}))

vi.mock('../data/exerciseVideos', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../data/exerciseVideos')>()
  return {
    ...actual,
    getExerciseYoutubeId: (exerciseId: string): string | undefined =>
      exerciseId === 'calentamiento' ? 'dQw4w9WgXcQ' : undefined,
  }
})

const EMBED_URL =
  'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1&autoplay=1&playsinline=1'
const WATCH_URL = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'

function buildSession(): ActiveSession {
  const plan: ActiveSession['plan'] = [
    {
      exerciseId: 'calentamiento',
      setNumber: 1,
      setsTotal: 1,
      target: { kind: 'reps', sets: 1, reps: 10 },
      restAfterSeconds: 90,
      isLastOfSession: false,
    },
    {
      exerciseId: 'sentadilla-goblet',
      setNumber: 1,
      setsTotal: 2,
      target: { kind: 'reps', sets: 2, reps: 8 },
      restAfterSeconds: 90,
      isLastOfSession: false,
    },
  ]
  return {
    sessionId: 'sess-video-1',
    phaseId: 'adaptacion',
    plan,
    cursor: 0,
    status: 'active',
    startedAt: Date.now(),
    finishedAt: null,
    restEndsAt: null,
    restTotalSeconds: null,
    completed: [],
  }
}

function makeContext(overrides: Partial<SessionContextValue> = {}): SessionContextValue {
  return {
    session: null,
    finalizeStatus: 'idle',
    start: vi.fn().mockResolvedValue(undefined),
    completeSet: vi.fn().mockResolvedValue(undefined),
    skipRest: vi.fn(),
    adjustRest: vi.fn(),
    finalize: vi.fn().mockResolvedValue(undefined),
    discard: vi.fn().mockResolvedValue(undefined),
    reset: vi.fn(),
    ...overrides,
  }
}

function renderSession(contextValue: SessionContextValue) {
  return render(
    <SessionContext.Provider value={contextValue}>
      <MemoryRouter initialEntries={['/session']}>
        <Routes>
          <Route path="/" element={<div data-testid="route-home">INICIO</div>} />
          <Route path="/summary" element={<div data-testid="route-summary">RESUMEN</div>} />
          <Route path="/session" element={<SessionPage />} />
        </Routes>
      </MemoryRouter>
    </SessionContext.Provider>,
  )
}

beforeEach(() => {
  localStorage.clear()
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    get: () => true,
  })
})

afterEach(() => {
  Reflect.deleteProperty(window.navigator, 'onLine')
})

describe('SessionPage video', () => {
  test('Ver técnica abre el reproductor y reproducir no llama completeSet ni navega', () => {
    const completeSet = vi.fn().mockResolvedValue(undefined)
    renderSession(makeContext({ session: buildSession(), completeSet }))

    expect(document.querySelector('iframe')).toBeNull()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Ver técnica' }))

    const dialog = screen.getByRole('dialog', {
      name: 'Técnica: Calentamiento (hombros, cadera, rodillas)',
    })
    expect(dialog).toBeInTheDocument()
    expect(document.querySelector('iframe')).toBeNull()

    const play = screen.getByRole('button', { name: 'Reproducir video' })
    expect(play).toHaveClass('min-h-[48px]')
    const link = screen.getByRole('link', { name: 'Abrir en YouTube' })
    expect(link).toHaveAttribute('href', WATCH_URL)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')

    fireEvent.click(play)

    const iframe = screen.getByTestId('exercise-video-iframe')
    expect(iframe).toHaveAttribute('src', EMBED_URL)
    expect(completeSet).not.toHaveBeenCalled()
    expect(screen.queryByTestId('route-home')).not.toBeInTheDocument()
    expect(screen.queryByTestId('route-summary')).not.toBeInTheDocument()
    expect(screen.getByTestId('session-screen')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Serie completada' })).toBeInTheDocument()
  })
})
