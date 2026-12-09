import { REST_PRESETS } from '../engine/rest'
import { useI18n } from '../i18n/LocaleProvider'

export interface RestTimePickerProps {
  value: number | null
  onChange: (seconds: number | null) => void
}

const optionClass = (active: boolean): string =>
  [
    'inline-flex min-h-[56px] items-center justify-center rounded-2xl border px-3 text-sm font-bold',
    'transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400',
    'motion-reduce:transition-none',
    active
      ? 'border-ember-400 bg-ember-500 text-ink-950'
      : 'border-ink-700 bg-ink-900 text-ink-300 hover:border-ink-600',
  ].join(' ')

export function RestTimePicker({ value, onChange }: RestTimePickerProps) {
  const { t } = useI18n()

  return (
    <div
      role="group"
      aria-label={t('restPreference.aria')}
      className="grid grid-cols-2 gap-2 sm:grid-cols-4"
    >
      <button
        type="button"
        aria-pressed={value === null}
        onClick={() => onChange(null)}
        className={optionClass(value === null)}
      >
        {t('restPreference.auto')}
      </button>
      {REST_PRESETS.map((seconds) => (
        <button
          key={seconds}
          type="button"
          aria-pressed={value === seconds}
          onClick={() => onChange(seconds)}
          className={optionClass(value === seconds)}
        >
          {t('restPreference.seconds', { seconds })}
        </button>
      ))}
    </div>
  )
}
