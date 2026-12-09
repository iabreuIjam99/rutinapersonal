import { useState, useSyncExternalStore } from 'react'

import { BigButton } from './ui/BigButton'
import {
  applyPendingUpdate,
  getPendingUpdate,
  getSnapshot,
  subscribe,
} from '../services/appUpdater'

export function UpdateBanner() {
  const state = useSyncExternalStore(subscribe, getSnapshot)
  const [blocked, setBlocked] = useState(false)
  const [failed, setFailed] = useState(false)
  const pending = getPendingUpdate()

  if (pending === null || state.status !== 'ready') {
    return null
  }

  const apply = async (): Promise<void> => {
    setBlocked(false)
    setFailed(false)
    const result = await applyPendingUpdate()
    if (result === 'blocked-session') {
      setBlocked(true)
    } else if (result === 'nothing') {
      setFailed(true)
    }
  }

  return (
    <section
      aria-label="Actualización disponible"
      className="rounded-2xl border border-mint-500/50 bg-mint-500/10 p-4 space-y-3"
    >
      <BigButton size="lg" fullWidth onClick={() => void apply()}>
        Nueva versión {pending.version} lista — Aplicar ahora
      </BigButton>
      {blocked && (
        <p role="status" className="text-xs text-ink-300">
          Termina o descarta la sesión para actualizar
        </p>
      )}
      {failed && (
        <p role="status" className="text-xs text-ink-300">
          No pudimos aplicar la actualización
        </p>
      )}
    </section>
  )
}
