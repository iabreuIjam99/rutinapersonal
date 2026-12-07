import { describe, it, expect } from 'vitest'
import { computeStreak } from './progress'

describe('progress.ts', () => {
  describe('computeStreak', () => {
    it('tres días consecutivos terminando hoy', () => {
      const dateKeys = ['2026-12-03', '2026-12-04', '2026-12-05']
      expect(computeStreak(dateKeys, '2026-12-05')).toBe(3)
    })

    it('racha que termina ayer', () => {
      const dateKeys = ['2026-12-03', '2026-12-04']
      expect(computeStreak(dateKeys, '2026-12-05')).toBe(2)
    })

    it('hueco → 0 cuando hoy no está y tampoco ayer', () => {
      const dateKeys = ['2026-12-03', '2026-12-05']
      expect(computeStreak(dateKeys, '2026-12-07')).toBe(0)
    })

    it('fechas duplicadas no inflan', () => {
      const dateKeys = ['2026-12-03', '2026-12-03', '2026-12-04', '2026-12-05']
      expect(computeStreak(dateKeys, '2026-12-05')).toBe(3)
    })

    it('cruce de fin de mes (2026-11-30, 2026-12-01 con hoy 2026-12-01 → 2)', () => {
      const dateKeys = ['2026-11-30', '2026-12-01']
      expect(computeStreak(dateKeys, '2026-12-01')).toBe(2)
    })
  })
})