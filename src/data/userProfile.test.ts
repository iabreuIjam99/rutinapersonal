import { describe, expect, it } from 'vitest'
import {
  USER_PROFILE_STORAGE_KEY,
  isValidUserProfile,
  loadUserProfile,
  saveUserProfile,
  type UserProfile,
} from './userProfile'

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

const validProfile: UserProfile = {
  firstName: 'Ana',
  lastName: 'Lopez',
  age: 32,
  weight: { value: 150, unit: 'lb' },
  height: { unit: 'ft', feet: 5, inches: 4 },
}

describe('userProfile', () => {
  it('valida perfiles correctos y rechaza inválidos', () => {
    expect(isValidUserProfile(validProfile)).toBe(true)
    expect(isValidUserProfile({ ...validProfile, firstName: '  ' })).toBe(false)
    expect(isValidUserProfile({ ...validProfile, age: 0 })).toBe(false)
    expect(isValidUserProfile({ ...validProfile, age: 30.5 })).toBe(false)
    expect(isValidUserProfile({ ...validProfile, weight: { value: -1, unit: 'kg' } })).toBe(false)
    expect(
      isValidUserProfile({ ...validProfile, height: { unit: 'ft', feet: 5, inches: 12 } }),
    ).toBe(false)
    expect(
      isValidUserProfile({ ...validProfile, height: { unit: 'cm', cm: 0 } }),
    ).toBe(false)
  })

  it('guarda normalizado y hace roundtrip', () => {
    const storage = storageWith(null)
    const saved = saveUserProfile(
      { ...validProfile, firstName: ' Ana ', lastName: ' Lopez ' },
      storage,
    )

    expect(saved).toBe(true)
    expect(loadUserProfile(storage)).toEqual(validProfile)
    expect(storage.getItem(USER_PROFILE_STORAGE_KEY)).toBe(JSON.stringify(validProfile))
  })

  it('rechaza guardar inválidos y no pisa storage', () => {
    const storage = storageWith(JSON.stringify(validProfile))
    const saved = saveUserProfile({ ...validProfile, age: -1 }, storage)

    expect(saved).toBe(false)
    expect(loadUserProfile(storage)).toEqual(validProfile)
  })

  it('devuelve null ante JSON corrupto o faltante', () => {
    expect(loadUserProfile(storageWith(null))).toBeNull()
    expect(loadUserProfile(storageWith('{oops'))).toBeNull()
    expect(loadUserProfile(storageWith(JSON.stringify({ nope: true })))).toBeNull()
  })

  it('no lanza cuando localStorage falla', () => {
    const unavailable = {
      getItem: () => {
        throw new DOMException('Denied')
      },
      setItem: () => {
        throw new DOMException('Denied')
      },
    } as unknown as Storage

    expect(() => loadUserProfile(unavailable)).not.toThrow()
    expect(() => saveUserProfile(validProfile, unavailable)).not.toThrow()
    expect(loadUserProfile(unavailable)).toBeNull()
    expect(saveUserProfile(validProfile, unavailable)).toBe(false)
  })
})
