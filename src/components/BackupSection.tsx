import { useRef, useState } from 'react'

import { useI18n } from '../i18n/LocaleProvider'
import type { MessageKey } from '../i18n/types'
import {
  copyBackup,
  exportBackup,
  importBackup,
  parseBackup,
} from '../services/backupService'
import type { BackupPayload } from '../services/backupService'
import { BigButton } from './ui/BigButton'
import { ConfirmDialog } from './ui/ConfirmDialog'

export interface BackupSectionProps {
  onRestored?: () => void
}

interface Feedback {
  kind: 'success' | 'error'
  key: MessageKey
}

export function BackupSection({ onRestored }: BackupSectionProps) {
  const { t } = useI18n()
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [pending, setPending] = useState<BackupPayload | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pasteValue, setPasteValue] = useState('')
  const [busy, setBusy] = useState(false)

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const openConfirm = (payload: BackupPayload): void => {
    setPending(payload)
    setConfirmOpen(true)
  }

  const handleExport = async (): Promise<void> => {
    setFeedback(null)
    setBusy(true)
    try {
      const result = await exportBackup()
      if (result === 'error') {
        setFeedback({ kind: 'error', key: 'backup.shareError' })
      } else if (result !== 'cancelled') {
        setFeedback({ kind: 'success', key: 'backup.exported' })
      }
    } finally {
      setBusy(false)
    }
  }

  const handleCopy = async (): Promise<void> => {
    setFeedback(null)
    setBusy(true)
    try {
      const copied = await copyBackup()
      setFeedback({
        kind: copied ? 'success' : 'error',
        key: copied ? 'backup.copied' : 'backup.copyError',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleFile = async (file: File | undefined): Promise<void> => {
    if (file === undefined) return
    setFeedback(null)
    try {
      const text = await file.text()
      const payload = parseBackup(text)
      if (payload === null) {
        setFeedback({ kind: 'error', key: 'backup.invalid' })
        return
      }
      openConfirm(payload)
    } catch {
      setFeedback({ kind: 'error', key: 'backup.fileError' })
    } finally {
      if (fileInputRef.current !== null) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleReviewPaste = (): void => {
    setFeedback(null)
    if (pasteValue.trim().length === 0) {
      setFeedback({ kind: 'error', key: 'backup.empty' })
      return
    }
    const payload = parseBackup(pasteValue)
    if (payload === null) {
      setFeedback({ kind: 'error', key: 'backup.invalid' })
      return
    }
    openConfirm(payload)
  }

  const handleConfirm = async (): Promise<void> => {
    if (pending === null) return
    setConfirmOpen(false)
    setBusy(true)
    try {
      const result = await importBackup(pending)
      if (result.ok) {
        setFeedback({ kind: 'success', key: 'backup.imported' })
        setPending(null)
        setPasteValue('')
        if (onRestored) {
          onRestored()
        } else {
          window.location.reload()
        }
        return
      }
      setFeedback({
        kind: 'error',
        key:
          result.reason === 'blocked-session'
            ? 'backup.blocked'
            : result.reason === 'invalid'
              ? 'backup.invalid'
              : 'backup.error',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-ink-700 bg-ink-800/50 p-4">
      <div>
        <h2 className="text-lg font-bold text-ink-50">{t('backup.title')}</h2>
        <p className="mt-1 text-sm text-ink-400">{t('backup.body')}</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <BigButton size="lg" fullWidth disabled={busy} onClick={() => void handleExport()}>
          {t('backup.export')}
        </BigButton>
        <BigButton
          variant="secondary"
          size="lg"
          fullWidth
          disabled={busy}
          onClick={() => void handleCopy()}
        >
          {t('backup.copy')}
        </BigButton>
      </div>

      <div className="space-y-3 rounded-2xl border border-ink-700 bg-ink-950/40 p-3">
        <p className="text-sm font-bold text-ink-100">{t('backup.import')}</p>

        <div>
          <input
            ref={fileInputRef}
            id="backup-file"
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => void handleFile(event.target.files?.[0])}
          />
          <label
            htmlFor="backup-file"
            className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-2xl border border-ink-700 bg-ink-800 px-4 text-sm font-bold text-ink-100 transition-colors hover:border-ink-600 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ember-400 motion-reduce:transition-none"
          >
            {t('backup.file')}
          </label>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="backup-paste"
            className="text-sm font-semibold text-ink-200"
          >
            {t('backup.pasteLabel')}
          </label>
          <textarea
            id="backup-paste"
            value={pasteValue}
            onChange={(event) => setPasteValue(event.target.value)}
            placeholder={t('backup.pastePlaceholder')}
            rows={4}
            className="w-full rounded-2xl border border-ink-700 bg-ink-950 px-3 py-2 text-sm text-ink-50 placeholder:text-ink-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400"
          />
        </div>

        <BigButton
          variant="secondary"
          size="lg"
          fullWidth
          disabled={busy}
          onClick={handleReviewPaste}
        >
          {t('backup.review')}
        </BigButton>
      </div>

      {feedback !== null ? (
        <p
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          className={
            feedback.kind === 'error'
              ? 'text-sm font-semibold text-ember-400'
              : 'text-sm font-semibold text-mint-500'
          }
        >
          {t(feedback.key)}
        </p>
      ) : null}

      <ConfirmDialog
        open={confirmOpen}
        title={t('backup.confirm.title')}
        description={t('backup.confirm.body')}
        confirmLabel={t('backup.confirm.confirm')}
        cancelLabel={t('backup.confirm.cancel')}
        onConfirm={() => void handleConfirm()}
        onCancel={() => {
          setConfirmOpen(false)
          setPending(null)
        }}
      />
    </section>
  )
}
