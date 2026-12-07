export function hapticTap(): void {
  try {
    if (navigator.vibrate) {
      navigator.vibrate(10);
    }
  } catch {
    // never throw
  }
}

export function hapticRestEnd(): void {
  try {
    if (navigator.vibrate) {
      navigator.vibrate([50, 50, 50]);
    }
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