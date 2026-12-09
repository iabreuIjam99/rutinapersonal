import { describe, expect, test, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { HistoryPage } from './HistoryPage'
import { loadHistory } from '../services/sessionService'
import type { SessionRecord } from '../db/types'

vi.mock('../services/sessionService')

const mockedLoadHistory = vi.mocked(loadHistory)

const sessionA: SessionRecord = {
  id: 's1',
  date: '2026-12-07',
  startedAt: 1,
  finishedAt: 2,
  phaseId: 'adaptacion',
  status: 'completed',
  totalSets: 13,
  completedSets: 13,
  durationSeconds: 300,
}

const sessionB: SessionRecord = {
  id: 's2',
  date: '2026-12-06',
  startedAt: 3,
  finishedAt: 4,
  phaseId: 'progresion',
  status: 'completed',
  totalSets: 19,
  completedSets: 10,
  durationSeconds: 605,
  workoutKind: 'builder',
}

const programSession: SessionRecord = {
  id: 's3',
  date: '2026-12-05',
  startedAt: 5,
  finishedAt: 6,
  phaseId: 'adaptacion',
  status: 'completed',
  totalSets: 13,
  completedSets: 13,
  durationSeconds: 480,
  workoutKind: 'program',
}

function renderPage(initialEntries: string[] = ['/history']) {
  function HomeProbe() {
    return <div data-testid="home-probe">Inicio</div>
  }
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route path="/" element={<HomeProbe />} />
        <Route path="/history" element={<HistoryPage />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('HistoryPage', () => {
  test('estado vacío: mensaje y botón que navega a "/"', async () => {
    mockedLoadHistory.mockResolvedValue([])
    renderPage()

    await waitFor(() => screen.getByText('Aún no hay sesiones completadas'))
    const startButton = screen.getByRole('button', { name: 'Empezar ahora' })
    expect(startButton).toBeInTheDocument()

    fireEvent.click(startButton)
    await waitFor(() => screen.getByTestId('home-probe'))
    expect(screen.queryByText('Aún no hay sesiones completadas')).not.toBeInTheDocument()
  })

  test('renderiza dos filas con fecha corta, fase, series y duración', async () => {
    mockedLoadHistory.mockResolvedValue([sessionA, sessionB])
    renderPage()

    await waitFor(() => screen.getByText('7 dic'))
    expect(screen.getByText('6 dic')).toBeInTheDocument()
    expect(screen.getByText('Adaptación')).toBeInTheDocument()
    expect(screen.getByText('Progresión')).toBeInTheDocument()
    expect(screen.getByText('Rutina base')).toBeInTheDocument()
    expect(screen.getByText('Entrenamiento personalizado')).toBeInTheDocument()
    expect(screen.getByText('13 series · 5 min')).toBeInTheDocument()
    expect(screen.getByText('10 series · 10 min')).toBeInTheDocument()
    expect(screen.getAllByText(/series ·/).length).toBe(2)
  })

  test('una sesión de programa se etiqueta como "Programa de entrenamiento"', async () => {
    mockedLoadHistory.mockResolvedValue([programSession])
    renderPage()

    await waitFor(() => screen.getByText('5 dic'))
    expect(screen.getByText('Programa de entrenamiento')).toBeInTheDocument()
    expect(screen.queryByText('Rutina base')).not.toBeInTheDocument()
  })

  test('error de carga muestra mensaje y reintenta al hacer clic', async () => {
    mockedLoadHistory.mockRejectedValueOnce(new Error('boom')).mockResolvedValue([])
    renderPage()

    await waitFor(() => screen.getByText('No pudimos leer el historial'))
    const retryButton = screen.getByRole('button', { name: 'Reintentar' })
    expect(retryButton).toBeInTheDocument()
    expect(mockedLoadHistory).toHaveBeenCalledTimes(1)

    fireEvent.click(retryButton)
    await waitFor(() => expect(mockedLoadHistory).toHaveBeenCalledTimes(2))
    await waitFor(() => screen.getByText('Aún no hay sesiones completadas'))
    expect(screen.queryByText('No pudimos leer el historial')).not.toBeInTheDocument()
  })
})
