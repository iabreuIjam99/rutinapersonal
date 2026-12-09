import { describe, it, expect, beforeEach, vi } from 'vitest'
import { loadRestSeconds, saveRestSeconds, REST_PREFERENCE_STORAGE_KEY } from './restPreferences'

describe('restPreferences', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  describe('loadRestSeconds', () => {
    it('devuelve null cuando no hay stored item', () => {
      const result = loadRestSeconds()
      expect(result).toBeNull()
    })

    it('devuelve null cuando el JSON está corrupto', () => {
      localStorage.setItem(REST_PREFERENCE_STORAGE_KEY, 'not-valid-json')
      const result = loadRestSeconds()
      expect(result).toBeNull()
    })

    it('devuelve null cuando seconds es null en el payload', () => {
      localStorage.setItem(REST_PREFERENCE_STORAGE_KEY, JSON.stringify({ seconds: null }))
      const result = loadRestSeconds()
      expect(result).toBeNull()
    })

    it('devuelve null cuando seconds está fuera de rango (muy bajo)', () => {
      localStorage.setItem(REST_PREFERENCE_STORAGE_KEY, JSON.stringify({ seconds: 5 }))
      const result = loadRestSeconds()
      expect(result).toBeNull()
    })

    it('devuelve null cuando seconds está fuera de rango (muy alto)', () => {
      localStorage.setItem(REST_PREFERENCE_STORAGE_KEY, JSON.stringify({ seconds: 350 }))
      const result = loadRestSeconds()
      expect(result).toBeNull()
    })

    it('devuelve el valor entero cuando está dentro de rango', () => {
      localStorage.setItem(REST_PREFERENCE_STORAGE_KEY, JSON.stringify({ seconds: 45 }))
      const result = loadRestSeconds()
      expect(result).toBe(45)
    })

    it('devuelve null cuando seconds es undefined', () => {
      localStorage.setItem(REST_PREFERENCE_STORAGE_KEY, JSON.stringify({}))
      const result = loadRestSeconds()
      expect(result).toBeNull()
    })

    it('devuelve null cuando storage bloquea getItem', () => {
      const mockStorage = {
        getItem: vi.fn().mockImplementation(() => { throw new Error('blocked') })
      }
      const result = loadRestSeconds(mockStorage as Pick<Storage, 'getItem'>)
      expect(result).toBeNull()
    })

    it('usa el storage pasado por parámetro', () => {
      const mockStorage = {
        getItem: vi.fn().mockReturnValue(JSON.stringify({ seconds: 60 }))
      }
      const result = loadRestSeconds(mockStorage as Pick<Storage, 'getItem'>)
      expect(result).toBe(60)
      expect(mockStorage.getItem).toHaveBeenCalledWith(REST_PREFERENCE_STORAGE_KEY)
    })
  })

  describe('saveRestSeconds', () => {
    it('guarda null y limpia el storage', () => {
      saveRestSeconds(null)
      const stored = localStorage.getItem(REST_PREFERENCE_STORAGE_KEY)
      expect(stored).toBe(JSON.stringify({ seconds: null }))
    })

    it('guarda un valor válido dentro de rango', () => {
      saveRestSeconds(90)
      const stored = localStorage.getItem(REST_PREFERENCE_STORAGE_KEY)
      expect(stored).toBe(JSON.stringify({ seconds: 90 }))
    })

    it('ignora valores por debajo de MIN_REST_SECONDS', () => {
      saveRestSeconds(10)
      const stored = localStorage.getItem(REST_PREFERENCE_STORAGE_KEY)
      expect(stored).toBeNull()
    })

    it('ignora valores por encima de MAX_REST_SECONDS', () => {
      saveRestSeconds(350)
      const stored = localStorage.getItem(REST_PREFERENCE_STORAGE_KEY)
      expect(stored).toBeNull()
    })

    it('ignora valores no enteros', () => {
      saveRestSeconds(45.7)
      const stored = localStorage.getItem(REST_PREFERENCE_STORAGE_KEY)
      expect(stored).toBeNull()
    })

    it('ignora valores no numéricos', () => {
      saveRestSeconds(NaN as unknown as number)
      const stored = localStorage.getItem(REST_PREFERENCE_STORAGE_KEY)
      expect(stored).toBeNull()
    })

    it('usa el storage pasado por parámetro', () => {
      const mockStorage = {
        setItem: vi.fn()
      }
      saveRestSeconds(60, mockStorage as Pick<Storage, 'setItem'>)
      expect(mockStorage.setItem).toHaveBeenCalledWith(REST_PREFERENCE_STORAGE_KEY, JSON.stringify({ seconds: 60 }))
    })

    it('no lanza cuando el storage falla', () => {
      const mockStorage = {
        setItem: vi.fn().mockImplementation(() => { throw new Error('quota') })
      }
      saveRestSeconds(90, mockStorage as Pick<Storage, 'setItem'>)
      // Debe lanzar o no, pero el test pasa si no hay error inesperado
      expect(true).toBe(true)
    })
  })
})