import { beforeEach, describe, expect, test, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { SessionContext } from '../services/SessionProvider'
import type { SessionContextValue } from '../services/SessionProvider'
import type { ActiveSession } from '../engine/sessionReducer'
import { SessionPage } from './SessionPage'
import { formatTarget } from '../engine/format'
import { hapticTap, keepScreenAwake } from '../services/deviceFeedback'
import { loadWakeLockEnabled } from '../services/wakeLockPreference'
import { LocaleProvider } from '../i18n/LocaleProvider'
import { LOCALE_STORAGE_KEY } from '../i18n/types'

vi.mock('../services/deviceFeedback', () => ({
  hapticTap: vi.fn(),
  hapticRestEnd: vi.fn(),
  keepScreenAwake: vi.fn().mockResolvedValue(vi.fn()),
}))

function buildSession(overrides: Partial<ActiveSession> = {}): ActiveSession {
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
    sessionId: 'sess-1',
    phaseId: 'adaptacion',
    plan,
    cursor: 0,
    status: 'active',
    startedAt: Date.now(),
    finishedAt: null,
    restEndsAt: null,
    restTotalSeconds: null,
    completed: [],
    ...overrides,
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
    </SessionContext.Provider>
  )
}

function renderSessionEnglish(contextValue: SessionContextValue) {
  window.localStorage.setItem(LOCALE_STORAGE_KEY, 'en')
  return render(
    <LocaleProvider>
      <SessionContext.Provider value={contextValue}>
        <MemoryRouter initialEntries={['/session']}>
          <Routes>
            <Route path="/" element={<div data-testid="route-home">INICIO</div>} />
            <Route path="/summary" element={<div data-testid="route-summary">RESUMEN</div>} />
            <Route path="/session" element={<SessionPage />} />
          </Routes>
        </MemoryRouter>
      </SessionContext.Provider>
    </LocaleProvider>
  )
}

