import type { ExerciseId } from '../data/routine'
import { EXERCISES } from '../data/routine'

export function ExerciseIcon({ exerciseId, size = 48 }: { exerciseId: ExerciseId; size?: number }) {
  const exercise = EXERCISES.find((exercise) => exercise.id === exerciseId)
  const Icon = exercise?.icon
  if (!Icon) {
    return null
  }
  return <Icon size={size} />
}
