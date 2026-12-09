import { describe, expect, it } from 'vitest'
import {
  MAX_REST_SECONDS,
  MIN_REST_SECONDS,
  REST_PRESETS,
  clampRestSeconds,
} from './rest'

describe('rest', () => {
  it('expone el rango y los presets acordados', () => {
    expect(MIN_REST_SECONDS).toBe(15)
    expect(MAX_REST_SECONDS).toBe(300)
    expect(REST_PRESETS).toEqual([30, 45, 60, 90, 120, 180])
  })

  it('redondea y respeta los límites', () => {
    expect(clampRestSeconds(45.4)).toBe(45)
    expect(clampRestSeconds(0)).toBe(15)
    expect(clampRestSeconds(-30)).toBe(15)
    expect(clampRestSeconds(999)).toBe(300)
  })

  it('usa el mínimo con valores no finitos', () => {
    expect(clampRestSeconds(Number.NaN)).toBe(15)
    expect(clampRestSeconds(Number.POSITIVE_INFINITY)).toBe(15)
  })
})
