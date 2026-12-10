import { describe, expect, it } from 'vitest'
import {
  WEIGHT_HISTORY_STORAGE_KEY,
  entryForDate,
  loadWeightHistory,
  recordWeight,
  saveWeightHistory,
  seedWeightHistoryFromProfile,
} from './weightHistory'
import type { WeightEntry } from './weightHistory'
import type { UserProfile } from './userProfile'

function createStorage(initial: string | null): Storage {
  let stored = initial
  return {
    getItem: (key: string) => (key === WEIGHT_HISTORY_STORAGE_KEY ? stored : null),
    setItem: (key: string, value: string) => {
      if (key === WEIGHT_HISTORY_STORAGE_KEY) stored = value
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

const profileKg: UserProfile = {
  firstName: 'Ana',
  lastName: 'Lopez',
  age: 30,
  weight: { value: 75, unit: 'kg' },
  height: { unit: 'cm', cm: 175 },
}

const profileLb: UserProfile = {
  ...profileKg,
  weight: { value: 165, unit: 'lb' },
}

const entries: WeightEntry[] = [
  { date: '2024-01-15', weightKg: 75.5, bmi: 23.4 },
  { date: '2024-01-10', weightKg: 72.3, bmi: 22.1 },
]

describe('weightHistory', () => {
  it('carga una lista vacía por defecto o con JSON corrupto', () => {
    expect(loadWeightHistory(createStorage(null))).toEqual([])
    expect(loadWeightHistory(createStorage('{oops'))).toEqual([])
  })

  it('filtra entradas inválidas y ordena por fecha', () => {
    const loaded = loadWeightHistory(createStorage(JSON.stringify(entries)))

    expect(loaded).toEqual([
      { date: '2024-01-10', weightKg: 72.3, bmi: 22.1 },
      { date: '2024-01-15', weightKg: 75.5, bmi: 23.4 },
    ])

    const filtered = loadWeightHistory(
      createStorage(
        JSON.stringify([
          ...entries,
          { date: '2024-13-40', weightKg: 70, bmi: 22 },
          { date: '2024-01-20', weightKg: -1, bmi: 22 },
          { date: '2024-01-21', weightKg: 70, bmi: 'x' },
        ]),
      ),
    )
    expect(filtered).toHaveLength(2)
  })

  it('deduplica por fecha al guardar y ordena', () => {
    const storage = createStorage(null)
    expect(
      saveWeightHistory(
        [
          { date: '2024-01-20', weightKg: 80, bmi: 25 },
          { date: '2024-01-15', weightKg: 75, bmi: 23 },
          { date: '2024-01-15', weightKg: 78, bmi: 24 },
        ],
        storage,
      ),
    ).toBe(true)

    const loaded = loadWeightHistory(storage)
    expect(loaded).toEqual([
      { date: '2024-01-15', weightKg: 75, bmi: 23 },
      { date: '2024-01-20', weightKg: 80, bmi: 25 },
    ])
  })

  it('devuelve false si el storage falla', () => {
    const storage = createStorage(null)
    storage.setItem = () => {
      throw new Error('blocked')
    }
    expect(saveWeightHistory(entries, storage)).toBe(false)
  })

  it('encuentra la entrada de una fecha', () => {
    expect(entryForDate(entries, '2024-01-15')).toEqual(entries[0])
    expect(entryForDate(entries, '2024-01-11')).toBeNull()
  })

  it('registra y reemplaza el peso del mismo día', () => {
    const storage = createStorage(null)
    recordWeight('2024-01-15', 75.123, 23.456, storage)
    const updated = recordWeight('2024-01-15', 80, 26.5, storage)

    expect(updated).toEqual([{ date: '2024-01-15', weightKg: 80, bmi: 26.5 }])
  })

  it('ordena varios registros y redondea', () => {
    const storage = createStorage(null)
    recordWeight('2024-01-20', 80, 25, storage)
    recordWeight('2024-01-10', 70.126, 22.04, storage)

    const loaded = loadWeightHistory(storage)
    expect(loaded).toEqual([
      { date: '2024-01-10', weightKg: 70.13, bmi: 22 },
      { date: '2024-01-20', weightKg: 80, bmi: 25 },
    ])
  })

  it('ignora registros con fecha o peso inválidos', () => {
    const storage = createStorage(null)
    expect(recordWeight('nope', 70, 22, storage)).toEqual([])
    expect(recordWeight('2024-01-15', 0, 22, storage)).toEqual([])
  })

  it('inicializa el historial desde el perfil si está vacío', () => {
    const storage = createStorage(null)
    const seeded = seedWeightHistoryFromProfile(profileKg, '2024-01-15', storage)

    expect(seeded).toHaveLength(1)
    expect(seeded[0]!.weightKg).toBe(75)
    expect(seeded[0]!.bmi).toBe(24.5)
  })

  it('convierte libras y calcula el IMC al inicializar', () => {
    const storage = createStorage(null)
    const seeded = seedWeightHistoryFromProfile(profileLb, '2024-01-15', storage)

    expect(seeded[0]!.weightKg).toBeCloseTo(74.84, 2)
    expect(seeded[0]!.bmi).toBeCloseTo(24.4, 1)
  })

  it('no inicializa si ya hay datos', () => {
    const storage = createStorage(JSON.stringify(entries))
    const seeded = seedWeightHistoryFromProfile(profileKg, '2024-01-15', storage)

    expect(seeded).toHaveLength(2)
    expect(seeded[0]!.date).toBe('2024-01-10')
  })
})
