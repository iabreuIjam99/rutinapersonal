import { useState } from 'react'
import type { FormEvent } from 'react'

import type { UserProfile, WeightUnit } from '../../data/userProfile'
import type { WeightEntry } from '../../data/weightHistory'
import { KG_PER_LB, calculateBmi } from '../../engine/bmi'
import { useI18n } from '../../i18n/LocaleProvider'
import { BigButton } from '../ui/BigButton'
import { WeightChart } from './WeightChart'
import type { WeightMetric } from './WeightChart'

export interface WeightHistorySectionProps {
  entries: readonly WeightEntry[]
  profile: UserProfile | null
  onRecord: (weightKg: number, bmi: number | null) => void
}

function toNumber(value: string): number {
  const normalized = value.replace(',', '.').trim()
  if (normalized === '') return NaN
  return Number(normalized)
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function unitFor(profile: UserProfile | null): WeightUnit {
  return profile?.weight.unit ?? 'kg'
}

function bmiForWeight(profile: UserProfile | null, weightKg: number): number | null {
  if (profile === null) return null
  const bmi = calculateBmi({
    ...profile,
    weight: { value: weightKg, unit: 'kg' },
  })
  return Number.isFinite(bmi) && bmi > 0 ? round1(bmi) : null
}

const toggleClass = (active: boolean): string =>
  [
    'min-h-[48px] min-w-[72px] rounded-2xl border px-3 text-sm font-bold transition-colors',
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400',
    'motion-reduce:transition-none disabled:opacity-40',
    active
      ? 'border-ember-400 bg-ember-500/15 text-ember-400'
      : 'border-ink-700 bg-ink-900 text-ink-300 hover:border-ink-600',
  ].join(' ')

export function WeightHistorySection({
  entries,
  profile,
  onRecord,
}: WeightHistorySectionProps) {
  const { t } = useI18n()
  const unit = unitFor(profile)
  const [metric, setMetric] = useState<WeightMetric>('weight')
  const [formOpen, setFormOpen] = useState(false)
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)
  const [saved, setSaved] = useState(false)

  const hasBmi = entries.some((entry) => entry.bmi !== null)
  const effectiveMetric: WeightMetric = metric === 'bmi' && !hasBmi ? 'weight' : metric

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    setSaved(false)
    const parsed = toNumber(value)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError(true)
      return
    }
    setError(false)
    const weightKg = unit === 'kg' ? parsed : parsed * KG_PER_LB
    onRecord(weightKg, bmiForWeight(profile, weightKg))
    setValue('')
    setFormOpen(false)
    setSaved(true)
  }

  return (
    <section className="space-y-3 rounded-xl border border-ink-700 bg-ink-800/50 p-4">
      <div>
        <h2 className="text-lg font-bold text-ink-50">{t('weight.title')}</h2>
        <p className="mt-1 text-sm text-ink-400">{t('weight.body')}</p>
      </div>

      {profile === null ? (
        <p className="text-xs text-ink-400">{t('weight.profileHint')}</p>
      ) : null}

      {formOpen ? (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1">
            <label htmlFor="weight-today" className="text-sm font-semibold text-ink-200">
              {t('weight.inputLabel', { unit })}
            </label>
            <input
              id="weight-today"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.1"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              aria-invalid={error ? true : undefined}
              className="min-h-[48px] w-full rounded-2xl border border-ink-700 bg-ink-950 px-3 text-base text-ink-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400"
            />
          </div>
          <div className="flex gap-2">
            <BigButton type="submit" size="lg">
              {t('weight.save')}
            </BigButton>
            <BigButton
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => {
                setFormOpen(false)
                setError(false)
              }}
            >
              {t('weight.cancel')}
            </BigButton>
          </div>
        </form>
      ) : (
        <BigButton
          size="lg"
          fullWidth
          onClick={() => {
            setSaved(false)
            setFormOpen(true)
          }}
        >
          {t('weight.register')}
        </BigButton>
      )}

      {error ? (
        <p role="alert" className="text-sm font-semibold text-ember-400">
          {t('weight.invalid')}
        </p>
      ) : null}
      {saved ? (
        <p role="status" className="text-sm font-semibold text-mint-500">
          {t('weight.saved')}
        </p>
      ) : null}

      {entries.length > 0 ? (
        <div
          role="group"
          aria-label={t('weight.metricAria')}
          className="flex gap-2"
        >
          <button
            type="button"
            aria-pressed={effectiveMetric === 'weight'}
            onClick={() => setMetric('weight')}
            className={toggleClass(effectiveMetric === 'weight')}
          >
            {t('weight.weight')}
          </button>
          <button
            type="button"
            aria-pressed={effectiveMetric === 'bmi'}
            disabled={!hasBmi}
            onClick={() => setMetric('bmi')}
            className={toggleClass(effectiveMetric === 'bmi')}
          >
            {t('weight.bmi')}
          </button>
        </div>
      ) : null}

      <WeightChart entries={entries} metric={effectiveMetric} unit={unit} />

      {entries.length > 0 && !hasBmi ? (
        <p className="text-xs text-ink-400">{t('weight.noBmi')}</p>
      ) : null}
    </section>
  )
}
