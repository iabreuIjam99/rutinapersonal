import { useEffect } from 'react'

import { keepScreenAwake } from '../services/deviceFeedback'

/**
 * Mantiene la pantalla encendida mientras `enabled` sea true.
 *
 * Usa el servicio compartido: plugin nativo en Android (WebView no soporta
 * navigator.wakeLock) y Screen Wake Lock con readquisición en web.
 */
export function useWakeLock(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) {
      return undefined
    }

    let cancelled = false
    let release: (() => Promise<void>) | null = null

    void keepScreenAwake().then((dispose) => {
      if (cancelled) {
        void dispose()
        return
      }
      release = dispose
    })

    return () => {
      cancelled = true
      if (release != null) {
        void release()
      }
    }
  }, [enabled])
}
