import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { ActiveSession, SessionAction } from '../engine/sessionReducer'

import { startSession, recordSet, finalizeSession, abandonSession } from './sessionService'
import type { SessionStartOptions } from './sessionService'
import { abandonOpenSessions } from '../db/sessions.repo'
import { hapticRestEnd } from './deviceFeedback'

import { sessionReducer } from '../engine/sessionReducer'

export type FinalizeStatus = 'idle' | 'saving' | 'saved' | 'error'

export const SessionContext = createContext<SessionContextValue | null>(null)

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext)
  if (!ctx) {
    throw new Error('useSession must be used within a SessionProvider')
  }
  return ctx
}

export interface SessionContextValue {
  session: ActiveSession | null
  finalizeStatus: FinalizeStatus
  start(options?: Partial<SessionStartOptions>): Promise<void>
  completeSet(): Promise<void>
  skipRest(): void
  adjustRest(deltaSeconds: number): void
  finalize(): Promise<void>
  discard(): Promise<void>
  reset(): void
}

function apply(state: ActiveSession | null, action: SessionAction): ActiveSession | null {
  return sessionReducer(state, action)
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<ActiveSession | null>(null)
  const [finalizeStatus, setFinalizeStatus] = useState<FinalizeStatus>('idle')
  // The ref mirrors the state so the interval and the async actions never read
  // a stale closure. Every write goes through commit().
  const sessionRef = useRef<ActiveSession | null>(null)
  const finalizedRef = useRef(false)
  const startingRef = useRef(false)
  const completingRef = useRef(false)

  const commit = useCallback((next: ActiveSession | null): void => {
    sessionRef.current = next
    setSession(next)
  }, [])

  // On mount: abandon any session left open by a previous app run
  useEffect(() => {
    abandonOpenSessions(Date.now()).catch(() => {})
  }, [])

  // TICK only advances a resting session. A natural rest end is the only place
  // that fires the "rest finished" haptic (a manual skip is self-evident).
  useEffect(() => {
    const id = setInterval(() => {
      const current = sessionRef.current
      if (current == null || current.status !== 'resting') {
        return
      }
      const next = apply(current, { type: 'TICK', now: Date.now() })
      if (next == null || next === current) {
        return
      }
      commit(next)
      if (next.status !== 'resting') {
        hapticRestEnd()
      }
    }, 250)

    return () => clearInterval(id)
  }, [commit])

  const start = useCallback(async (options?: Partial<SessionStartOptions>): Promise<void> => {
    if (startingRef.current) {
      return
    }
    startingRef.current = true
    try {
      finalizedRef.current = false
      setFinalizeStatus('idle')

      const { record, plan } = await startSession(Date.now(), options)
      const programRef = options?.programRef

      commit({
        sessionId: record.id,
        phaseId: record.phaseId,
        plan,
        cursor: 0,
        status: 'active',
        startedAt: record.startedAt,
        finishedAt: null,
        restEndsAt: null,
        restTotalSeconds: null,
        completed: [],
        workoutKind: record.workoutKind,
        ...(programRef !== undefined ? { programRef } : {}),
      })
    } finally {
      startingRef.current = false
    }
  }, [commit])

  const completeSet = useCallback(async (): Promise<void> => {
    // Ignore taps while the previous set is still being written
    if (completingRef.current) {
      return
    }

    const current = sessionRef.current
    if (current == null || current.status !== 'active') {
      return
    }

    const entry = current.plan[current.cursor]
    if (!entry) {
      return
    }

    completingRef.current = true
    try {
      const now = Date.now()
      const next = apply(current, { type: 'COMPLETE_SET', now })
      if (next === current) {
        return
      }
      // Persist first: if the write fails, the cursor stays put and the user can retry
      await recordSet(current.sessionId, entry, now)
      commit(next)
    } finally {
      completingRef.current = false
    }
  }, [commit])

  const skipRest = useCallback((): void => {
    const current = sessionRef.current
    if (current == null) {
      return
    }
    const next = apply(current, { type: 'SKIP_REST', now: Date.now() })
    if (next !== current) {
      commit(next)
    }
  }, [commit])

  const adjustRest = useCallback((deltaSeconds: number): void => {
    const current = sessionRef.current
    if (current == null) {
      return
    }
    const next = apply(current, { type: 'ADJUST_REST', deltaSeconds })
    if (next !== current) {
      commit(next)
    }
  }, [commit])

  const finalize = useCallback(async (): Promise<void> => {
    const current = sessionRef.current
    if (current == null || current.status !== 'finished') {
      return
    }

    // Idempotent guard
    if (finalizedRef.current) {
      return
    }
    finalizedRef.current = true
    setFinalizeStatus('saving')

    try {
      await finalizeSession(current)
      setFinalizeStatus('saved')
    } catch {
      // Allow a retry: the record is still active in the database
      finalizedRef.current = false
      setFinalizeStatus('error')
    }
  }, [])

  const reset = useCallback((): void => {
    finalizedRef.current = false
    setFinalizeStatus('idle')
    commit(null)
  }, [commit])

  const discard = useCallback(async (): Promise<void> => {
    const current = sessionRef.current
    if (current != null) {
      await abandonSession(current)
    }
    reset()
  }, [reset])

  return (
    <SessionContext.Provider
      value={{ session, finalizeStatus, start, completeSet, skipRest, adjustRest, finalize, discard, reset }}
    >
      {children}
    </SessionContext.Provider>
  )
}
