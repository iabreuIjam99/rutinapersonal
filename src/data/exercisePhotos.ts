import type { ExerciseId } from './routine'

export function exercisePhotoSources(exerciseId: ExerciseId): readonly [string, string] | null {
  if (exerciseId === 'calentamiento') {
    return null
  }
  return [`/exercises/${exerciseId}/0.jpg`, `/exercises/${exerciseId}/1.jpg`]
}
