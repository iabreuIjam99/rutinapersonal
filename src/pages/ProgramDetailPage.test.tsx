import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import ProgramDetailPage from './ProgramDetailPage'
import {
  loadProgramProgress,
  markProgramSessionCompleted,
} from '../data/programProgress'
import {
  getProgram,
  phaseIdForProgramWeek,
} from '../data/programs'
import type { ProgramSession, ProgramWeek } from '../data/programs'
import { buildSessionPlan, estimateSessionSeconds } from '../engine/session'
import { getPhase } from '../engine/phase'
import { SessionContext } from '../services/SessionProvider'
import type { SessionContextValue } from '../services/SessionProvider'
import type { ActiveSession } from '../engine/sessionReducer'
import { LocaleProvider } from '../i18n/LocaleProvider'
import { LOCALE_STORAGE_KEY } from '../i18n/types'

const mockStart = vi.fn()

const providerValue = {
  session: null,
  finalizeStatus: 'idle',
  start: mockStart,
  completeSet: vi.fn(),
  skipRest: vi.fn(),
  finalize: vi.fn(),
  discard: vi.fn(),
  reset: vi.fn(),
} as unknown as SessionContextValue

function renderPage(
  overrides: Partial<SessionContextValue> = {},
  initialPath = '/programs/cuerpo-completo-casa',
) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <SessionContext.Provider value={{ ...providerValue, ...overrides }}>
        <Routes>
          <Route path="/programs/:programId" element={<ProgramDetailPage />} />
          <Route path="/programs" element={<div data-testid="programs-probe">PROGRAMAS</div>} />
          <Route path="/session" element={<div data-testid="session-probe">SESIÓN</div>} />
        </Routes>
      </SessionContext.Provider>
    </MemoryRouter>,
  )
}

function renderPageEnglish(initialPath = '/programs/cuerpo-completo-casa') {
  window.localStorage.setItem(LOCALE_STORAGE_KEY, 'en')
  return render(
    <LocaleProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <SessionContext.Provider value={providerValue}>
          <Routes>
            <Route path="/programs/:programId" element={<ProgramDetailPage />} />
            <Route
              path="/programs"
              element={<div data-testid="programs-probe">PROGRAMAS</div>}
            />
            <Route
              path="/session"
              element={<div data-testid="session-probe">SESIÓN</div>}
            />
          </Routes>
        </SessionContext.Provider>
      </MemoryRouter>
    </LocaleProvider>,
  )
}

function liveSession(): ActiveSession {
  return {
    sessionId: 'live-session',
    phaseId: 'adaptacion',
    plan: buildSessionPlan(getPhase('adaptacion'), ['calentamiento']),
    cursor: 0,
    status: 'active',
    startedAt: Date.now() - 60_000,
    finishedAt: null,
    restEndsAt: null,
    restTotalSeconds: null,
    completed: [],
  }
}

function sessionCard(title: string): HTMLElement {
  const card = screen.getByRole('heading', { name: title }).closest('li')
  if (!(card instanceof HTMLElement)) {
    throw new Error(`No card found for ${title}`)
  }
  return card
}

function expectedMinutes(week: ProgramWeek, session: ProgramSession): number {
  return Math.round(
    estimateSessionSeconds(
      buildSessionPlan(
        getPhase(phaseIdForProgramWeek(week.weekNumber)),
        session.exerciseIds,
      ),
    ) / 60,
  )
}

