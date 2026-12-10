import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'

import { MAX_SAVED_WORKOUT_NAME } from '../../data/savedWorkouts'
import { useI18n } from '../../i18n/LocaleProvider'
import type { MessageKey } from '../../i18n/types'
import { BigButton } from '../ui/BigButton'

export type SaveWorkoutError =
  | 'empty-name'
  | 'too-long'
  | 'invalid-exercises'
  | 'max-reached'
  | 'storage-error'

const ERROR_KEYS: Record<SaveWorkoutError, MessageKey> = {
  'empty-name': 'builder.save.error.empty',
  'too-long': 'builder.save.error.long',
  'invalid-exercises': 'builder.save.error.invalid',
  'max-reached': 'builder.save.error.max',
  'storage-error': 'builder.save.error.storage',
}

export interface SaveWorkoutDialogProps {
  open: boolean
  error: SaveWorkoutError | null
  onSave: (name: string) => void
  onClose: () => void
}

const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

export function SaveWorkoutDialog({
  open,
  error,
  onSave,
  onClose,
}: SaveWorkoutDialogProps) {
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [localError, setLocalError] = useState<SaveWorkoutError | null>(null)
  const titleId = useId()
  const bodyId = useId()
  const inputId = useId()
  const panelRef = useRef<HTMLDivElement | null>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    setName('')
    setLocalError(null)
    const panel = panelRef.current
    const input = panel?.querySelector<HTMLInputElement>('input')
    input?.focus()

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab' || panel === null) return
      const items = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      )
      const first = items[0]
      const last = items[items.length - 1]
      if (!first || !last) return
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open])

  if (!open) return null

  const resolvedError = localError ?? error

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const trimmed = name.trim()
    if (trimmed.length === 0) {
      setLocalError('empty-name')
      return
    }
    if (trimmed.length > MAX_SAVED_WORKOUT_NAME) {
      setLocalError('too-long')
      return
    }
    setLocalError(null)
    onSave(trimmed)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/60"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        tabIndex={-1}
        className="relative z-10 w-full max-w-md rounded-2xl border border-ink-700 bg-ink-900 p-6 shadow-xl outline-none"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id={titleId} className="text-xl font-black text-ink-50">
          {t('builder.save.title')}
        </h2>
        <p id={bodyId} className="mt-2 text-sm text-ink-400">
          {t('builder.save.body')}
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="space-y-1">
            <label htmlFor={inputId} className="text-sm font-semibold text-ink-200">
              {t('builder.save.name')}
            </label>
            <input
              id={inputId}
              type="text"
              value={name}
              maxLength={MAX_SAVED_WORKOUT_NAME}
              placeholder={t('builder.save.placeholder')}
              onChange={(event) => {
                setName(event.target.value)
                setLocalError(null)
              }}
              className="min-h-[48px] w-full rounded-2xl border border-ink-700 bg-ink-950 px-3 text-base text-ink-50 placeholder:text-ink-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400"
            />
          </div>

          {resolvedError ? (
            <p role="alert" className="text-sm font-semibold text-ember-400">
              {t(ERROR_KEYS[resolvedError])}
            </p>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row">
            <BigButton type="submit" size="lg" fullWidth>
              {t('builder.save.save')}
            </BigButton>
            <BigButton
              type="button"
              variant="secondary"
              size="lg"
              fullWidth
              onClick={onClose}
            >
              {t('builder.save.cancel')}
            </BigButton>
          </div>
        </form>
      </div>
    </div>
  )
}
