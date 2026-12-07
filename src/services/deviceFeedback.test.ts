import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  hapticTap,
  hapticRestEnd,
  requestWakeLock,
  releaseWakeLock,
} from './deviceFeedback'

type FakeNavigator = {
  vibrate?: ((pattern: number | number[]) => boolean) | undefined
  wakeLock?: { request: (type: 'screen') => Promise<unknown> } | undefined
}

function stubNavigator(overrides: FakeNavigator): void {
  vi.stubGlobal('navigator', overrides)
}

describe('deviceFeedback', () => {
  beforeEach(() => {
    stubNavigator({})
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('hapticTap no lanza sin navigator.vibrate', () => {
    expect(() => hapticTap()).not.toThrow()
  })

  it('hapticTap vibra 10 ms cuando existe', () => {
    const vibrate = vi.fn().mockReturnValue(true)
    stubNavigator({ vibrate })
    hapticTap()
    expect(vibrate).toHaveBeenCalledWith(10)
  })

  it('hapticRestEnd no lanza sin navigator.vibrate', () => {
    expect(() => hapticRestEnd()).not.toThrow()
  })

  it('hapticRestEnd usa un patrón de vibración', () => {
    const vibrate = vi.fn().mockReturnValue(true)
    stubNavigator({ vibrate })
    hapticRestEnd()
    expect(vibrate).toHaveBeenCalledWith([50, 50, 50])
  })

  it('requestWakeLock devuelve null si la API no existe', async () => {
    await expect(requestWakeLock()).resolves.toBeNull()
  })

  it('requestWakeLock devuelve null si la petición falla', async () => {
    stubNavigator({ wakeLock: { request: vi.fn().mockRejectedValue(new Error('denied')) } })
    await expect(requestWakeLock()).resolves.toBeNull()
  })

  it('requestWakeLock devuelve el sentinel cuando se concede', async () => {
    const sentinel = { release: vi.fn() }
    stubNavigator({ wakeLock: { request: vi.fn().mockResolvedValue(sentinel) } })
    await expect(requestWakeLock()).resolves.toBe(sentinel)
  })

  it('releaseWakeLock(null) no lanza', async () => {
    await expect(releaseWakeLock(null)).resolves.toBeUndefined()
  })

  it('releaseWakeLock libera el sentinel', async () => {
    const sentinel = { release: vi.fn().mockResolvedValue(undefined) }
    await releaseWakeLock(sentinel as unknown as WakeLockSentinel)
    expect(sentinel.release).toHaveBeenCalledTimes(1)
  })

  it('releaseWakeLock no lanza si release falla', async () => {
    const sentinel = { release: vi.fn().mockRejectedValue(new Error('boom')) }
    await expect(
      releaseWakeLock(sentinel as unknown as WakeLockSentinel)
    ).resolves.toBeUndefined()
  })
})
