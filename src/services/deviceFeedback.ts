import { Capacitor } from '@capacitor/core'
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

export async function requestWakeLock(): Promise<WakeLockSentinel | null> {
  try {
    if (navigator.wakeLock) {
      const sentinel = await navigator.wakeLock.request('screen');
      return sentinel;
    }
    return null;
  } catch {
    return null;
  }
}

export async function releaseWakeLock(
  sentinel: WakeLockSentinel | null
): Promise<void> {
  if (sentinel == null) {
    return;
  }
  try {
    await sentinel.release();
  } catch {
    // no-op
  }
}