describe('SessionPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  test('sin sesión redirige a "/"', () => {
    renderSession(makeContext())
    expect(screen.getByTestId('route-home')).toBeInTheDocument()
    expect(screen.queryByTestId('route-summary')).not.toBeInTheDocument()
  })

  test('sesión finalizada redirige a "/summary"', () => {
    renderSession(makeContext({ session: buildSession({ status: 'finished', finishedAt: Date.now() }) }))
    expect(screen.getByTestId('route-summary')).toBeInTheDocument()
  })

  test('cursor 0 renderiza ejercicio, serie, objetivo y botón xl', () => {
    renderSession(makeContext({ session: buildSession() }))
    expect(screen.getByText('Calentamiento (hombros, cadera, rodillas)')).toBeInTheDocument()
    expect(screen.getByText('Ejercicio 1 de 2 · Serie 1 de 1')).toBeInTheDocument()
    expect(screen.getByText(formatTarget({ kind: 'reps', sets: 1, reps: 10 }))).toBeInTheDocument()
    const button = screen.getByRole('button', { name: 'Serie completada' })
    expect(button).toHaveClass('min-h-[88px]')
  })

  test('mantiene la pantalla encendida mientras dura la sesión', () => {
    renderSession(makeContext({ session: buildSession() }))
    expect(vi.mocked(keepScreenAwake)).toHaveBeenCalled()
  })

  test('el toggle de pantalla encendida persiste la preferencia', () => {
    renderSession(makeContext({ session: buildSession() }))

    const toggle = screen.getByRole('button', {
      name: 'Mantener la pantalla encendida',
    })
    expect(toggle).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(toggle)

    expect(loadWakeLockEnabled()).toBe(false)
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('Pantalla normal')).toBeInTheDocument()
  })

  test('renderiza ejercicios del catálogo v2 y el total dinámico del plan', () => {
    const plan: ActiveSession['plan'] = [
      {
        exerciseId: 'flexion-inclinada',
        setNumber: 1,
        setsTotal: 2,
        target: { kind: 'reps', sets: 2, reps: 8 },
        restAfterSeconds: 90,
        isLastOfSession: false,
      },
    ]

    renderSession(makeContext({ session: buildSession({ plan }) }))

    expect(screen.getByText('Flexión inclinada')).toBeInTheDocument()
    expect(screen.getByText('Ejercicio 1 de 1 · Serie 1 de 2')).toBeInTheDocument()
  })

  test('click en "Serie completada" llama completeSet y hapticTap', async () => {
    const completeSet = vi.fn().mockResolvedValue(undefined)
    renderSession(makeContext({ session: buildSession(), completeSet }))
    fireEvent.click(screen.getByRole('button', { name: 'Serie completada' }))
    expect(completeSet).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(hapticTap).toHaveBeenCalledTimes(1))
  })

  test('status resting muestra descanso, siguiente ejercicio y salta al hacer clic', () => {
    const skipRest = vi.fn()
    const session = buildSession({
      status: 'resting',
      restEndsAt: Date.now() + 90000,
      restTotalSeconds: 90,
      cursor: 0,
    })
    renderSession(makeContext({ session, skipRest }))
    expect(screen.getByText('Descanso')).toBeInTheDocument()
    expect(screen.getByText('Siguiente: Sentadilla Goblet (mancuerna/kettlebell)')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Saltar descanso' }))
    expect(skipRest).toHaveBeenCalledTimes(1)
  })

  test('durante el descanso se puede sumar o restar 15 segundos', () => {
    const adjustRest = vi.fn()
    const session = buildSession({
      status: 'resting',
      restEndsAt: Date.now() + 90000,
      restTotalSeconds: 90,
      cursor: 0,
    })
    renderSession(makeContext({ session, adjustRest }))

    fireEvent.click(screen.getByRole('button', { name: '+15 s' }))
    expect(adjustRest).toHaveBeenCalledWith(15)
    fireEvent.click(screen.getByRole('button', { name: '−15 s' }))
    expect(adjustRest).toHaveBeenCalledWith(-15)
  })

  test('los ajustes de descanso se desactivan en los límites', () => {
    const minSession = buildSession({
      status: 'resting',
      restEndsAt: Date.now() + 15000,
      restTotalSeconds: 15,
      cursor: 0,
    })
    const { unmount } = renderSession(makeContext({ session: minSession }))
    expect(screen.getByRole('button', { name: '−15 s' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '+15 s' })).toBeEnabled()
    unmount()

    const maxSession = buildSession({
      status: 'resting',
      restEndsAt: Date.now() + 300000,
      restTotalSeconds: 300,
      cursor: 0,
    })
    renderSession(makeContext({ session: maxSession }))
    expect(screen.getByRole('button', { name: '+15 s' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '−15 s' })).toBeEnabled()
  })

  test('"Salir" abre el diálogo y abandonar llama discard y navega a "/"', async () => {
    const discard = vi.fn().mockResolvedValue(undefined)
    renderSession(makeContext({ session: buildSession(), discard }))
    fireEvent.click(screen.getByRole('button', { name: 'Salir' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Abandonar sesión' }))
    expect(discard).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.getByTestId('route-home')).toBeInTheDocument())
  })

  test('si abandonar falla muestra un aviso y no navega', async () => {
    const discard = vi.fn().mockRejectedValue(new Error('quota'))
    renderSession(makeContext({ session: buildSession(), discard }))

    fireEvent.click(screen.getByRole('button', { name: 'Salir' }))
    fireEvent.click(screen.getByRole('button', { name: 'Abandonar sesión' }))

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('No pudimos abandonar la sesión'),
    )
    expect(screen.queryByTestId('route-home')).not.toBeInTheDocument()
  })

  test('la pantalla respeta los safe-area insets', () => {
    renderSession(makeContext({ session: buildSession() }))
    const screenEl = screen.getByTestId('session-screen')
    expect(screenEl).toHaveClass('min-h-dvh')
    expect(screenEl).toHaveClass('pt-[calc(1.5rem+env(safe-area-inset-top))]')
    expect(screenEl).toHaveClass('pb-[calc(1.5rem+env(safe-area-inset-bottom))]')
  })

  test('"Ver técnica" abre el sheet sin tocar la sesión', async () => {
    const completeSet = vi.fn().mockResolvedValue(undefined)
    renderSession(makeContext({ session: buildSession(), completeSet }))

    fireEvent.click(screen.getByRole('button', { name: 'Ver técnica' }))

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Movilidad de hombros, cadera y rodillas antes de cargar')).toBeInTheDocument()
    expect(completeSet).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Serie completada' })).toBeInTheDocument()
  })

  test('con el sheet abierto el contenido de la sesión queda inerte', () => {
    renderSession(makeContext({ session: buildSession() }))

    expect(screen.getByTestId('session-content')).not.toHaveAttribute('inert')

    fireEvent.click(screen.getByRole('button', { name: 'Ver técnica' }))
    expect(screen.getByTestId('session-content')).toHaveAttribute('inert')

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(screen.getByTestId('session-content')).not.toHaveAttribute('inert')
  })

  test('si guardar la serie falla muestra un aviso y no avanza', async () => {
    const completeSet = vi.fn().mockRejectedValue(new Error('quota'))
    renderSession(makeContext({ session: buildSession(), completeSet }))

    fireEvent.click(screen.getByRole('button', { name: 'Serie completada' }))

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('No pudimos guardar la serie')
    )
  })

  test('en inglés renderiza ejercicio, objetivo y acciones traducidos', () => {
    renderSessionEnglish(makeContext({ session: buildSession() }))

    expect(
      screen.getByText('Warm-up (shoulders, hips, knees)'),
    ).toBeInTheDocument()
    expect(screen.getByText('Exercise 1 of 2 · Set 1 of 1')).toBeInTheDocument()
    expect(
      screen.getByText('Shoulder, hip and knee mobility before loading'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Set completed' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'View technique' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Exit' })).toBeInTheDocument()
  })

  test('en inglés el SVG de técnica usa la etiqueta traducida', () => {
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false)
    renderSessionEnglish(makeContext({ session: buildSession() }))

    fireEvent.click(screen.getByRole('button', { name: 'View technique' }))

    expect(screen.getByTestId('exercise-svg')).toHaveAttribute('aria-label', 'Technique demo')
  })

  test('en inglés muestra el diálogo de salida traducido', () => {
    renderSessionEnglish(makeContext({ session: buildSession() }))

    fireEvent.click(screen.getByRole('button', { name: 'Exit' }))

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Discard the session?')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Discard session' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Keep training' }),
    ).toBeInTheDocument()
  })
})
