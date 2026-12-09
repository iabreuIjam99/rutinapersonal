import { useEffect, useId, useRef } from 'react'
import { useI18n } from '../../i18n/LocaleProvider'
import { BigButton } from './BigButton'

export interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useI18n()
  const resolvedConfirmLabel = confirmLabel ?? t('dialog.confirmDefault')
  const resolvedCancelLabel = cancelLabel ?? t('dialog.cancelDefault')
  const titleId = useId()
  const descriptionId = useId()
  const panelRef = useRef<HTMLDivElement | null>(null)
  const onCancelRef = useRef(onCancel)
  onCancelRef.current = onCancel

  useEffect(() => {
    if (!open) {
      return
    }

    const panel = panelRef.current
    const focusables = (): HTMLElement[] =>
      panel === null
        ? []
        : Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))

    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    focusables()[0]?.focus()

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCancelRef.current()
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60" onClick={onCancel} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        className="relative z-10 w-full max-w-md rounded-2xl border border-ink-700 bg-ink-900 p-6 shadow-xl outline-none"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id={titleId} className="text-xl font-black">
          {title}
        </h2>
        <p id={descriptionId} className="mt-2 text-ink-400">
          {description}
        </p>
        <div className="mt-6 flex gap-3 sm:flex-row sm:justify-end">
          <BigButton
            variant="secondary"
            size="xl"
            onClick={(event) => {
              event.stopPropagation()
              onCancel()
            }}
          >
            {resolvedCancelLabel}
          </BigButton>
          <BigButton
            variant="primary"
            size="xl"
            onClick={(event) => {
              event.stopPropagation()
              onConfirm()
            }}
          >
            {resolvedConfirmLabel}
          </BigButton>
        </div>
      </div>
    </div>
  )
}
