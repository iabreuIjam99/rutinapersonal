import { describe, expect, it } from 'vitest'
import {
  EQUIPMENT_STORAGE_KEY,
  loadEquipmentSelection,
  saveEquipmentSelection,
} from './equipmentPreferences'

function storageWith(value: string | null): Storage {
  let stored = value
  return {
    getItem: () => stored,
    setItem: (_key, next) => {
      stored = next
    },
    removeItem: () => {
      stored = null
    },
    clear: () => {
      stored = null
    },
    key: () => null,
    get length() {
      return stored === null ? 0 : 1
    },
  }
}

describe('equipment preferences', () => {
  it('loads the saved selection and drops unknown values and duplicates', () => {
    const storage = storageWith(
      JSON.stringify(['dumbbell', 'bench', 'band', 'dumbbell', 'youtube-link']),
    )

    expect(loadEquipmentSelection(storage)).toEqual(['dumbbell', 'bench', 'band'])
  })

  it('returns an empty selection for missing or corrupt preferences', () => {
    expect(loadEquipmentSelection(storageWith(null))).toEqual([])
    expect(loadEquipmentSelection(storageWith('{oops'))).toEqual([])
  })

  it('saves the selection under the versioned local key', () => {
    const storage = storageWith(null)

    saveEquipmentSelection(['bodyweight', 'bench', 'kettlebell'], storage)

    expect(storage.getItem(EQUIPMENT_STORAGE_KEY)).toBe(
      JSON.stringify(['bodyweight', 'bench', 'kettlebell']),
    )
  })

  it('does not throw when local storage is unavailable', () => {
    const unavailable = {
      getItem: () => {
        throw new DOMException('Denied')
      },
      setItem: () => {
        throw new DOMException('Denied')
      },
    } as unknown as Storage

    expect(() => loadEquipmentSelection(unavailable)).not.toThrow()
    expect(() => saveEquipmentSelection(['bodyweight'], unavailable)).not.toThrow()
  })

  it('does not throw when reading the browser localStorage property itself is blocked', () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get: () => {
        throw new DOMException('Denied')
      },
    })

    try {
      expect(() => loadEquipmentSelection()).not.toThrow()
      expect(() => saveEquipmentSelection(['bodyweight'])).not.toThrow()
    } finally {
      if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
      else Reflect.deleteProperty(globalThis, 'localStorage')
    }
  })
})
