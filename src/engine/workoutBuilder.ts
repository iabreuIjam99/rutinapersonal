import { FULL_BODY_MUSCLES } from '../data/routine'
import type { BuilderExercise, EquipmentId, ExerciseId, MuscleId } from '../data/routine'

export type WorkoutGenerationResult =
  | { status: 'ready'; exerciseIds: ExerciseId[] }
  | { status: 'insufficient'; availableIds: ExerciseId[] }

export function toggleFullBody(selectedMuscles: readonly MuscleId[]): MuscleId[] {
  const selected = new Set(selectedMuscles)
  const alreadyFullBody =
    selected.size === FULL_BODY_MUSCLES.length &&
    FULL_BODY_MUSCLES.every((muscle) => selected.has(muscle))
  return alreadyFullBody ? [] : [...FULL_BODY_MUSCLES]
}

function isEquipmentAvailable(
  exercise: BuilderExercise,
  equipment: readonly EquipmentId[],
): boolean {
  // A push-up board is an accessory used with your own body weight, so owning
  // one also grants bodyweight exercises.
  const available = equipment.includes('pushup-board')
    ? [...equipment, 'bodyweight' as EquipmentId]
    : equipment

  return exercise.equipmentOptions.some(
    (option) => option.length > 0 && option.every((item) => available.includes(item)),
  )
}

export function filterCompatibleExercises(
  catalog: readonly BuilderExercise[],
  equipment: readonly EquipmentId[],
  muscles: readonly MuscleId[],
): BuilderExercise[] {
  return catalog.filter(
    (exercise) =>
      exercise.builderEligible !== false &&
      muscles.includes(exercise.primaryMuscle) &&
      isEquipmentAvailable(exercise, equipment),
  )
}

export function generateWorkout(
  catalog: readonly BuilderExercise[],
  equipment: readonly EquipmentId[],
  muscles: readonly MuscleId[],
  random: () => number = Math.random,
): WorkoutGenerationResult {
  const compatible = filterCompatibleExercises(catalog, equipment, muscles)
  if (compatible.length < 5) {
    return { status: 'insufficient', availableIds: compatible.map(({ id }) => id) }
  }

  const targetCount = Math.min(6, compatible.length)
  const pool = [...compatible]

  for (let index = pool.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1))
    ;[pool[index], pool[swapIndex]] = [pool[swapIndex]!, pool[index]!]
  }

  const counts = new Map<MuscleId, number>()
  const exerciseIds: ExerciseId[] = []

  while (exerciseIds.length < targetCount) {
    pool.sort(
      (left, right) =>
        (counts.get(left.primaryMuscle) ?? 0) - (counts.get(right.primaryMuscle) ?? 0),
    )
    const next = pool.shift()
    if (!next) break
    exerciseIds.push(next.id)
    counts.set(next.primaryMuscle, (counts.get(next.primaryMuscle) ?? 0) + 1)
  }

  return { status: 'ready', exerciseIds }
}

export function replacementOptions(
  catalog: readonly BuilderExercise[],
  currentId: ExerciseId,
  selectedIds: readonly ExerciseId[],
  equipment: readonly EquipmentId[],
  muscles: readonly MuscleId[],
): ExerciseId[] {
  const current = catalog.find(({ id }) => id === currentId)
  if (!current) return []

  const selected = new Set(selectedIds)
  return filterCompatibleExercises(catalog, equipment, muscles)
    .filter((exercise) => exercise.primaryMuscle === current.primaryMuscle)
    .filter((exercise) => !selected.has(exercise.id))
    .map(({ id }) => id)
}

export function moveExercise(
  exerciseIds: readonly ExerciseId[],
  index: number,
  direction: -1 | 1,
): ExerciseId[] {
  const next = [...exerciseIds]
  const destination = index + direction
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= next.length ||
    destination < 0 ||
    destination >= next.length
  ) {
    return next
  }

  ;[next[index], next[destination]] = [next[destination]!, next[index]!]
  return next
}
