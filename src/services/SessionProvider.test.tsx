import { describe, it, expect, beforeEach, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { SessionProvider, useSession } from './SessionProvider'
import { startSession, recordSet, finalizeSession, abandonSession } from './sessionService'
import { hapticRestEnd } from './deviceFeedback'
import { PHASES } from '../data/routine'
import { buildSessionPlan } from '../engine/session'
import type { PlanEntry } from '../engine/session'
import type { SessionRecord, WorkoutKind } from '../db/types'
import { abandonOpenSessions } from '../db/sessions.repo'

vi.mock('./sessionService', () => ({
  startSession: vi.fn(),
  recordSet: vi.fn(),
  finalizeSession: vi.fn(),
  abandonSession: vi.fn(),
}))

vi.mock('../db/sessions.repo', () => ({
  abandonOpenSessions: vi.fn().mockResolvedValue(0),
}))

vi.mock('./deviceFeedback', () => ({
  hapticTap: vi.fn(),
  hapticRestEnd: vi.fn(),
  requestWakeLock: vi.fn().mockResolvedValue(null),
  releaseWakeLock: vi.fn().mockResolvedValue(undefined),
}))

const mockedStart = vi.mocked(startSession)
const mockedRecordSet = vi.mocked(recordSet)
const mockedFinalize = vi.mocked(finalizeSession)
const mockedAbandon = vi.mocked(abandonSession)
const mockedHapticRestEnd = vi.mocked(hapticRestEnd)

const fullPlan = buildSessionPlan(PHASES[0]!)

function record(plan: PlanEntry[], workoutKind?: WorkoutKind): SessionRecord {
  const base: SessionRecord = {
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
  return workoutKind === undefined ? base : { ...base, workoutKind }
}

function Probe() {
  const { session, finalizeStatus, start, completeSet, skipRest, adjustRest, finalize, discard } = useSession()
  return (
    <div>
      <span data-testid="status">{session?.status ?? 'none'}</span>
      <span data-testid="cursor">{session?.cursor ?? -1}</span>
      <span data-testid="sets">{session?.completed.length ?? 0}</span>
      <span data-testid="rest-total">{session?.restTotalSeconds ?? 'none'}</span>
      <span data-testid="kind">{session?.workoutKind ?? 'none'}</span>
      <span data-testid="program">
        {session?.programRef
          ? `${session.programRef.programId}:${session.programRef.sessionId}`
          : 'none'}
      </span>
      <span data-testid="finalize-status">{finalizeStatus}</span>
      <button onClick={() => void start()}>start</button>
      <button
        onClick={() =>
          void start({ exerciseIds: ['plancha-core'], workoutKind: 'builder' })
        }
      >
        start-builder
      </button>
      <button
        onClick={() =>
          void start({
            programRef: { programId: 'cuerpo-completo-casa', sessionId: 'w1-s1' },
          })
        }
      >
        start-program
      </button>
      <button onClick={() => void completeSet()}>complete</button>
      <button onClick={() => skipRest()}>skip</button>
      <button onClick={() => adjustRest(15)}>adjust-up</button>
      <button onClick={() => adjustRest(-100)}>adjust-down</button>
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

  it('al montar abandona las sesiones que quedaron activas de una ejecución anterior', () => {
    render(<Probe />, { wrapper })

    expect(abandonOpenSessions).toHaveBeenCalledTimes(1)
    expect(abandonOpenSessions).toHaveBeenCalledWith(expect.any(Number))
  })

  it('start pasa las opciones del constructor y expone workoutKind en la sesión', async () => {
    const builderPlan = buildSessionPlan(PHASES[0]!, ['plancha-core'])
    mockedStart.mockResolvedValueOnce({ record: record(builderPlan, 'builder'), plan: builderPlan })

    render(<Probe />, { wrapper })
    fireEvent.click(screen.getByText('start-builder'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('active'))

    expect(mockedStart).toHaveBeenCalledWith(expect.any(Number), {
      exerciseIds: ['plancha-core'],
      workoutKind: 'builder',
    })
    expect(screen.getByTestId('kind').textContent).toBe('builder')
    expect(screen.getByTestId('cursor').textContent).toBe('0')
  })

  it('start expone programRef y workoutKind program en la sesión', async () => {
    mockedStart.mockResolvedValueOnce({
      record: record(fullPlan, 'program'),
      plan: fullPlan,
    })

    render(<Probe />, { wrapper })
    fireEvent.click(screen.getByText('start-program'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('active'))

    expect(mockedStart).toHaveBeenCalledWith(expect.any(Number), {
      programRef: { programId: 'cuerpo-completo-casa', sessionId: 'w1-s1' },
    })
    expect(screen.getByTestId('program').textContent).toBe('cuerpo-completo-casa:w1-s1')
    expect(screen.getByTestId('kind').textContent).toBe('program')
  })

  it('adjustRest ajusta el descanso en curso y respeta el mínimo', async () => {
    render(<Probe />, { wrapper })
    fireEvent.click(screen.getByText('start'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('active'))

    fireEvent.click(screen.getByText('complete'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('resting'))
    expect(screen.getByTestId('rest-total').textContent).toBe('90')

    fireEvent.click(screen.getByText('adjust-up'))
    expect(screen.getByTestId('rest-total').textContent).toBe('105')

    fireEvent.click(screen.getByText('adjust-down'))
    expect(screen.getByTestId('rest-total').textContent).toBe('15')
  })

  it('finalize pasa programRef a finalizeSession', async () => {
    const lastOnly: PlanEntry[] = [
      { ...fullPlan[0]!, isLastOfSession: true, restAfterSeconds: 0 },
    ]
    mockedStart.mockResolvedValueOnce({ record: record(lastOnly, 'program'), plan: lastOnly })

    render(<Probe />, { wrapper })
    fireEvent.click(screen.getByText('start-program'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('active'))
    fireEvent.click(screen.getByText('complete'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('finished'))

    fireEvent.click(screen.getByText('finalize'))
    await waitFor(() => expect(mockedFinalize).toHaveBeenCalledTimes(1))
    expect(mockedFinalize).toHaveBeenCalledWith(
      expect.objectContaining({
        programRef: { programId: 'cuerpo-completo-casa', sessionId: 'w1-s1' },
      }),
    )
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

  it('completeSet ignora un doble tap mientras la serie se está guardando', async () => {
    let release!: () => void
    mockedRecordSet.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          release = resolve
        })
    )

    render(<Probe />, { wrapper })
    fireEvent.click(screen.getByText('start'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('active'))

    fireEvent.click(screen.getByText('complete'))
    fireEvent.click(screen.getByText('complete'))

    expect(mockedRecordSet).toHaveBeenCalledTimes(1)

    await act(async () => {
      release()
    })
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('resting'))
    expect(mockedRecordSet).toHaveBeenCalledTimes(1)
  })

  it('start ignora un doble tap mientras se crea la sesión', async () => {
    let release!: () => void
    mockedStart.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = () => resolve({ record: record(fullPlan), plan: fullPlan })
        })
    )

    render(<Probe />, { wrapper })
    fireEvent.click(screen.getByText('start'))
    fireEvent.click(screen.getByText('start'))

    expect(mockedStart).toHaveBeenCalledTimes(1)

    await act(async () => {
      release()
    })
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('active'))
    expect(mockedStart).toHaveBeenCalledTimes(1)
  })

  it('el descanso que termina solo dispara hapticRestEnd una vez', async () => {
    vi.useFakeTimers()
    try {
      render(<Probe />, { wrapper })
      fireEvent.click(screen.getByText('start'))
      await act(async () => {})
      fireEvent.click(screen.getByText('complete'))
      await act(async () => {})
      expect(screen.getByTestId('status').textContent).toBe('resting')

      await act(async () => {
        vi.advanceTimersByTime(fullPlan[0]!.restAfterSeconds * 1000 + 1000)
      })

      expect(screen.getByTestId('status').textContent).toBe('active')
      expect(mockedHapticRestEnd).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('saltar el descanso a mano no dispara hapticRestEnd', async () => {
    render(<Probe />, { wrapper })
    fireEvent.click(screen.getByText('start'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('active'))
    fireEvent.click(screen.getByText('complete'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('resting'))

    fireEvent.click(screen.getByText('skip'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('active'))
    expect(mockedHapticRestEnd).not.toHaveBeenCalled()
  })

  it('un finalize fallido reporta error y permite reintentar', async () => {
    const lastOnly: PlanEntry[] = [
      { ...fullPlan[0]!, isLastOfSession: true, restAfterSeconds: 0 },
    ]
    mockedStart.mockResolvedValue({ record: record(lastOnly), plan: lastOnly })
    mockedFinalize.mockRejectedValueOnce(new Error('quota'))

    render(<Probe />, { wrapper })
    fireEvent.click(screen.getByText('start'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('active'))
    fireEvent.click(screen.getByText('complete'))
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('finished'))

    fireEvent.click(screen.getByText('finalize'))
    await waitFor(() => expect(screen.getByTestId('finalize-status').textContent).toBe('error'))

    fireEvent.click(screen.getByText('finalize'))
    await waitFor(() => expect(screen.getByTestId('finalize-status').textContent).toBe('saved'))
    expect(mockedFinalize).toHaveBeenCalledTimes(2)
  })
})
