import { describe, it, expect, beforeEach, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { SessionProvider, useSession } from './SessionProvider'
import { startSession, recordSet, finalizeSession, abandonSession } from './sessionService'
import { PHASES } from '../data/routine'
import { buildSessionPlan } from '../engine/session'
import type { PlanEntry } from '../engine/session'
import type { SessionRecord } from '../db/types'

vi.mock('./sessionService', () => ({
  startSession: vi.fn(),
  recordSet: vi.fn(),
  finalizeSession: vi.fn(),
  abandonSession: vi.fn(),
}))

vi.mock('../db/sessions.repo', () => ({
  abandonOpenSessions: vi.fn().mockResolvedValue(0),
}))

const mockedStart = vi.mocked(startSession)
const mockedRecordSet = vi.mocked(recordSet)
const mockedFinalize = vi.mocked(finalizeSession)
const mockedAbandon = vi.mocked(abandonSession)

const fullPlan = buildSessionPlan(PHASES[0]!)

function record(plan: PlanEntry[]): SessionRecord {
  return {
    id: 'sess-1',
    date: '2026-12-07',
    startedAt: 1000,
    finishedAt: null,
    phaseId: 'adaptacion',
    status: 'active',
    totalSets: plan.length,
    completedSets: 0,
    durationSeconds: 0,
  }
}

function Probe() {
  const { session, start, completeSet, skipRest, finalize, discard } = useSession()
  return (
    <div>
      <span data-testid="status">{session?.status ?? 'none'}</span>
      <span data-testid="cursor">{session?.cursor ?? -1}</span>
      <span data-testid="sets">{session?.completed.length ?? 0}</span>
      <button onClick={() => void start()}>start</button>
      <button onClick={() => void completeSet()}>complete</button>
      <button onClick={() => skipRest()}>skip</button>
      <button onClick={() => void finalize()}>finalize</button>
      <button onClick={() => void discard()}>discard</button>
    </div>
  )
}

function wrapper({ children }: { children: ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>
}

describe('SessionProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedStart.mockResolvedValue({ record: record(fullPlan), plan: fullPlan })
    mockedRecordSet.mockResolvedValue(undefined)
    mockedFinalize.mockResolvedValue(undefined)
    mockedAbandon.mockResolvedValue(undefined)
  })

  it('useSession lanza fuera del provider', () => {
    function Bad() {
      useSession()
      return null
    }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Bad />)).toThrow('useSession must be used within a SessionProvider')
    spy.mockRestore()
  })

  it('start crea una sesión activa con el plan', async () => {
    render(<Probe />, { wrapper })
    fireEvent.click(screen.getByText('start'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('active'))
    expect(screen.getByTestId('cursor').textContent).toBe('0')
    expect(mockedStart).toHaveBeenCalledTimes(1)
  })

  it('completeSet persiste la serie y pasa a resting', async () => {
    render(<Probe />, { wrapper })
    fireEvent.click(screen.getByText('start'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('active'))

    fireEvent.click(screen.getByText('complete'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('resting'))
    expect(mockedRecordSet).toHaveBeenCalledWith('sess-1', fullPlan[0], expect.any(Number))
    expect(screen.getByTestId('sets').textContent).toBe('1')
  })

  it('skipRest avanza el cursor y vuelve a active', async () => {
    render(<Probe />, { wrapper })
    fireEvent.click(screen.getByText('start'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('active'))
    fireEvent.click(screen.getByText('complete'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('resting'))

    fireEvent.click(screen.getByText('skip'))
    await waitFor(() => expect(screen.getByTestId('cursor').textContent).toBe('1'))
    expect(screen.getByTestId('status').textContent).toBe('active')
  })

  it('TICK con reloj falso termina el descanso', async () => {
    vi.useFakeTimers()
    try {
      render(<Probe />, { wrapper })
      fireEvent.click(screen.getByText('start'))
      await act(async () => {})
      fireEvent.click(screen.getByText('complete'))
      await act(async () => {})
      expect(screen.getByTestId('status').textContent).toBe('resting')

      await act(async () => {
        vi.advanceTimersByTime(fullPlan[0]!.restAfterSeconds * 1000)
      })
      expect(screen.getByTestId('status').textContent).toBe('active')
      expect(screen.getByTestId('cursor').textContent).toBe('1')
    } finally {
      vi.useRealTimers()
    }
  })

  it('finalize es idempotente', async () => {
    const lastOnly: PlanEntry[] = [
      { ...fullPlan[0]!, isLastOfSession: true, restAfterSeconds: 0 },
    ]
    mockedStart.mockResolvedValue({ record: record(lastOnly), plan: lastOnly })

    render(<Probe />, { wrapper })
    fireEvent.click(screen.getByText('start'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('active'))
    fireEvent.click(screen.getByText('complete'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('finished'))

    fireEvent.click(screen.getByText('finalize'))
    fireEvent.click(screen.getByText('finalize'))
    await waitFor(() => expect(mockedFinalize).toHaveBeenCalledTimes(1))
  })

  it('discard abandona la sesión y la limpia', async () => {
    render(<Probe />, { wrapper })
    fireEvent.click(screen.getByText('start'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('active'))

    fireEvent.click(screen.getByText('discard'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('none'))
    expect(mockedAbandon).toHaveBeenCalledTimes(1)
  })
})
