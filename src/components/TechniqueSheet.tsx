import { useEffect, useRef } from 'react'
import type { ExerciseId } from '../data/routine'
import { useI18n } from '../i18n/LocaleProvider'
import { ExerciseVideoPlayer } from './ExerciseVideoPlayer'
import { BigButton } from './ui/BigButton'

export interface TechniqueSheetProps {
  open: boolean
  exerciseId: ExerciseId
  name: string
  hint: string
  onClose: () => void
}

export function TechniqueSheet({ open, exerciseId, name, hint, onClose }: TechniqueSheetProps) {
  const { t } = useI18n()
  const panelRef = useRef<HTMLDivElement | null>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) {
      return
    }

    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const panel = panelRef.current
    const focusables = (): HTMLElement[] =>
      panel === null
        ? []
        : Array.from(
            panel.querySelectorAll<HTMLElement>(
              'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
            )
          )

    focusables()[0]?.focus()

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') {
        return
      }
      const items = focusables()
      const first = items[0]
      const last = items[items.length - 1]
      if (!first || !last) {
        return
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      previous?.focus()
    }
  }, [open])

  if (!open) {
    return null
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('technique.aria', { name })}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-4xl border border-ink-700 bg-ink-900 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] outline-none"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="text-lg font-black text-ink-50">{name}</h2>
        <div className="mt-4">
          <ExerciseVideoPlayer
            key={exerciseId}
            exerciseId={exerciseId}
            name={name}
            hint={hint}
          />
        </div>
        <div className="mt-5">
          <BigButton variant="secondary" size="lg" fullWidth onClick={() => onCloseRef.current()}>
            {t('technique.close')}
          </BigButton>
        </div>
      </div>
    </div>
  )
}
