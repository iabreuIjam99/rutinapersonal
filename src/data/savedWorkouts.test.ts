import { describe, expect, it } from 'vitest'
import {
  MAX_SAVED_WORKOUTS,
  SAVED_WORKOUTS_STORAGE_KEY,
  addSavedWorkout,
  loadSavedWorkouts,
  removeSavedWorkout,
  saveSavedWorkouts,
} from './savedWorkouts'
import type { SavedWorkout } from './savedWorkouts'

function createStorage(initial: string | null): Storage {
  let stored = initial
  return {
    getItem: (key: string) => (key === SAVED_WORKOUTS_STORAGE_KEY ? stored : null),
    setItem: (key: string, value: string) => {
      if (key === SAVED_WORKOUTS_STORAGE_KEY) stored = value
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

const workout = (id: string, name: string, createdAt: string): SavedWorkout => ({
  id,
  name,
  exerciseIds: ['plancha-core'],
  createdAt,
})

describe('savedWorkouts', () => {
  it('carga vacío por defecto o con JSON corrupto', () => {
    expect(loadSavedWorkouts(createStorage(null))).toEqual([])
    expect(loadSavedWorkouts(createStorage('{oops'))).toEqual([])
  })

  it('descarta rutinas inválidas, IDs inexistentes y ordena por fecha', () => {
    const storage = createStorage(
      JSON.stringify([
        workout('w1', 'Vieja', '2024-01-01T00:00:00.000Z'),
        workout('w2', 'Nueva', '2024-06-01T00:00:00.000Z'),
        { id: '', name: 'Sin id', exerciseIds: ['plancha-core'], createdAt: '2024-01-01T00:00:00.000Z' },
        { id: 'w3', name: 'ID raro', exerciseIds: ['no-existe'], createdAt: '2024-01-01T00:00:00.000Z' },
      ]),
    )

    expect(loadSavedWorkouts(storage).map((item) => item.id)).toEqual(['w2', 'w1'])
  })

  it('añade una rutina recortando el nombre y deduplicando IDs', () => {
    const storage = createStorage(null)
    const result = addSavedWorkout(
      '  Tren superior  ',
      ['plancha-core', 'plancha-core', 'sentadilla-goblet'],
      storage,
    )

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.workout.name).toBe('Tren superior')
    expect(result.workout.exerciseIds).toEqual(['plancha-core', 'sentadilla-goblet'])
    expect(loadSavedWorkouts(storage)).toHaveLength(1)
  })

  it('rechaza nombre vacío, nombre largo e IDs inválidos', () => {
    const storage = createStorage(null)

    expect(addSavedWorkout('  ', ['plancha-core'], storage)).toEqual({
      ok: false,
      reason: 'empty-name',
    })
    expect(
      addSavedWorkout('x'.repeat(61), ['plancha-core'], storage),
    ).toEqual({ ok: false, reason: 'too-long' })
    expect(
      addSavedWorkout('Rutina', ['no-existe' as never], storage),
    ).toEqual({ ok: false, reason: 'invalid-exercises' })
  })

  it('respeta el máximo de 20 rutinas', () => {
    const storage = createStorage(null)
    for (let index = 0; index < MAX_SAVED_WORKOUTS; index++) {
      expect(
        addSavedWorkout(`Rutina ${index}`, ['plancha-core'], storage).ok,
      ).toBe(true)
    }

    expect(
      addSavedWorkout('Una más', ['plancha-core'], storage),
    ).toEqual({ ok: false, reason: 'max-reached' })
  })

  it('elimina por id', () => {
    const storage = createStorage(null)
    const first = addSavedWorkout('Uno', ['plancha-core'], storage)
    const second = addSavedWorkout('Dos', ['sentadilla-goblet'], storage)
    if (!first.ok || !second.ok) throw new Error('setup')

    const remaining = removeSavedWorkout(first.workout.id, storage)
    expect(remaining.map((item) => item.name)).toEqual(['Dos'])
    expect(loadSavedWorkouts(storage)).toHaveLength(1)
  })

  it('guarda y recupera la lista ordenada por fecha', () => {
    const storage = createStorage(null)
    const list = [
      workout('w1', 'Vieja', '2024-01-01T00:00:00.000Z'),
      workout('w2', 'Nueva', '2024-06-01T00:00:00.000Z'),
    ]

    expect(saveSavedWorkouts(list, storage)).toBe(true)
    expect(loadSavedWorkouts(storage).map((item) => item.id)).toEqual(['w2', 'w1'])
  })

  it('no lanza si el storage está bloqueado', () => {
    const storage = createStorage(null)
    storage.setItem = () => {
      throw new Error('blocked')
    }
    storage.getItem = () => {
      throw new Error('blocked')
    }

    expect(loadSavedWorkouts(storage)).toEqual([])
    expect(saveSavedWorkouts([], storage)).toBe(false)
    expect(addSavedWorkout('Rutina', ['plancha-core'], storage)).toEqual({
      ok: false,
      reason: 'storage-error',
    })
  })
})
