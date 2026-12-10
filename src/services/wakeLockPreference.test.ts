import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  WAKE_LOCK_STORAGE_KEY,
  loadWakeLockEnabled,
  saveWakeLockEnabled,
} from './wakeLockPreference'

describe('wakeLockPreference', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('por defecto mantiene la pantalla encendida', () => {
    expect(loadWakeLockEnabled()).toBe(true)
  })

  it('guarda y carga el valor booleano', () => {
    saveWakeLockEnabled(false)
    expect(localStorage.getItem(WAKE_LOCK_STORAGE_KEY)).toBe('false')
    expect(loadWakeLockEnabled()).toBe(false)

    saveWakeLockEnabled(true)
    expect(loadWakeLockEnabled()).toBe(true)
  })

  it('un valor corrupto cae en activado', () => {
    localStorage.setItem(WAKE_LOCK_STORAGE_KEY, '{oops')
    expect(loadWakeLockEnabled()).toBe(true)
  })

  it('storage bloqueado no lanza y cae en activado', () => {
    const storage = {
      getItem: vi.fn(() => {
        throw new Error('blocked')
      }),
      setItem: vi.fn(() => {
        throw new Error('blocked')
      }),
    }

    expect(loadWakeLockEnabled(storage)).toBe(true)
    expect(() => saveWakeLockEnabled(false, storage)).not.toThrow()
  })
})
