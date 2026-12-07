import { useEffect } from 'react'
import type { ExerciseId } from '../data/routine'
import { ExerciseAnimator } from './ExerciseAnimator'
import { BigButton } from './ui/BigButton'

export interface TechniqueSheetProps {
  open: boolean
  exerciseId: ExerciseId
  name: string
  hint: string
  onClose: () => void
}

export function TechniqueSheet({ open, exerciseId, name, hint, onClose }: TechniqueSheetProps) {
  useEffect(() => {
    if (!open) {
      return
    }
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) {
    return null
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Técnica: ${name}`}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70"
      onClick={onClose}
    >
      <div
        className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-4xl border border-ink-700 bg-ink-900 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="text-lg font-black text-ink-50">{name}</h2>
        <div className="mt-4">
          <ExerciseAnimator key={exerciseId} exerciseId={exerciseId} hint={hint} />
        </div>
        <div className="mt-5">
          <BigButton variant="secondary" size="lg" fullWidth onClick={onClose}>
            Cerrar
          </BigButton>
        </div>
      </div>
    </div>
  )
}
