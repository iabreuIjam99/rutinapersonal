import { useEffect, useState } from 'react'
import { Play } from 'lucide-react'
import type { ExerciseId } from '../data/routine'
import { getExerciseYoutubeId, youtubeThumbnailUrl } from '../data/exerciseVideos'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import { ExerciseAnimator } from './ExerciseAnimator'

export interface ExerciseThumbnailProps {
  exerciseId: ExerciseId
  hint: string
  className?: string
}

export function ExerciseThumbnail({
  exerciseId,
  hint,
  className,
}: ExerciseThumbnailProps) {
  const online = useOnlineStatus()
  const youtubeId = getExerciseYoutubeId(exerciseId)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [exerciseId, online])

  if (!online || youtubeId === undefined || failed) {
    return (
      <ExerciseAnimator
        exerciseId={exerciseId}
        hint={hint}
        compact
        className={className ?? 'h-full w-full'}
      />
    )
  }

  return (
    <div
      data-testid="exercise-thumbnail"
      className={[
        'relative overflow-hidden rounded-2xl bg-ink-900',
        className ?? 'h-full w-full',
      ].join(' ')}
    >
      <img
        data-testid="youtube-thumbnail"
        src={youtubeThumbnailUrl(youtubeId)}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink-950/75 text-ember-400">
          <Play data-testid="thumbnail-play" aria-hidden="true" size={14} fill="currentColor" />
        </span>
      </span>
    </div>
  )
}
