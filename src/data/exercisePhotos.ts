import type { ExerciseId } from './routine'

const PHOTO_EXERCISES: readonly ExerciseId[] = [
  'sentadilla-goblet',
  'remo-una-mano',
  'press-suelo',
  'flexiones-tabla',
  'plancha-core',
  'rueda-abdominal',
]

export function exercisePhotoSources(exerciseId: ExerciseId): readonly [string, string] | null {
  if (!PHOTO_EXERCISES.includes(exerciseId)) {
    return null
  }
  return [`/exercises/${exerciseId}/0.jpg`, `/exercises/${exerciseId}/1.jpg`]
}
