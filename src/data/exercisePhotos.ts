import { getExercise } from './exerciseCatalog'
import type { ExerciseId, ExerciseMediaKind } from './routine'

export type ExerciseMedia =
  | { kind: 'frames'; sources: readonly [string, string] }
  | { kind: 'diagram'; src: string }
  | { kind: 'svg' }

function mediaKindFor(exerciseId: ExerciseId): ExerciseMediaKind {
  const exercise = getExercise(exerciseId)
  if (exercise.media) return exercise.media
  if (exercise.id === 'calentamiento') return 'svg'
  return exercise.datasetId ? 'frames' : 'diagram'
}

export function exerciseMedia(exerciseId: ExerciseId): ExerciseMedia {
  const kind = mediaKindFor(exerciseId)
  if (kind === 'svg') return { kind: 'svg' }
  if (kind === 'diagram') {
    const exercise = getExercise(exerciseId)
    return {
      kind: 'diagram',
      src: `/exercises/${exerciseId}/${exercise.diagramFile ?? 'diagram.jpg'}`,
    }
  }
  return {
    kind: 'frames',
    sources: [`/exercises/${exerciseId}/0.jpg`, `/exercises/${exerciseId}/1.jpg`],
  }
}

export function exercisePhotoSources(
  exerciseId: ExerciseId,
): readonly [string, string] | null {
  const media = exerciseMedia(exerciseId)
  return media.kind === 'frames' ? media.sources : null
}

export function exerciseDiagramSource(exerciseId: ExerciseId): string | null {
  const media = exerciseMedia(exerciseId)
  return media.kind === 'diagram' ? media.src : null
}
