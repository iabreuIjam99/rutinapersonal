import type { EquipmentId } from '../data/routine'

export const EQUIPMENT_STORAGE_KEY = 'morningforge.v2.equipment'

const EQUIPMENT_IDS: readonly EquipmentId[] = [
  'bodyweight',
  'dumbbell',
  'kettlebell',
  'pushup-board',
  'ab-roller',
  'bench',
  'barbell',
  'band',
]

function isEquipmentId(value: unknown): value is EquipmentId {
  return typeof value === 'string' && EQUIPMENT_IDS.includes(value as EquipmentId)
}

function normalizeSelection(value: unknown): EquipmentId[] {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter(isEquipmentId))]
}

function defaultStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

export function loadEquipmentSelection(
  storage?: Pick<Storage, 'getItem'>,
): EquipmentId[] {
  try {
    const stored = (storage ?? defaultStorage())?.getItem(EQUIPMENT_STORAGE_KEY) ?? null
    if (stored === null) return []
    return normalizeSelection(JSON.parse(stored) as unknown)
  } catch {
    return []
  }
}

export function saveEquipmentSelection(
  selection: readonly EquipmentId[],
  storage?: Pick<Storage, 'setItem'>,
): void {
  try {
    ;(storage ?? defaultStorage())?.setItem(
      EQUIPMENT_STORAGE_KEY,
      JSON.stringify(normalizeSelection(selection)),
    )
  } catch {
    // The builder remains usable if the browser blocks local storage.
  }
}
