import { describe, expect, test, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { ProgressPage } from './ProgressPage'
import { loadDashboard } from '../services/sessionService'
import type { DashboardData } from '../services/sessionService'
import { PHASES } from '../data/routine'

vi.mock('../services/sessionService')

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
})
