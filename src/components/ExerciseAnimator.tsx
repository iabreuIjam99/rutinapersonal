import { useEffect, useMemo, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import type { ExerciseId } from '../data/routine'
import { exercisePhotoSources } from '../data/exercisePhotos'
import { ExerciseSvg } from './ExerciseSvg'

export const FRAME_MS = 850

export function ExerciseAnimator({
  exerciseId,
  hint,
  className,
}: {
  exerciseId: ExerciseId
  hint: string
  className?: string
}) {
  const sources = useMemo(() => exercisePhotoSources(exerciseId), [exerciseId])
  const [active, setActive] = useState<0 | 1>(0)
  const [paused, setPaused] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (sources === null || failed || paused) {
      return
    }
    const timer = setInterval(() => {
      setActive((current) => (current === 0 ? 1 : 0))
    }, FRAME_MS)
    return () => {
      clearInterval(timer)
    }
  }, [sources, failed, paused])

  const showSvg = sources === null || failed
  const showPause = sources !== null && !failed

  return (
    <div data-testid="exercise-animator" data-active={String(active)} className={className}>
      {showSvg ? (
        <ExerciseSvg className="mx-auto h-40 w-40 text-ember-500" />
      ) : (
        <div
          role="img"
          aria-label="Demostración de la técnica"
          className="relative mx-auto aspect-square w-full max-w-xs"
        >
          {sources.map((src, index) => (
            <img
              key={src}
              data-testid={`exercise-frame-${index}`}
              src={src}
              alt=""
              aria-hidden="true"
              decoding="async"
              onError={() => setFailed(true)}
              className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-150 ${
                active === index ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))}
        </div>
      )}

      <p className="mt-3 text-center text-sm text-ink-400">{hint}</p>

      {showPause ? (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            aria-pressed={!paused}
            onClick={() => setPaused((value) => !value)}
            className="min-h-[48px] min-w-[48px] rounded-2xl bg-ink-800 px-4 text-sm font-semibold text-ink-200 inline-flex items-center gap-2"
          >
            {paused ? <Play aria-hidden="true" size={18} /> : <Pause aria-hidden="true" size={18} />}
            {paused ? 'Reanudar' : 'Pausar'}
          </button>
        </div>
      ) : null}
    </div>
  )
}
