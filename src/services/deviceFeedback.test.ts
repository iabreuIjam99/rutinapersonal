import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  hapticTap,
  hapticRestEnd,
  keepScreenAwake,
} from './deviceFeedback'

const { keepAwakeMock, allowSleepMock, isNativePlatformMock } = vi.hoisted(() => ({
  keepAwakeMock: vi.fn(),
  allowSleepMock: vi.fn(),
  isNativePlatformMock: vi.fn(),
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: isNativePlatformMock,
  },
}))

vi.mock('@capacitor/haptics', () => ({
  Haptics: { impact: vi.fn(), notification: vi.fn() },
  ImpactStyle: { Light: 'LIGHT' },
  NotificationType: { Success: 'SUCCESS' },
}))

vi.mock('@capgo/capacitor-keep-awake', () => ({
  KeepAwake: {
    keepAwake: keepAwakeMock,
    allowSleep: allowSleepMock,
  },
}))

type FakeNavigator = {
  vibrate?: ((pattern: number | number[]) => boolean) | undefined
  wakeLock?: { request: (type: 'screen') => Promise<unknown> } | undefined
}

function stubNavigator(overrides: FakeNavigator): void {
  vi.stubGlobal('navigator', overrides)
}

const originalVisibility = Object.getOwnPropertyDescriptor(document, 'visibilityState')

function setVisibility(state: DocumentVisibilityState): void {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => state,
  })
}

describe('deviceFeedback', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isNativePlatformMock.mockReturnValue(false)
    keepAwakeMock.mockResolvedValue(undefined)
    allowSleepMock.mockResolvedValue(undefined)
    stubNavigator({})
  })

  afterEach(() => {
    if (originalVisibility != null) {
      Object.defineProperty(document, 'visibilityState', originalVisibility)
    }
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

  it('en nativo usa el plugin KeepAwake y libera con allowSleep', async () => {
    isNativePlatformMock.mockReturnValue(true)
    const release = await keepScreenAwake()
    expect(keepAwakeMock).toHaveBeenCalledTimes(1)
    await release()
    expect(allowSleepMock).toHaveBeenCalledTimes(1)
  })

  it('el plugin que falla no rompe la sesión', async () => {
    isNativePlatformMock.mockReturnValue(true)
    keepAwakeMock.mockRejectedValueOnce(new Error('boom'))
    allowSleepMock.mockRejectedValueOnce(new Error('boom'))
    const release = await keepScreenAwake()
    await expect(release()).resolves.toBeUndefined()
  })

  it('sin Screen Wake Lock no lanza', async () => {
    const release = await keepScreenAwake()
    await expect(release()).resolves.toBeUndefined()
  })

  it('en web pide el lock y lo libera', async () => {
    const sentinel = { release: vi.fn().mockResolvedValue(undefined) }
    const request = vi.fn().mockResolvedValue(sentinel)
    stubNavigator({ wakeLock: { request } })

    const release = await keepScreenAwake()

    expect(request).toHaveBeenCalledWith('screen')
    await release()
    expect(sentinel.release).toHaveBeenCalledTimes(1)
  })

  it('readquiere el lock al volver a visible', async () => {
    const sentinel = { release: vi.fn().mockResolvedValue(undefined) }
    const request = vi.fn().mockResolvedValue(sentinel)
    stubNavigator({ wakeLock: { request } })

    const release = await keepScreenAwake()
    expect(request).toHaveBeenCalledTimes(1)

    setVisibility('visible')
    document.dispatchEvent(new Event('visibilitychange'))

    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
    await release()
  })

  it('tras liberar no vuelve a pedir el lock', async () => {
    const sentinel = { release: vi.fn().mockResolvedValue(undefined) }
    const request = vi.fn().mockResolvedValue(sentinel)
    stubNavigator({ wakeLock: { request } })

    const release = await keepScreenAwake()
    await release()

    setVisibility('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    await Promise.resolve()

    expect(request).toHaveBeenCalledTimes(1)
  })

  it('si el navegador rechaza el lock la sesión sigue usable', async () => {
    const request = vi.fn().mockRejectedValue(new Error('denied'))
    stubNavigator({ wakeLock: { request } })

    const release = await keepScreenAwake()
    await expect(release()).resolves.toBeUndefined()
  })
})
