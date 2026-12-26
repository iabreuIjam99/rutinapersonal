import { useEffect, useRef, useState } from 'react'
import { ExternalLink, Play } from 'lucide-react'
import type { ExerciseId } from '../data/routine'
import {
  getExerciseYoutubeId,
  youtubeEmbedUrl,
  youtubeThumbnailUrl,
  youtubeWatchUrl,
} from '../data/exerciseVideos'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import { useI18n } from '../i18n/LocaleProvider'
import { ExerciseAnimator } from './ExerciseAnimator'

export interface ExerciseVideoPlayerProps {
  exerciseId: ExerciseId
  name: string
  hint: string
}

export function ExerciseVideoPlayer({ exerciseId, name, hint }: ExerciseVideoPlayerProps) {
  const { t } = useI18n()
  const online = useOnlineStatus()
  const youtubeId = getExerciseYoutubeId(exerciseId)
  const [started, setStarted] = useState(false)
  const [failed, setFailed] = useState(false)
  const [posterFailed, setPosterFailed] = useState(false)
  const iframeRef = useRef<HTMLIFrameElement | null>(null)

  useEffect(() => {
    setStarted(false)
    setFailed(false)
    setPosterFailed(false)
  }, [exerciseId, online])

  // React 19 no registra el evento `error` para iframes; lo escuchamos directo.
  useEffect(() => {
    if (youtubeId === undefined || !online || failed || !started) {
      return
    }
    const node = iframeRef.current
    if (node === null) {
      return
    }
    const handleError = (): void => {
      setFailed(true)
    }
    node.addEventListener('error', handleError)
    return () => {
      node.removeEventListener('error', handleError)
    }
  }, [youtubeId, online, failed, started])

  if (youtubeId === undefined) {
    return <ExerciseAnimator exerciseId={exerciseId} hint={hint} />
  }

  if (!online) {
    return (
      <div data-testid="exercise-video">
        <ExerciseAnimator exerciseId={exerciseId} hint={hint} />
        <p role="status" className="mt-3 text-center text-sm text-ink-400">
          {t('technique.video.offline')}
        </p>
      </div>
    )
  }

  const openYouTubeLink = (
    <a
      href={youtubeWatchUrl(youtubeId)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold text-ember-400 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400 motion-reduce:transition-none"
    >
      <ExternalLink aria-hidden="true" size={18} />
      {t('technique.video.openYouTube')}
    </a>
  )

  if (failed) {
    return (
      <div data-testid="exercise-video">
        <ExerciseAnimator exerciseId={exerciseId} hint={hint} />
        <p role="status" className="mt-3 text-center text-sm text-ink-400">
          {t('technique.video.playbackError')}
        </p>
        <div className="mt-2 flex justify-center">{openYouTubeLink}</div>
      </div>
    )
  }

  return (
    <div data-testid="exercise-video">
      <div
        data-testid="exercise-video-frame"
        className="relative aspect-video w-full overflow-hidden rounded-2xl border border-ink-700 bg-ink-950"
      >
        {started ? (
          <iframe
            ref={iframeRef}
            data-testid="exercise-video-iframe"
            src={youtubeEmbedUrl(youtubeId)}
            title={t('technique.video.iframeTitle', { name })}
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            onError={() => setFailed(true)}
            className="h-full w-full"
          />
        ) : (
          <>
            {!posterFailed ? (
              <img
                data-testid="video-poster"
                src={youtubeThumbnailUrl(youtubeId)}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setPosterFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : null}
            <div className="absolute inset-0 flex items-center justify-center bg-ink-950/40">
              <button
                type="button"
                onClick={() => setStarted(true)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-ember-500 px-5 text-base font-bold text-ink-50 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400 motion-reduce:transition-none"
              >
                <Play aria-hidden="true" size={20} fill="currentColor" />
                {t('technique.video.play')}
              </button>
            </div>
          </>
        )}
      </div>
      <p className="mt-3 text-center text-sm text-ink-400">{hint}</p>
      <div className="mt-2 flex justify-center">{openYouTubeLink}</div>
    </div>
  )
}
