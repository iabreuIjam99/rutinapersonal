import { describe, expect, test, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { SessionContext, type SessionContextValue } from '../services/SessionProvider'
import { loadDashboard } from '../services/sessionService'
import type { DashboardData } from '../services/sessionService'
import { getPhase } from '../engine/phase'
import type { ActiveSession } from '../engine/sessionReducer'
import {
  PROGRAM_PROGRESS_STORAGE_KEY,
  programSessionKey,
} from '../data/programProgress'
import { getProgram } from '../data/programs'
import {
  SAVED_WORKOUTS_STORAGE_KEY,
  loadSavedWorkouts,
} from '../data/savedWorkouts'
import { en } from '../i18n/en'
import { LocaleProvider } from '../i18n/LocaleProvider'
import { LOCALE_STORAGE_KEY } from '../i18n/types'
import HomePage from './HomePage'

vi.mock('../services/sessionService', () => ({
  loadDashboard: vi.fn(),
}))

const updaterMock = vi.hoisted(() => ({
  state: {
    status: 'idle',
    currentVersion: '0.1.0',
    remoteVersion: null as string | null,
  },
  pending: null as { id: string; version: string } | null,
  apply: vi.fn(
    async (): Promise<'applied' | 'nothing' | 'blocked-session'> => 'applied',
  ),
}))

vi.mock('../services/appUpdater', () => ({
  getSnapshot: () => updaterMock.state,
  subscribe: () => () => {},
  checkForUpdate: vi.fn(async () => updaterMock.state),
  applyPendingUpdate: updaterMock.apply,
  getPendingUpdate: () => updaterMock.pending,
  hasPendingUpdate: () => updaterMock.pending !== null,
}))

function SessionProbe() {
  return <div data-testid="session-probe">SESIÓN</div>
}

const mockStart = vi.fn()

const providerValue = {
  session: null,
  finalizeStatus: 'idle',
  start: mockStart,
  completeSet: vi.fn(),
  skipRest: vi.fn(),
  adjustRest: vi.fn(),
  finalize: vi.fn(),
  discard: vi.fn(),
  reset: vi.fn(),
} as SessionContextValue

function renderHome(overrides: Partial<SessionContextValue> = {}) {
  return render(
    <LocaleProvider>
      <MemoryRouter initialEntries={['/']}>
        <SessionContext.Provider value={{ ...providerValue, ...overrides }}>
          <Routes>
            <Route path="/session" element={<SessionProbe />} />
            <Route path="/" element={<HomePage />} />
          </Routes>
        </SessionContext.Provider>
      </MemoryRouter>
    </LocaleProvider>
  )
}

const progress = {
  phase: getPhase('adaptacion'),
  sessionsInPhase: 0,
  sessionsRequired: 8,
  nextPhase: getPhase('progresion'),
  sessionsToNextPhase: 8,
}

const dashboardData: DashboardData = {
  completedSessions: 0,
  progress,
  completedByPhase: { adaptacion: 0, progresion: 0, intensidad: 0 },
  streak: 0,
  todayPlan: [
    {
      exerciseId: 'calentamiento',
      setNumber: 1,
      setsTotal: 1,
      target: { kind: 'reps', sets: 1, reps: 10 },
      restAfterSeconds: 0,
      isLastOfSession: true,
    },
  ],
  estimateSeconds: 600,
  lastSession: null,
}

const activeSession: ActiveSession = {
  sessionId: 'sess-live',
  phaseId: 'adaptacion',
  plan: dashboardData.todayPlan,
  cursor: 3,
  status: 'active',
  startedAt: Date.now() - 60_000,
  finishedAt: null,
  restEndsAt: null,
  restTotalSeconds: null,
  completed: [],
}

const enrolledProgramId = 'cuerpo-completo-casa'

function seedEnrollment(completedSessionKeys: string[] = []): void {
  localStorage.setItem(
    PROGRAM_PROGRESS_STORAGE_KEY,
    JSON.stringify({ enrolledProgramId, completedSessionKeys }),
  )
}

function allProgramSessionKeys(): string[] {
  const program = getProgram(enrolledProgramId)
  if (!program) throw new Error('Programa de prueba no encontrado')
  return program.weeks.flatMap((week) =>
    week.sessions.map((session) => programSessionKey(program.id, session.id)),
  )
}

beforeEach(() => {
  localStorage.clear()
  mockStart.mockReset()
  mockStart.mockResolvedValue(undefined)
  vi.mocked(loadDashboard).mockClear()
  updaterMock.state = {
    status: 'idle',
    currentVersion: '0.1.0',
    remoteVersion: null,
  }
  updaterMock.pending = null
  updaterMock.apply.mockClear()
})

describe('HomePage', () => {
  test('muestra "Preparando tu rutina" mientras carga el dashboard', async () => {
    let resolveDashboard!: (value: DashboardData) => void
    vi.mocked(loadDashboard).mockReturnValue(
      new Promise((resolve) => {
        resolveDashboard = resolve
      })
    )

    renderHome()

    expect(screen.getByText('Preparando tu rutina')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /rutina matutina rápida \(7 ejercicios\)/i }),
    ).toBeInTheDocument()
    expect(mockStart).not.toHaveBeenCalled()

    resolveDashboard(dashboardData)
    await waitFor(() => {
      expect(screen.getByText('Adaptación')).toBeInTheDocument()
    })
  })

  test('con datos muestra fase, progreso, estimación y botón de empezar', async () => {
    vi.mocked(loadDashboard).mockResolvedValue(dashboardData)
    renderHome()

    await waitFor(() => {
      expect(screen.getByText('Adaptación')).toBeInTheDocument()
    })

    expect(screen.getByText('Sesión 1 de 8')).toBeInTheDocument()
    expect(screen.getByText(/≈ 10 min/)).toBeInTheDocument()
    expect(screen.getByText(/1 series/)).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /rutina matutina rápida \(7 ejercicios\)/i }),
    ).toBeInTheDocument()
  })

  test('un toque en la rutina rápida llama a start() y navega a /session', async () => {
    vi.mocked(loadDashboard).mockResolvedValue(dashboardData)
    renderHome()

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /rutina matutina rápida \(7 ejercicios\)/i }),
      ).toBeInTheDocument()
    })

    fireEvent.click(
      screen.getByRole('button', { name: /rutina matutina rápida \(7 ejercicios\)/i }),
    )

    expect(mockStart).toHaveBeenCalledTimes(1)
    await waitFor(() => {
      expect(screen.getByTestId('session-probe')).toHaveTextContent('SESIÓN')
    })
  })

  test('el constructor inicia el plan elegido como sesión builder en /session', async () => {
    vi.mocked(loadDashboard).mockResolvedValue(dashboardData)
    renderHome()

    await waitFor(() => expect(screen.getByText('Adaptación')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Mancuernas' }))
    fireEvent.click(screen.getByRole('button', { name: 'Peso corporal' }))
    fireEvent.click(screen.getByRole('button', { name: 'Rueda abdominal' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continuar →' }))
    fireEvent.click(screen.getByRole('button', { name: 'Full Body (Cuerpo completo)' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continuar →' }))

    const list = screen.getByRole('list', { name: 'Ejercicios del entrenamiento' })
    expect(list.querySelectorAll('li').length).toBeGreaterThanOrEqual(5)
    expect(list.querySelectorAll('li').length).toBeLessThanOrEqual(7)

    fireEvent.click(screen.getByRole('button', { name: 'Empezar entrenamiento' }))

    await waitFor(() => expect(mockStart).toHaveBeenCalledTimes(1))
    const [options] = mockStart.mock.calls[0]!
    expect(options).toMatchObject({ workoutKind: 'builder' })
    expect(options.exerciseIds).toHaveLength(list.querySelectorAll('li').length)
    await waitFor(() => {
      expect(screen.getByTestId('session-probe')).toHaveTextContent('SESIÓN')
    })
  })

  test('si el constructor no puede iniciar, avisa y no navega', async () => {
    vi.mocked(loadDashboard).mockResolvedValue(dashboardData)
    mockStart.mockRejectedValueOnce(new Error('quota'))
    renderHome()

    await waitFor(() => expect(screen.getByText('Adaptación')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Mancuernas' }))
    fireEvent.click(screen.getByRole('button', { name: 'Peso corporal' }))
    fireEvent.click(screen.getByRole('button', { name: 'Rueda abdominal' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continuar →' }))
    fireEvent.click(screen.getByRole('button', { name: 'Full Body (Cuerpo completo)' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continuar →' }))
    fireEvent.click(screen.getByRole('button', { name: 'Empezar entrenamiento' }))

    await waitFor(() => {
      expect(
        screen.getByText('No pudimos iniciar el entrenamiento. Inténtalo de nuevo.'),
      ).toBeInTheDocument()
    })
    expect(screen.queryByTestId('session-probe')).not.toBeInTheDocument()
  })

  test('error muestra mensaje y el botón reintentar vuelve a cargar', async () => {
    vi.mocked(loadDashboard).mockRejectedValue(new Error('fallo de lectura'))
    renderHome()

    await waitFor(() => {
      expect(screen.getByText('No pudimos leer tus datos guardados')).toBeInTheDocument()
    })
    expect(
      screen.getByRole('button', { name: /rutina matutina rápida \(7 ejercicios\)/i }),
    ).toBeInTheDocument()

    expect(vi.mocked(loadDashboard)).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: /reintentar/i }))

    await waitFor(() => {
      expect(vi.mocked(loadDashboard)).toHaveBeenCalledTimes(2)
    })
  })

  test('con una sesión viva ofrece continuar en lugar de empezar', async () => {
    vi.mocked(loadDashboard).mockResolvedValue(dashboardData)
    renderHome({ session: activeSession })

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /continuar entrenamiento/i })).toBeInTheDocument()
    })
    expect(
      screen.queryByRole('button', { name: /rutina matutina rápida/i }),
    ).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /continuar entrenamiento/i }))

    expect(mockStart).not.toHaveBeenCalled()
    await waitFor(() => {
      expect(screen.getByTestId('session-probe')).toHaveTextContent('SESIÓN')
    })
  })

  test('si start falla muestra un aviso y no navega', async () => {
    vi.mocked(loadDashboard).mockResolvedValue(dashboardData)
    mockStart.mockRejectedValueOnce(new Error('quota'))
    renderHome()

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /rutina matutina rápida \(7 ejercicios\)/i }),
      ).toBeInTheDocument()
    })

    fireEvent.click(
      screen.getByRole('button', { name: /rutina matutina rápida \(7 ejercicios\)/i }),
    )

    await waitFor(() => {
      expect(screen.getByText('No pudimos iniciar la sesión')).toBeInTheDocument()
    })
    expect(screen.queryByTestId('session-probe')).not.toBeInTheDocument()
  })

  test('con una actualización lista muestra el banner arriba y aplica al pulsar', async () => {
    updaterMock.state = {
      status: 'ready',
      currentVersion: '0.1.0',
      remoteVersion: '0.2.0',
    }
    updaterMock.pending = { id: 'bundle-1', version: '0.2.0' }
    vi.mocked(loadDashboard).mockResolvedValue(dashboardData)

    renderHome()

    await waitFor(() => expect(screen.getByText('Adaptación')).toBeInTheDocument())

    const applyButton = screen.getByRole('button', {
      name: 'Nueva versión 0.2.0 lista — Aplicar ahora',
    })
    expect(applyButton).toBeInTheDocument()

    fireEvent.click(applyButton)
    await waitFor(() => expect(updaterMock.apply).toHaveBeenCalledTimes(1))
  })

  test('sin perfil muestra onboarding y "Ahora no" lo oculta durante el montaje', async () => {
    vi.mocked(loadDashboard).mockResolvedValue(dashboardData)
    renderHome()

    await waitFor(() => expect(screen.getByText('Adaptación')).toBeInTheDocument())

    expect(screen.getByRole('heading', { name: 'Personaliza tu rutina' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Guardar perfil' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Ahora no' }))

    expect(screen.queryByRole('heading', { name: 'Personaliza tu rutina' })).not.toBeInTheDocument()
  })

  test('guardar perfil muestra saludo personalizado, badge IMC y enlace editar', async () => {
    vi.mocked(loadDashboard).mockResolvedValue(dashboardData)
    renderHome()

    await waitFor(() => expect(screen.getByText('Adaptación')).toBeInTheDocument())

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Ana' } })
    fireEvent.change(screen.getByLabelText('Apellido'), { target: { value: 'Lopez' } })
    fireEvent.change(screen.getByLabelText('Edad'), { target: { value: '30' } })
    fireEvent.change(screen.getByLabelText('Peso'), { target: { value: '70' } })
    fireEvent.change(screen.getByLabelText('Estatura en centímetros'), { target: { value: '170' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar perfil' }))

    await waitFor(() => expect(screen.getByText(/, Ana$/)).toBeInTheDocument())
    expect(screen.getByText(/IMC 24\.2 · Normal · Intenso recomendado/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Editar perfil' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Personaliza tu rutina' })).not.toBeInTheDocument()
  })

  test('con un programa inscrito y sesión pendiente muestra la tarjeta de continuación', async () => {
    seedEnrollment()
    vi.mocked(loadDashboard).mockResolvedValue(dashboardData)
    renderHome()

    await waitFor(() =>
      expect(
        screen.getByText(
          'Continuar programa: Cuerpo Completo en Casa · Sem. 1 - Full body suave',
        ),
      ).toBeInTheDocument(),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Continuar programa' }))

    expect(mockStart).toHaveBeenCalledTimes(1)
    expect(mockStart).toHaveBeenCalledWith({
      workoutKind: 'program',
      programRef: { programId: enrolledProgramId, sessionId: 'w1-s1' },
    })
    await waitFor(() => {
      expect(screen.getByTestId('session-probe')).toHaveTextContent('SESIÓN')
    })
  })

  test('con una sesión viva la tarjeta de programa ofrece continuar sin iniciar otra', async () => {
    seedEnrollment()
    vi.mocked(loadDashboard).mockResolvedValue(dashboardData)
    renderHome({ session: activeSession })

    const card = await screen.findByRole('region', { name: 'Programa en curso' })
    const continueButton = within(card).getByRole('button', {
      name: /continuar entrenamiento/i,
    })

    fireEvent.click(continueButton)

    expect(mockStart).not.toHaveBeenCalled()
    await waitFor(() => {
      expect(screen.getByTestId('session-probe')).toHaveTextContent('SESIÓN')
    })
  })

  test('con todas las sesiones del programa completadas no muestra la tarjeta', async () => {
    seedEnrollment(allProgramSessionKeys())
    vi.mocked(loadDashboard).mockResolvedValue(dashboardData)
    renderHome()

    await waitFor(() => expect(screen.getByText('Adaptación')).toBeInTheDocument())

    expect(screen.queryByText(/Continuar programa:/)).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /rutina matutina rápida \(7 ejercicios\)/i }),
    ).toBeInTheDocument()
  })

  test('en inglés renderiza Inicio con textos y fase traducidos', async () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'en')
    vi.mocked(loadDashboard).mockResolvedValue(dashboardData)
    renderHome()

    await waitFor(() =>
      expect(screen.getByText('Adaptation')).toBeInTheDocument(),
    )

    expect(screen.getByText('Session 1 of 8')).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: /quick morning routine \(7 exercises\)/i,
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Personalize your routine' }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Dumbbells' }))
    fireEvent.click(screen.getByRole('button', { name: 'Bodyweight' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ab roller' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continue →' }))
    fireEvent.click(screen.getByRole('button', { name: 'Full Body' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continue →' }))

    const list = screen.getByRole('list', { name: 'Workout exercises' })
    const techniqueButton = within(list).getAllByRole('button', {
      name: /^View technique for /,
    })[0]
    expect(techniqueButton).toBeDefined()

    const label = techniqueButton!.getAttribute('aria-label') ?? ''
    const exerciseName = label.replace('View technique for ', '')
    expect(
      Object.values(en.exercises).some((text) => text.name === exerciseName),
    ).toBe(true)

    fireEvent.click(techniqueButton!)

    expect(
      screen.getByRole('dialog', { name: `Technique: ${exerciseName}` }),
    ).toBeInTheDocument()
  })

  test('el selector compacto del encabezado cambia a inglés sin perder la pantalla', async () => {
    vi.mocked(loadDashboard).mockResolvedValue(dashboardData)
    renderHome()

    await waitFor(() => expect(screen.getByText('Adaptación')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Cambiar idioma' }))

    expect(screen.getByText('Adaptation')).toBeInTheDocument()
    expect(screen.getByText('Session 1 of 8')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Change language' }),
    ).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('en')
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en')
  })

  test('si el programa no puede iniciar, avisa y no navega', async () => {
    seedEnrollment()
    vi.mocked(loadDashboard).mockResolvedValue(dashboardData)
    mockStart.mockRejectedValueOnce(new Error('quota'))
    renderHome()

    await waitFor(() =>
      expect(screen.getByText(/Continuar programa:/)).toBeInTheDocument(),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Continuar programa' }))

    await waitFor(() => {
      expect(
        screen.getByText('No pudimos iniciar la sesión del programa'),
      ).toBeInTheDocument()
    })
    expect(screen.queryByTestId('session-probe')).not.toBeInTheDocument()
  })

  test('muestra las rutinas guardadas y las inicia con un toque', async () => {
    localStorage.setItem(
      SAVED_WORKOUTS_STORAGE_KEY,
      JSON.stringify([
        {
          id: 'w1',
          name: 'Mi rutina',
          exerciseIds: ['plancha-core'],
          createdAt: new Date().toISOString(),
        },
      ]),
    )
    vi.mocked(loadDashboard).mockResolvedValue(dashboardData)
    renderHome()

    await waitFor(() => expect(screen.getByText('Mi rutina')).toBeInTheDocument())
    expect(
      screen.getByRole('region', { name: 'Mis rutinas guardadas' }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Empezar rutina' }))

    await waitFor(() =>
      expect(mockStart).toHaveBeenCalledWith({
        exerciseIds: ['plancha-core'],
        workoutKind: 'builder',
      }),
    )
    expect(screen.getByTestId('session-probe')).toBeInTheDocument()
  })

  test('elimina una rutina guardada tras confirmar', async () => {
    localStorage.setItem(
      SAVED_WORKOUTS_STORAGE_KEY,
      JSON.stringify([
        {
          id: 'w1',
          name: 'Mi rutina',
          exerciseIds: ['plancha-core'],
          createdAt: new Date().toISOString(),
        },
      ]),
    )
    vi.mocked(loadDashboard).mockResolvedValue(dashboardData)
    renderHome()

    await waitFor(() => expect(screen.getByText('Mi rutina')).toBeInTheDocument())
    fireEvent.click(
      screen.getByRole('button', { name: 'Eliminar Mi rutina' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }))

    await waitFor(() =>
      expect(screen.queryByText('Mi rutina')).not.toBeInTheDocument(),
    )
    expect(loadSavedWorkouts()).toHaveLength(0)
  })
})
