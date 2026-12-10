import { beforeEach, describe, expect, test, vi } from 'vitest'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { ProgressPage } from './ProgressPage'
import { loadDashboard } from '../services/sessionService'
import type { DashboardData } from '../services/sessionService'
import { PHASES } from '../data/routine'
import { USER_PROFILE_STORAGE_KEY, loadUserProfile } from '../data/userProfile'
import { loadWeightHistory } from '../data/weightHistory'
import { localDateKey } from '../engine/format'

const updaterMock = vi.hoisted(() => ({
  state: {
    status: 'idle',
    currentVersion: '0.1.0',
    remoteVersion: null as string | null,
    code: null as number | null,
  },
  pending: null as { id: string; version: string } | null,
  apply: vi.fn(
    async (): Promise<'applied' | 'nothing' | 'blocked-session'> => 'applied',
  ),
}))

vi.mock('../services/sessionService')

vi.mock('../services/appUpdater', () => ({
  getSnapshot: () => updaterMock.state,
  subscribe: () => () => {},
  checkForUpdate: vi.fn(async () => updaterMock.state),
  applyPendingUpdate: updaterMock.apply,
  getPendingUpdate: () => updaterMock.pending,
  hasPendingUpdate: () => updaterMock.pending !== null,
}))

const mockedLoadDashboard = vi.mocked(loadDashboard)

const dashboard: DashboardData = {
  completedSessions: 8,
  progress: {
    phase: PHASES[1]!,
    sessionsInPhase: 0,
    sessionsRequired: 8,
    nextPhase: PHASES[2]!,
    sessionsToNextPhase: 8,
  },
  completedByPhase: { adaptacion: 8, progresion: 0, intensidad: 0 },
  streak: 8,
  todayPlan: [],
  estimateSeconds: 0,
  lastSession: null,
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/progress']}>
      <Routes>
        <Route path="/progress" element={<ProgressPage />} />
      </Routes>
    </MemoryRouter>
  )
}

beforeEach(() => {
  localStorage.clear()
  updaterMock.state = {
    status: 'idle',
    currentVersion: '0.1.0',
    remoteVersion: null,
    code: null,
  }
  updaterMock.pending = null
  updaterMock.apply.mockClear()
})

