import { useEffect, useMemo, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import type { ExerciseId } from '../data/routine'
import { exerciseMedia } from '../data/exercisePhotos'
import { useI18n } from '../i18n/LocaleProvider'
import { ExerciseSvg } from './ExerciseSvg'

export const FRAME_MS = 850

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(prefersReducedMotion)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return
    }
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = (): void => {
      setReduced(query.matches)
    }
    update()
    query.addEventListener('change', update)
    return () => {
      query.removeEventListener('change', update)
    }
  }, [])

  return reduced
}

export function ExerciseAnimator({
  exerciseId,
  hint,
  compact = false,
  className,
}: {
  exerciseId: ExerciseId
  hint: string
  compact?: boolean
  className?: string
}) {
  const { t } = useI18n()
  const media = useMemo(() => exerciseMedia(exerciseId), [exerciseId])
  const reduced = useReducedMotion()
  const [active, setActive] = useState<0 | 1>(0)
  const [paused, setPaused] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setActive(0)
    setPaused(false)
    setFailed(false)
  }, [exerciseId])

  useEffect(() => {
    if (media.kind !== 'frames' || failed || paused || reduced) {
      return
    }
    const timer = setInterval(() => {
      setActive((current) => (current === 0 ? 1 : 0))
    }, FRAME_MS)
    return () => {
      clearInterval(timer)
    }
  }, [media, failed, paused, reduced])

  const showSvg = media.kind === 'svg' || failed
  const showPause = media.kind === 'frames' && !failed && !reduced

  return (
    <div
      data-testid="exercise-animator"
      data-active={String(active)}
      data-media={media.kind}
      className={className}
    >
      {showSvg ? (
        <ExerciseSvg
          className={compact ? 'h-full w-full text-ember-500' : 'mx-auto h-40 w-40 text-ember-500'}
        />
      ) : media.kind === 'diagram' ? (
        compact ? (
          <div
            role="img"
            aria-label={t('technique.demo')}
            className="flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-ink-900"
          >
            <img
              data-testid="exercise-diagram"
              src={media.src}
              alt=""
              aria-hidden="true"
              decoding="async"
              onError={() => setFailed(true)}
              className="h-full w-full object-contain"
            />
          </div>
        ) : (
          <div
            role="img"
            aria-label={t('technique.demo')}
            className="relative mx-auto w-full max-w-xs rounded-2xl border border-ink-700 bg-ink-900 p-2 sm:max-w-sm"
          >
            <img
              data-testid="exercise-diagram"
              src={media.src}
              alt=""
              aria-hidden="true"
              decoding="async"
              onError={() => setFailed(true)}
              className="block h-auto max-h-72 w-full rounded-xl bg-ink-950 object-contain"
            />
          </div>
        )
      ) : (
        <div
          role="img"
          aria-label={t('technique.demo')}
          className="relative mx-auto aspect-square w-full max-w-xs"
        >
          {media.sources.map((src, index) => (
            <img
              key={src}
              data-testid={`exercise-frame-${index}`}
              src={src}
              alt=""
              aria-hidden="true"
              decoding="async"
              onError={() => setFailed(true)}
              className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-150 motion-reduce:transition-none ${
                active === index ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))}
        </div>
      )}

      {!compact && <p className="mt-3 text-center text-sm text-ink-400">{hint}</p>}

      {showPause && !compact ? (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            aria-pressed={!paused}
            onClick={() => setPaused((value) => !value)}
            className="min-h-[48px] min-w-[48px] rounded-2xl bg-ink-800 px-4 text-sm font-semibold text-ink-200 inline-flex items-center gap-2"
          >
            {paused ? <Play aria-hidden="true" size={18} /> : <Pause aria-hidden="true" size={18} />}
            {paused ? t('technique.resume') : t('technique.pause')}
          </button>
        </div>
      ) : null}
    </div>
  )
}
