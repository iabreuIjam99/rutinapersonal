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

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Abandonar sesión',
  cancelLabel = 'Cancelar',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) {
    return null
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 outline-none"
      tabIndex={-1}
      onClick={onCancel}
    >
      <div className="fixed inset-0 bg-black/60" onClick={(event) => event.stopPropagation()} />
      <div
        className="relative z-10 w-full max-w-md bg-ink-900 rounded-2xl border border-ink-700 p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="text-xl font-black">{title}</h2>
        <p className="mt-2 text-ink-400">{description}</p>
        <div className="mt-6 flex gap-3 sm:flex-row sm:justify-end">
          <BigButton
            variant="secondary"
            size="xl"
            onClick={(event) => {
              event.stopPropagation()
              onCancel()
            }}
          >
            {cancelLabel}
          </BigButton>
          <BigButton
            variant="primary"
            size="xl"
            onClick={(event) => {
              event.stopPropagation()
              onConfirm()
            }}
          >
            {confirmLabel}
          </BigButton>
        </div>
      </div>
    </div>
  )
}
