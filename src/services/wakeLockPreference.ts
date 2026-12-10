export const WAKE_LOCK_STORAGE_KEY = 'morningforge.v2.wakeLock'

function defaultStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

export function loadWakeLockEnabled(
  storage?: Pick<Storage, 'getItem'>,
): boolean {
  try {
    const stored = (storage ?? defaultStorage())?.getItem(WAKE_LOCK_STORAGE_KEY) ?? null
    if (stored === null) return true
    return JSON.parse(stored) !== false
  } catch {
    // Storage bloqueado o valor corrupto: la pantalla se mantiene encendida.
    return true
  }
}

export function saveWakeLockEnabled(
  enabled: boolean,
  storage?: Pick<Storage, 'setItem'>,
): void {
  try {
    ;(storage ?? defaultStorage())?.setItem(
      WAKE_LOCK_STORAGE_KEY,
      JSON.stringify(enabled),
    )
  } catch {
    // La sesión sigue usable si el navegador bloquea el almacenamiento.
  }
}
