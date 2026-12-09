import { Capacitor } from '@capacitor/core'
import { KeepAwake } from '@capgo/capacitor-keep-awake'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'

function nativeImpact(): boolean {
  if (!Capacitor.isNativePlatform()) return false
  void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {})
  return true
}

function nativeNotification(): boolean {
  if (!Capacitor.isNativePlatform()) return false
  void Haptics.notification({ type: NotificationType.Success }).catch(() => {})
  return true
}

export function hapticTap(): void {
  if (nativeImpact()) return
  try {
    navigator.vibrate?.(10)
  } catch {
    // never throw
  }
}

export function hapticRestEnd(): void {
  if (nativeNotification()) return
  try {
    navigator.vibrate?.([50, 50, 50])
  } catch {
    // never throw
  }
}

// --- Pantalla encendida durante la sesión -------------------------------
// En Android WebView navigator.wakeLock no existe, así que el plugin nativo
// es la única vía fiable. En web se usa Screen Wake Lock, que el navegador
// libera al ocultar la app: hay que readquirirlo al volver a visible.

let webSentinel: WakeLockSentinel | null = null
let webActive = false
let visibilityHandler: (() => void) | null = null

function hasWebWakeLock(): boolean {
  try {
    return typeof navigator !== 'undefined' && navigator.wakeLock != null
  } catch {
    return false
  }
}

async function releaseSentinel(sentinel: WakeLockSentinel | null): Promise<void> {
  if (sentinel == null) return
  try {
    await sentinel.release()
  } catch {
    // no-op
  }
}

async function requestWebWakeLock(): Promise<void> {
  if (!webActive || !hasWebWakeLock()) return
  try {
    const sentinel = await navigator.wakeLock.request('screen')
    if (!webActive) {
      await releaseSentinel(sentinel)
      return
    }
    const previous = webSentinel
    webSentinel = sentinel
    if (previous != null && previous !== sentinel) {
      await releaseSentinel(previous)
    }
  } catch {
    // El navegador puede rechazar el lock; la sesión sigue usable.
  }
}

export async function keepScreenAwake(): Promise<() => Promise<void>> {
  if (Capacitor.isNativePlatform()) {
    try {
      await KeepAwake.keepAwake()
    } catch {
      // La sesión sigue usable aunque el plugin falle.
    }
    let released = false
    return async () => {
      if (released) return
      released = true
      try {
        await KeepAwake.allowSleep()
      } catch {
        // no-op
      }
    }
  }

  webActive = true
  if (visibilityHandler == null && typeof document !== 'undefined') {
    visibilityHandler = () => {
      if (document.visibilityState === 'visible') {
        void requestWebWakeLock()
      }
    }
    document.addEventListener('visibilitychange', visibilityHandler)
  }
  await requestWebWakeLock()

  let released = false
  return async () => {
    if (released) return
    released = true
    webActive = false
    if (visibilityHandler != null && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', visibilityHandler)
      visibilityHandler = null
    }
    const sentinel = webSentinel
    webSentinel = null
    await releaseSentinel(sentinel)
  }
}
