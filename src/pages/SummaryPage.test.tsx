import { describe, expect, test, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { SessionContext, type SessionContextValue } from '../services/SessionProvider'
import type { ActiveSession } from '../engine/sessionReducer'
import type { PlanEntry } from '../engine/session'
import { SummaryPage } from './SummaryPage'

function HomeProbe() {
  return <div data-testid="home-probe">HOY</div>
}

const fixedNow = 1_700_000_000_000

function makeEntry(setNumber: number): PlanEntry {
  return {
    exerciseId: 'sentadilla-goblet',
    setNumber,
    setsTotal: 2,
    target: { kind: 'reps', sets: 2, reps: 8 },
    restAfterSeconds: 90,
    isLastOfSession: false,
  }
}

const finishedSession: ActiveSession = {
  sessionId: 's1',
  phaseId: 'adaptacion',
  plan: [],
  cursor: 0,
  status: 'finished',
  startedAt: fixedNow - 16 * 60 * 1000,
  finishedAt: fixedNow - 1 * 60 * 1000,
  restEndsAt: null,
  restTotalSeconds: null,
  completed: [
    { entry: makeEntry(1), completedAt: fixedNow },
    { entry: makeEntry(2), completedAt: fixedNow },
  ],
}

function renderPage(session: ActiveSession | null, finalizeStatus: SessionContextValue['finalizeStatus'] = 'idle') {
  const finalize = vi.fn()
  const reset = vi.fn()
  const providerValue = {
    session,
    finalizeStatus,
    start: vi.fn(),
    completeSet: vi.fn(),
    skipRest: vi.fn(),
    adjustRest: vi.fn(),
    finalize,
    discard: vi.fn(),
    reset,
  } as SessionContextValue

  render(
    <MemoryRouter initialEntries={['/summary']}>
      <SessionContext.Provider value={providerValue}>
        <Routes>
          <Route path="/" element={<HomeProbe />} />
          <Route path="/summary" element={<SummaryPage />} />
        </Routes>
      </SessionContext.Provider>
    </MemoryRouter>
  )

  return { finalize, reset }
}

describe('SummaryPage', () => {
  afterEach(cleanup)

  test('sesión terminada: muestra métricas y finaliza al montar', async () => {
    const { finalize, reset } = renderPage(finishedSession)

    expect(screen.getByText('Sesión completada')).toBeInTheDocument()
    expect(screen.getByText('15 min')).toBeInTheDocument()
    expect(screen.getByText('2 series')).toBeInTheDocument()
    expect(screen.getByText('Adaptación')).toBeInTheDocument()
    expect(finalize).toHaveBeenCalledTimes(1)

    const button = screen.getByRole('button', { name: 'Volver al inicio' })
    fireEvent.click(button)
    expect(reset).toHaveBeenCalledTimes(1)
    await waitFor(() => {
      expect(screen.getByTestId('home-probe')).toHaveTextContent('HOY')
    })
  })

  test('sin sesión redirige a /', async () => {
    renderPage(null)
    expect(screen.queryByText('Sesión completada')).not.toBeInTheDocument()
    await waitFor(() => {
      expect(screen.getByTestId('home-probe')).toHaveTextContent('HOY')
    })
  })

  test('si el guardado falla avisa, permite reintentar y bloquea la salida', () => {
    const { finalize } = renderPage(finishedSession, 'error')

    expect(screen.getByText('No pudimos guardar la sesión')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Volver al inicio' })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar guardado' }))
    expect(finalize).toHaveBeenCalledTimes(2)
  })
})
