import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { ActiveSession, SessionAction } from '../engine/sessionReducer'

import { startSession, recordSet, finalizeSession, abandonSession } from './sessionService'
import { abandonOpenSessions } from '../db/sessions.repo'

import { sessionReducer } from '../engine/sessionReducer'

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
  start(): Promise<void>
  completeSet(): Promise<void>
  skipRest(): void
  finalize(): Promise<void>
  discard(): Promise<void>
  reset(): void
}

function apply(state: ActiveSession | null, action: SessionAction): ActiveSession | null {
  return sessionReducer(state, action)
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<ActiveSession | null>(null)
  const finalizedRef = useRef(false)

  // On mount: abandon any open sessions
  useEffect(() => {
    abandonOpenSessions(Date.now()).catch(() => {})
  }, [])

  // TICK only advances a resting session; a null session is a no-op
  useEffect(() => {
    const id = setInterval(() => {
      setSession((prev) => (prev == null ? null : apply(prev, { type: 'TICK', now: Date.now() })))
    }, 250)

    return () => clearInterval(id)
  }, [])

  const start = async (): Promise<void> => {
    // Reset finalized ref so finalize can run again
    finalizedRef.current = false

    const { record, plan } = await startSession(Date.now())

    const initialSession: ActiveSession = {
      sessionId: record.id,
      phaseId: record.phaseId,
      plan,
      cursor: 0,
      status: 'active',
      startedAt: record.startedAt,
      finishedAt: null,
      restEndsAt: null,
      completed: [],
    }

    setSession(initialSession)
  }

  const completeSet = async (): Promise<void> => {
    if (session == null || session.status !== 'active') {
      return
    }

    const now = Date.now()
    const entry = session.plan[session.cursor]
    if (!entry) {
      return
    }

    const newSession = apply(session, { type: 'COMPLETE_SET', now })

    if (newSession !== session) {
      // Persist the newly completed entry
      await recordSet(session.sessionId, entry, now)
      setSession(newSession)
    }
  }

  const skipRest = (): void => {
    if (session == null) {
      return
    }
    const newSession = apply(session, { type: 'SKIP_REST', now: Date.now() })
    if (newSession !== session) {
      setSession(newSession)
    }
  }

  const finalize = async (): Promise<void> => {
    if (session == null || session.status !== 'finished') {
      return
    }

    // Idempotent guard
    if (finalizedRef.current) {
      return
    }
    finalizedRef.current = true

    await finalizeSession(session)
  }

  const discard = async (): Promise<void> => {
    if (session != null) {
      await abandonSession(session)
    }
    reset()
  }

  const reset = (): void => {
    setSession(null)
    finalizedRef.current = false
  }

  return (
    <SessionContext.Provider value={{ session, start, completeSet, skipRest, finalize, discard, reset }}>
      {children}
    </SessionContext.Provider>
  )
}