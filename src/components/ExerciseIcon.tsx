import type { ExerciseId } from '../data/routine'
import { getExercise } from '../data/exerciseCatalog'

export function ExerciseIcon({ exerciseId, size = 48 }: { exerciseId: ExerciseId; size?: number }) {
  const Icon = getExercise(exerciseId).icon
  return <Icon size={size} />
}