describe('ProgressPage', () => {
  test('8 sesiones: adaptacion completada, progresión en curso, intensidad bloqueada', async () => {
    mockedLoadDashboard.mockResolvedValue(dashboard)
    renderPage()

    await waitFor(() => screen.getByText('Sesiones totales: 8'))
    expect(screen.getByText('Racha: 8 días')).toBeInTheDocument()

    const adaptacionState = screen.getByTestId('phase-state-adaptacion')
    expect(adaptacionState.querySelector('svg')).toHaveClass('text-mint-500')
    expect(screen.getByText('Completada')).toHaveClass('text-mint-500')

    const progresionBar = screen.getByRole('progressbar', { name: 'Progresión' })
    expect(progresionBar).toHaveAttribute('aria-valuenow', '0')
    expect(progresionBar).toHaveAttribute('aria-valuemax', '8')
    expect(screen.getByText('En curso')).toHaveClass('text-ember-500')
    expect(screen.getByText('Progresión').closest('div.border-ember-500')).toBeInTheDocument()

    const intensidadState = screen.getByTestId('phase-state-intensidad')
    expect(intensidadState.querySelector('svg')).toHaveClass('text-ink-400')
    expect(screen.getByText('Bloqueada')).toHaveClass('text-ink-400')
  })

  test('muestra carga y luego los datos', async () => {
    mockedLoadDashboard.mockResolvedValue(dashboard)
    renderPage()

    expect(screen.getByText('Cargando progreso')).toBeInTheDocument()
    await waitFor(() => screen.getByText('Sesiones totales: 8'))
    expect(screen.queryByText('Cargando progreso')).not.toBeInTheDocument()
  })

  test('error de carga muestra mensaje y reintenta al hacer clic', async () => {
    mockedLoadDashboard.mockRejectedValueOnce(new Error('boom')).mockResolvedValue(dashboard)
    renderPage()

    await waitFor(() => screen.getByText('No pudimos leer el progreso'))
    const retryButton = screen.getByRole('button', { name: 'Reintentar' })
    expect(retryButton).toBeInTheDocument()
    expect(mockedLoadDashboard).toHaveBeenCalledTimes(1)

    fireEvent.click(retryButton)
    await waitFor(() => expect(mockedLoadDashboard).toHaveBeenCalledTimes(2))
    await waitFor(() => screen.getByText('Sesiones totales: 8'))
    expect(screen.queryByText('No pudimos leer el progreso')).not.toBeInTheDocument()
  })

  test('muestra la versión actual en la sección de actualizaciones', async () => {
    mockedLoadDashboard.mockResolvedValue(dashboard)
    renderPage()

    await waitFor(() => screen.getByText('Sesiones totales: 8'))

    expect(screen.getByRole('region', { name: 'Actualizaciones' })).toBeInTheDocument()
    expect(screen.getByText('Versión 0.1.0')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Buscar actualización' }),
    ).toBeInTheDocument()
  })

  test('con estado ready muestra el banner para aplicar la nueva versión', async () => {
    updaterMock.state = {
      status: 'ready',
      currentVersion: '0.1.0',
      remoteVersion: '0.2.0',
      code: null,
    }
    updaterMock.pending = { id: 'bundle-1', version: '0.2.0' }
    mockedLoadDashboard.mockResolvedValue(dashboard)
    renderPage()

    await waitFor(() => screen.getByText('Sesiones totales: 8'))

    expect(
      screen.getByRole('button', {
        name: 'Nueva versión 0.2.0 lista — Aplicar ahora',
      }),
    ).toBeInTheDocument()
  })

  test('al pulsar aplicar llama a applyPendingUpdate', async () => {
    updaterMock.state = {
      status: 'ready',
      currentVersion: '0.1.0',
      remoteVersion: '0.2.0',
      code: null,
    }
    updaterMock.pending = { id: 'bundle-1', version: '0.2.0' }
    mockedLoadDashboard.mockResolvedValue(dashboard)
    renderPage()

    await waitFor(() => screen.getByText('Sesiones totales: 8'))

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Nueva versión 0.2.0 lista — Aplicar ahora',
      }),
    )

    await waitFor(() => expect(updaterMock.apply).toHaveBeenCalledTimes(1))
  })

  test('si aplicar está bloqueado por una sesión activa muestra el aviso', async () => {
    updaterMock.state = {
      status: 'ready',
      currentVersion: '0.1.0',
      remoteVersion: '0.2.0',
      code: null,
    }
    updaterMock.pending = { id: 'bundle-1', version: '0.2.0' }
    updaterMock.apply.mockResolvedValueOnce('blocked-session')
    mockedLoadDashboard.mockResolvedValue(dashboard)
    renderPage()

    await waitFor(() => screen.getByText('Sesiones totales: 8'))

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Nueva versión 0.2.0 lista — Aplicar ahora',
      }),
    )

    await waitFor(() =>
      expect(
        screen.getByText('Termina o descarta la sesión para actualizar'),
      ).toBeInTheDocument(),
    )
  })

  test('404 muestra "Actualización no encontrada (404)"', async () => {
    updaterMock.state = {
      status: 'not-found',
      currentVersion: '0.1.0',
      remoteVersion: null,
      code: null,
    }
    mockedLoadDashboard.mockResolvedValue(dashboard)
    renderPage()

    await waitFor(() => screen.getByText('Sesiones totales: 8'))

    expect(
      screen.getByRole('button', { name: 'Actualización no encontrada (404)' }),
    ).toBeInTheDocument()
    expect(
      screen.getAllByText('Actualización no encontrada (404)').length,
    ).toBeGreaterThanOrEqual(1)
  })

  test('error HTTP muestra el código del servidor', async () => {
    updaterMock.state = {
      status: 'http-error',
      currentVersion: '0.1.0',
      remoteVersion: null,
      code: 503,
    }
    mockedLoadDashboard.mockResolvedValue(dashboard)
    renderPage()

    await waitFor(() => screen.getByText('Sesiones totales: 8'))

    expect(
      screen.getByRole('button', { name: 'Error del servidor (HTTP 503)' }),
    ).toBeInTheDocument()
    expect(
      screen.getAllByText('Error del servidor (HTTP 503)').length,
    ).toBeGreaterThanOrEqual(1)
  })

  test('manifiesto inválido muestra "Manifiesto inválido"', async () => {
    updaterMock.state = {
      status: 'invalid-payload',
      currentVersion: '0.1.0',
      remoteVersion: null,
      code: null,
    }
    mockedLoadDashboard.mockResolvedValue(dashboard)
    renderPage()

    await waitFor(() => screen.getByText('Sesiones totales: 8'))

    expect(
      screen.getByRole('button', { name: 'Manifiesto inválido' }),
    ).toBeInTheDocument()
    expect(
      screen.getAllByText('Manifiesto inválido').length,
    ).toBeGreaterThanOrEqual(1)
  })

  test('offline solo muestra el aviso de conexión', async () => {
    updaterMock.state = {
      status: 'offline',
      currentVersion: '0.1.0',
      remoteVersion: null,
      code: null,
    }
    mockedLoadDashboard.mockResolvedValue(dashboard)
    renderPage()

    await waitFor(() => screen.getByText('Sesiones totales: 8'))

    expect(screen.getByRole('button', { name: 'Sin conexión' })).toBeInTheDocument()
    expect(screen.getByText('Sin conexión. Inténtalo de nuevo.')).toBeInTheDocument()
  })

  test('muestra el selector de idioma junto a la versión', async () => {
    mockedLoadDashboard.mockResolvedValue(dashboard)
    renderPage()

    await waitFor(() => screen.getByText('Sesiones totales: 8'))

    const updates = screen.getByRole('region', { name: 'Actualizaciones' })
    expect(within(updates).getByRole('group', { name: 'Idioma' })).toBeInTheDocument()
    expect(
      within(updates).getByRole('button', { name: 'Español' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  test('con perfil guardado muestra resumen y enlace de edición', async () => {
    localStorage.setItem('morningforge.v2.profile', JSON.stringify({
      firstName: 'Ana',
      lastName: 'Lopez',
      age: 30,
      weight: { value: 70, unit: 'kg' },
      height: { unit: 'cm', cm: 170 },
    }))
    mockedLoadDashboard.mockResolvedValue(dashboard)
    renderPage()

    await waitFor(() => screen.getByText('Sesiones totales: 8'))
    expect(screen.getByRole('region', { name: 'Mi perfil' })).toBeInTheDocument()
    expect(screen.getByText('Ana Lopez')).toBeInTheDocument()
    expect(screen.getByText(/IMC 24\.2 · Normal · Intenso recomendado/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Editar perfil' })).toHaveAttribute('href', '/profile')
  })

  test('registra el peso del día y actualiza el perfil', async () => {
    localStorage.setItem(USER_PROFILE_STORAGE_KEY, JSON.stringify({
      firstName: 'Ana',
      lastName: 'Lopez',
      age: 30,
      weight: { value: 70, unit: 'kg' },
      height: { unit: 'cm', cm: 170 },
    }))
    mockedLoadDashboard.mockResolvedValue(dashboard)
    renderPage()

    await waitFor(() => screen.getByText('Sesiones totales: 8'))

    expect(
      screen.getByRole('heading', { name: 'Evolución de peso e IMC' }),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Registrar peso de hoy' }))
    fireEvent.change(screen.getByLabelText('Peso de hoy (kg)'), {
      target: { value: '80' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar peso' }))

    expect(screen.getByText('Peso registrado.')).toBeInTheDocument()
    expect(loadUserProfile()?.weight).toEqual({ value: 80, unit: 'kg' })

    expect(localStorage.getItem('morningforge.v2.weightHistory')).not.toBeNull()
    const today = loadWeightHistory().find(
      (entry) => entry.date === localDateKey(Date.now()),
    )
    expect(today?.weightKg).toBe(80)
    expect(today?.bmi).toBeCloseTo(27.7, 1)
  })
})