describe('ProgramDetailPage', () => {
  beforeEach(() => {
    localStorage.clear()
    mockStart.mockReset()
    mockStart.mockResolvedValue(undefined)
  })

  it('muestra la cabecera y los datos de la pestaña Acerca de', () => {
    renderPage()

    expect(
      screen.getByRole('heading', { name: 'Cuerpo Completo en Casa' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Fuerza base sin equipamiento complicado.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Bajo impacto')).toBeInTheDocument()
    expect(screen.getAllByText('Principiante').length).toBeGreaterThanOrEqual(1)

    expect(screen.getByText('Nivel')).toBeInTheDocument()
    expect(screen.getByText('Objetivo')).toBeInTheDocument()
    expect(screen.getByText(/Crear una base de fuerza/)).toBeInTheDocument()
    expect(screen.getByText('Duración')).toBeInTheDocument()
    expect(screen.getByText('4 semanas')).toBeInTheDocument()
    expect(screen.getByText('Frecuencia')).toBeInTheDocument()
    expect(screen.getByText('3 sesiones/semana')).toBeInTheDocument()
    expect(screen.getByText('Tiempo por sesión')).toBeInTheDocument()
    expect(screen.getByText('≈ 25 min')).toBeInTheDocument()
    expect(screen.getByText('Equipo')).toBeInTheDocument()
    expect(
      screen.getByText('Mancuernas · Kettlebell · Peso corporal'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Un plan de tres días para mover todo el cuerpo en casa/),
    ).toBeInTheDocument()
  })

  it('expone pestañas accesibles y un control de volver de al menos 48 px', () => {
    renderPage()

    const about = screen.getByRole('tab', { name: 'Acerca de' })
    const sessions = screen.getByRole('tab', { name: 'Sesiones' })

    expect(about).toHaveAttribute('aria-selected', 'true')
    expect(sessions).toHaveAttribute('aria-selected', 'false')
    expect(about).toHaveClass('min-h-[48px]')
    expect(sessions).toHaveClass('min-h-[48px]')
    expect(screen.getByRole('tablist')).toBeInTheDocument()

    const back = screen.getByRole('link', { name: /volver a programas/i })
    expect(back).toHaveAttribute('href', '/programs')
    expect(back).toHaveClass('min-h-[48px]')
  })

  it('inscribe el programa, guarda el id y cambia a la pestaña Sesiones', () => {
    renderPage()

    fireEvent.click(
      screen.getByRole('button', { name: 'Inscribirse en este programa' }),
    )

    expect(loadProgramProgress().enrolledProgramId).toBe('cuerpo-completo-casa')
    expect(
      screen.getByText('0 de 12 sesiones completadas'),
    ).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Sesiones' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it('al elegir Sem. 4 muestra el resumen y las sesiones de esa semana', () => {
    renderPage()

    fireEvent.click(screen.getByRole('tab', { name: 'Sesiones' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sem. 4' }))

    const week = getProgram('cuerpo-completo-casa')!.weeks[3]!
    expect(screen.getByRole('button', { name: 'Sem. 4' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(
      screen.getByRole('heading', { name: week.title }),
    ).toBeInTheDocument()
    expect(screen.getByText(week.summary)).toBeInTheDocument()

    for (const session of week.sessions) {
      const card = sessionCard(session.title)
      expect(
        within(card).getByText(session.description),
      ).toBeInTheDocument()
      expect(
        within(card).getByText(
          `${session.exerciseIds.length} ejercicios · ≈ ${expectedMinutes(week, session)} min`,
        ),
      ).toBeInTheDocument()
      expect(
        within(card).getByRole('button', { name: 'Empezar' }),
      ).toBeInTheDocument()
    }
  })

  it('marca con ✓ la sesión completada y ofrece reanudar el programa', () => {
    markProgramSessionCompleted('cuerpo-completo-casa', 'w1-s1')

    renderPage()

    expect(
      screen.getByRole('button', { name: 'Reanudar programa' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('1 de 12 sesiones completadas'),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Sesiones' }))

    expect(
      within(sessionCard('Full body suave')).getByLabelText('Completada'),
    ).toBeInTheDocument()
    expect(
      within(sessionCard('Piernas y core')).queryByLabelText('Completada'),
    ).toBeNull()
  })

  it('inicia la sesión exacta, inscríbe antes si hace falta y navega', async () => {
    renderPage()

    fireEvent.click(screen.getByRole('tab', { name: 'Sesiones' }))
    fireEvent.click(
      within(sessionCard('Full body suave')).getByRole('button', {
        name: 'Empezar',
      }),
    )

    await waitFor(() =>
      expect(mockStart).toHaveBeenCalledWith({
        workoutKind: 'program',
        programRef: {
          programId: 'cuerpo-completo-casa',
          sessionId: 'w1-s1',
        },
      }),
    )
    expect(loadProgramProgress().enrolledProgramId).toBe('cuerpo-completo-casa')
    await waitFor(() =>
      expect(screen.getByTestId('session-probe')).toBeInTheDocument(),
    )
  })

  it('con una sesión viva no ofrece empezar y permite continuar', async () => {
    renderPage({ session: liveSession() })

    expect(screen.getByText(/entrenamiento en curso/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Sesiones' }))
    expect(
      screen.queryByRole('button', { name: 'Empezar' }),
    ).not.toBeInTheDocument()

    fireEvent.click(
      screen.getByRole('button', { name: 'Continuar entrenamiento' }),
    )

    expect(mockStart).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(screen.getByTestId('session-probe')).toBeInTheDocument(),
    )
  })

  it('si start falla avisa y se queda en el detalle', async () => {
    mockStart.mockRejectedValueOnce(new Error('quota'))

    renderPage()
    fireEvent.click(screen.getByRole('tab', { name: 'Sesiones' }))
    fireEvent.click(
      within(sessionCard('Full body suave')).getByRole('button', {
        name: 'Empezar',
      }),
    )

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        'No pudimos iniciar la sesión',
      ),
    )
    expect(screen.queryByTestId('session-probe')).not.toBeInTheDocument()
  })

  it('con un id inválido muestra Programa no encontrado y enlaza a programas', async () => {
    renderPage({}, '/programs/no-existe')

    expect(
      screen.getByRole('heading', { name: 'Programa no encontrado' }),
    ).toBeInTheDocument()

    const link = screen.getByRole('link', { name: /volver a programas/i })
    expect(link).toHaveAttribute('href', '/programs')

    fireEvent.click(link)
    await waitFor(() =>
      expect(screen.getByTestId('programs-probe')).toBeInTheDocument(),
    )
  })

  it('en inglés renderiza cabecera, filas de Acerca de, pestañas e inscripción', () => {
    renderPageEnglish()

    expect(
      screen.getByRole('heading', { name: 'Full Body at Home' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Base strength without complicated equipment.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Low impact')).toBeInTheDocument()
    expect(screen.getAllByText('Beginner').length).toBeGreaterThanOrEqual(1)

    expect(screen.getByText('Level')).toBeInTheDocument()
    expect(screen.getByText('Goal')).toBeInTheDocument()
    expect(
      screen.getByText(/Build a foundation of strength/),
    ).toBeInTheDocument()
    expect(screen.getByText('Duration')).toBeInTheDocument()
    expect(screen.getByText('4 weeks')).toBeInTheDocument()
    expect(screen.getByText('Frequency')).toBeInTheDocument()
    expect(screen.getByText('3 sessions/week')).toBeInTheDocument()
    expect(screen.getByText('Time per session')).toBeInTheDocument()
    expect(screen.getByText('≈ 25 min')).toBeInTheDocument()
    expect(screen.getByText('Equipment')).toBeInTheDocument()
    expect(
      screen.getByText('Dumbbells · Kettlebell · Bodyweight'),
    ).toBeInTheDocument()

    expect(screen.getByRole('tab', { name: 'About' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Sessions' })).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /back to programs/i }),
    ).toHaveAttribute('href', '/programs')
    expect(
      screen.getByRole('button', { name: 'Enroll in this program' }),
    ).toBeInTheDocument()
  })

  it('en inglés muestra semanas y sesiones con el botón Start', () => {
    renderPageEnglish()

    fireEvent.click(screen.getByRole('tab', { name: 'Sessions' }))
    expect(screen.getByRole('button', { name: 'Wk 1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Wk 4' }))

    expect(screen.getByRole('button', { name: 'Wk 4' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(
      screen.getByRole('heading', { name: 'Strong finish' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Consolidate the work and celebrate the cycle.'),
    ).toBeInTheDocument()

    const card = sessionCard('Gentle full body')
    expect(within(card).getByRole('button', { name: 'Start' })).toBeInTheDocument()
  })
})
