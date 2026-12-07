import { describe, it, expect } from 'vitest'
import { localDateKey, formatClock, formatEstimate, formatTarget, formatShortDate, greetingForHour, formatSessionDuration } from './format'

describe('format.ts', () => {
  describe('localDateKey', () => {
    it('formatea una fecha en hora local como YYYY-MM-DD', () => {
      // 2026-12-07 a las 23:58 debería seguir siendo 2026-12-07 en hora local
      const result = localDateKey(new Date(2026, 11, 7, 23, 58).getTime())
      expect(result).toBe('2026-12-07')
    })
  })

  describe('formatClock', () => {
    it('formatea segundos totales minutos:segundos', () => {
      expect(formatClock(65)).toBe('1:05')
    })

    it('muestra solo segundos cuando los minutos son 0', () => {
      expect(formatClock(45)).toBe('45')
    })
  })

  describe('formatEstimate', () => {
    it('formatea minutos aproximados', () => {
      expect(formatEstimate(1360)).toBe('≈ 23 min')
    })
  })

  describe('formatTarget', () => {
    it('formatea un objetivo de repeticiones', () => {
      expect(formatTarget({ kind: 'reps', sets: 1, reps: 12 })).toBe('12 reps')
    })

    it('formatea un objetivo de tiempo', () => {
      expect(formatTarget({ kind: 'time', sets: 1, seconds: 30 })).toBe('30 s')
    })
  })

  describe('formatShortDate', () => {
    it('formatea una fecha con día numérico y mes corto en español', () => {
      const result = formatShortDate('2026-12-07')
      expect(result).toContain('dic')
    })
  })

  describe('greetingForHour', () => {
    it('retorna "Buenos días" para horas 5-11', () => {
      expect(greetingForHour(5)).toBe('Buenos días')
      expect(greetingForHour(11)).toBe('Buenos días')
    })

    it('retorna "Buenas tardes" para horas 12-19', () => {
      expect(greetingForHour(12)).toBe('Buenas tardes')
      expect(greetingForHour(19)).toBe('Buenas tardes')
    })

    it('retorna "Buenas noches" para el resto', () => {
      expect(greetingForHour(22)).toBe('Buenas noches')
      expect(greetingForHour(4)).toBe('Buenas noches')
    })
  })

  describe('formatSessionDuration', () => {
    it('muestra minutos cuando los segundos son >= 60', () => {
      expect(formatSessionDuration(960)).toBe('16 min')
    })

    it('muestra segundos cuando los segundos son < 60', () => {
      expect(formatSessionDuration(45)).toBe('45 s')
    })
  })
})