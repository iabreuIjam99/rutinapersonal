import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useOnlineStatus } from './useOnlineStatus'

let online = true

function setOnline(value: boolean): void {
  online = value
}

beforeEach(() => {
  online = true
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    get: () => online,
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(window.navigator, 'onLine')
})

describe('useOnlineStatus', () => {
  it('reflects navigator.onLine on mount', () => {
    setOnline(false)
    const offlineRender = renderHook(() => useOnlineStatus())
    expect(offlineRender.result.current).toBe(false)
    offlineRender.unmount()

    setOnline(true)
    const onlineRender = renderHook(() => useOnlineStatus())
    expect(onlineRender.result.current).toBe(true)
  })

  it('updates when online and offline events fire', () => {
    const { result } = renderHook(() => useOnlineStatus())
    expect(result.current).toBe(true)

    act(() => {
      setOnline(false)
      window.dispatchEvent(new Event('offline'))
    })
    expect(result.current).toBe(false)

    act(() => {
      setOnline(true)
      window.dispatchEvent(new Event('online'))
    })
    expect(result.current).toBe(true)
  })

  it('removes both window listeners on unmount', () => {
    const addSpy = vi.spyOn(window, 'addEventListener')
    const removeSpy = vi.spyOn(window, 'removeEventListener')

    const { unmount } = renderHook(() => useOnlineStatus())
    unmount()

    const relevant = (calls: typeof addSpy.mock.calls) =>
      calls.filter(([type]) => type === 'online' || type === 'offline')

    const added = relevant(addSpy.mock.calls)
    const removed = relevant(removeSpy.mock.calls)

    expect(added).toHaveLength(2)
    expect(removed).toHaveLength(2)
    for (const [type, handler] of added) {
      expect(removed).toContainEqual([type, handler])
    }
  })

  it('returns false when navigator is unavailable', () => {
    vi.stubGlobal('navigator', undefined)
    const { result } = renderHook(() => useOnlineStatus())
    expect(result.current).toBe(false)
  })
})
