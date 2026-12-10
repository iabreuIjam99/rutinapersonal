import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'

const { keepScreenAwakeMock } = vi.hoisted(() => ({
  keepScreenAwakeMock: vi.fn(),
}))

vi.mock('../services/deviceFeedback', () => ({
  keepScreenAwake: keepScreenAwakeMock,
}))

import { useWakeLock } from './useWakeLock'

describe('useWakeLock', () => {
  beforeEach(() => {
    keepScreenAwakeMock.mockReset()
    keepScreenAwakeMock.mockResolvedValue(vi.fn().mockResolvedValue(undefined))
  })

  it('no pide el lock si está desactivado', () => {
    renderHook(() => useWakeLock(false))
    expect(keepScreenAwakeMock).not.toHaveBeenCalled()
  })

  it('pide el lock y lo libera al desmontar', async () => {
    const release = vi.fn().mockResolvedValue(undefined)
    keepScreenAwakeMock.mockResolvedValue(release)

    const { unmount } = renderHook(() => useWakeLock(true))

    await waitFor(() => expect(keepScreenAwakeMock).toHaveBeenCalledTimes(1))
    unmount()

    await waitFor(() => expect(release).toHaveBeenCalledTimes(1))
  })

  it('libera el lock al desactivarlo', async () => {
    const release = vi.fn().mockResolvedValue(undefined)
    keepScreenAwakeMock.mockResolvedValue(release)

    const { rerender } = renderHook(({ enabled }) => useWakeLock(enabled), {
      initialProps: { enabled: true },
    })

    await waitFor(() => expect(keepScreenAwakeMock).toHaveBeenCalledTimes(1))
    rerender({ enabled: false })

    await waitFor(() => expect(release).toHaveBeenCalledTimes(1))
  })

  it('libera inmediatamente si el desmontaje ocurre antes de resolver', async () => {
    let resolveKeep!: (release: () => Promise<void>) => void
    const pending = new Promise<() => Promise<void>>((resolve) => {
      resolveKeep = resolve
    })
    keepScreenAwakeMock.mockReturnValue(pending)
    const release = vi.fn().mockResolvedValue(undefined)

    const { unmount } = renderHook(() => useWakeLock(true))
    unmount()
    resolveKeep(release)

    await waitFor(() => expect(release).toHaveBeenCalledTimes(1))
  })
})
