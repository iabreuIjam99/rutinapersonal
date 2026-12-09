import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { BigButton } from './ui/BigButton'
import type { HeightInput, UserProfile, WeightInput, WeightUnit } from '../data/userProfile'
import { isValidUserProfile } from '../data/userProfile'
import { calculateBmi, getBmiCategory, recommendImpactLevel } from '../engine/bmi'
import { useI18n } from '../i18n/LocaleProvider'

type Translate = ReturnType<typeof useI18n>['t']

export interface ProfileFormProps {
  initialProfile?: UserProfile | null
  submitLabel: string
  onSubmit: (profile: UserProfile) => void
  onCancel?: () => void
  compact?: boolean
}

type HeightUnit = 'cm' | 'ft'

interface FormState {
  firstName: string
  lastName: string
  age: string
  weightValue: string
  weightUnit: WeightUnit
  heightUnit: HeightUnit
  heightCm: string
  heightFeet: string
  heightInches: string
}

interface FieldErrors {
  firstName?: string
  lastName?: string
  age?: string
  weight?: string
  height?: string
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function toNumber(value: string): number {
  const normalized = value.replace(',', '.').trim()
  if (normalized === '') return NaN
  return Number(normalized)
}

function initialState(profile?: UserProfile | null): FormState {
  if (!profile) {
    return {
      firstName: '',
      lastName: '',
      age: '',
      weightValue: '',
      weightUnit: 'kg',
      heightUnit: 'cm',
      heightCm: '',
      heightFeet: '',
      heightInches: '',
    }
  }
  return {
    firstName: profile.firstName,
    lastName: profile.lastName,
    age: String(profile.age),
    weightValue: String(profile.weight.value),
    weightUnit: profile.weight.unit,
    heightUnit: profile.height.unit,
    heightCm: profile.height.unit === 'cm' ? String(profile.height.cm) : '',
    heightFeet: profile.height.unit === 'ft' ? String(profile.height.feet) : '',
    heightInches: profile.height.unit === 'ft' ? String(profile.height.inches) : '',
  }
}

function buildProfile(state: FormState): UserProfile | null {
  const age = toNumber(state.age)
  const weightValue = toNumber(state.weightValue)
  const weight: WeightInput = { value: weightValue, unit: state.weightUnit }
  let height: HeightInput
  if (state.heightUnit === 'cm') {
    height = { unit: 'cm', cm: toNumber(state.heightCm) }
  } else {
    height = {
      unit: 'ft',
      feet: toNumber(state.heightFeet),
      inches: toNumber(state.heightInches),
    }
  }
  const profile: UserProfile = {
    firstName: state.firstName.trim(),
    lastName: state.lastName.trim(),
    age,
    weight,
    height,
  }
  return isValidUserProfile(profile) ? profile : null
}

function validate(state: FormState, t: Translate): FieldErrors {
  const errors: FieldErrors = {}
  if (state.firstName.trim() === '') errors.firstName = t('profileForm.error.firstName')
  if (state.lastName.trim() === '') errors.lastName = t('profileForm.error.lastName')
  const age = toNumber(state.age)
  if (!Number.isInteger(age) || age <= 0) errors.age = t('profileForm.error.age')
  const weight = toNumber(state.weightValue)
  if (!Number.isFinite(weight) || weight <= 0) errors.weight = t('profileForm.error.weight')
  if (state.heightUnit === 'cm') {
    const cm = toNumber(state.heightCm)
    if (!Number.isFinite(cm) || cm <= 0) errors.height = t('profileForm.error.heightCm')
  } else {
    const feet = toNumber(state.heightFeet)
    const inches = toNumber(state.heightInches)
    if (!Number.isFinite(feet) || !Number.isFinite(inches) || feet < 0 || inches < 0 || inches >= 12 || feet + inches <= 0) {
      errors.height = t('profileForm.error.heightFt')
    }
  }
  return errors
}

const inputClass =
  'min-h-[48px] w-full rounded-2xl border border-ink-700 bg-ink-950 px-3 text-base text-ink-50 placeholder:text-ink-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400'
const labelClass = 'text-sm font-semibold text-ink-200'
const toggleBase =
  'min-h-[48px] min-w-[56px] rounded-2xl border px-3 text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400 motion-reduce:transition-none'

function ToggleButton({
  pressed,
  label,
  onClick,
}: {
  pressed: boolean
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={[
        toggleBase,
        pressed
          ? 'border-ember-400 bg-ember-500/15 text-ember-400'
          : 'border-ink-700 bg-ink-900 text-ink-300 hover:border-ink-600',
      ].join(' ')}
    >
      {label}
    </button>
  )
}

export function ProfileForm({
  initialProfile,
  submitLabel,
  onSubmit,
  onCancel,
  compact = false,
}: ProfileFormProps) {
  const { t, dict } = useI18n()
  const [state, setState] = useState<FormState>(() => initialState(initialProfile))
  const [touched, setTouched] = useState(false)
  const errors: FieldErrors = touched ? validate(state, t) : {}

  const preview = useMemo(() => {
    const profile = buildProfile(state)
    if (!profile) return null
    const bmi = calculateBmi(profile)
    if (!Number.isFinite(bmi)) return null
    const category = getBmiCategory(bmi)
    const impact = recommendImpactLevel(bmi, profile.age)
    return { bmi, category, impact }
  }, [state])

  const update = (patch: Partial<FormState>) => {
    setState((current) => ({ ...current, ...patch }))
  }

  const changeWeightUnit = (unit: WeightUnit) => {
    if (unit === state.weightUnit) return
    const value = toNumber(state.weightValue)
    const converted = Number.isFinite(value) && value > 0
      ? round1(unit === 'kg' ? value * 0.45359237 : value / 0.45359237)
      : NaN
    update({
      weightUnit: unit,
      weightValue: Number.isFinite(converted) ? String(converted) : state.weightValue,
    })
  }

  const changeHeightUnit = (unit: HeightUnit) => {
    if (unit === state.heightUnit) return
    if (unit === 'ft') {
      const cm = toNumber(state.heightCm)
      if (Number.isFinite(cm) && cm > 0) {
        const totalInches = cm / 2.54
        const feet = Math.floor(totalInches / 12)
        const inches = round1(totalInches - feet * 12)
        // handle 12.0 edge from rounding
        const safeFeet = inches >= 12 ? feet + 1 : feet
        const safeInches = inches >= 12 ? 0 : inches
        update({ heightUnit: 'ft', heightFeet: String(safeFeet), heightInches: String(safeInches) })
      } else {
        update({ heightUnit: 'ft' })
      }
    } else {
      const feet = toNumber(state.heightFeet)
      const inches = toNumber(state.heightInches)
      if (Number.isFinite(feet) && Number.isFinite(inches) && feet >= 0 && inches >= 0 && feet + inches > 0) {
        const cm = round1((feet * 12 + inches) * 2.54)
        update({ heightUnit: 'cm', heightCm: String(cm) })
      } else {
        update({ heightUnit: 'cm' })
      }
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setTouched(true)
    if (Object.keys(validate(state, t)).length > 0) return
    const profile = buildProfile(state)
    if (!profile) return
    onSubmit(profile)
  }

  const gap = compact ? 'gap-3' : 'gap-4'

  return (
    <form onSubmit={handleSubmit} className={`flex flex-col ${gap}`} noValidate>
      <div className={compact ? 'grid gap-3 sm:grid-cols-2' : 'grid gap-4 sm:grid-cols-2'}>
        <div className="space-y-1">
          <label htmlFor="profile-first-name" className={labelClass}>{t('profileForm.firstName')}</label>
          <input
            id="profile-first-name"
            name="firstName"
            autoComplete="given-name"
            value={state.firstName}
            onChange={(e) => update({ firstName: e.target.value })}
            className={inputClass}
            aria-invalid={errors.firstName ? true : undefined}
            aria-describedby={errors.firstName ? 'profile-first-name-error' : undefined}
          />
          {errors.firstName ? <p id="profile-first-name-error" role="alert" className="text-xs text-ember-400">{errors.firstName}</p> : null}
        </div>
        <div className="space-y-1">
          <label htmlFor="profile-last-name" className={labelClass}>{t('profileForm.lastName')}</label>
          <input
            id="profile-last-name"
            name="lastName"
            autoComplete="family-name"
            value={state.lastName}
            onChange={(e) => update({ lastName: e.target.value })}
            className={inputClass}
            aria-invalid={errors.lastName ? true : undefined}
            aria-describedby={errors.lastName ? 'profile-last-name-error' : undefined}
          />
          {errors.lastName ? <p id="profile-last-name-error" role="alert" className="text-xs text-ember-400">{errors.lastName}</p> : null}
        </div>
      </div>

      <div className="space-y-1">
        <label htmlFor="profile-age" className={labelClass}>{t('profileForm.age')}</label>
        <input
          id="profile-age"
          name="age"
          inputMode="numeric"
          type="number"
          min={1}
          step={1}
          value={state.age}
          onChange={(e) => update({ age: e.target.value })}
          className={inputClass}
          aria-invalid={errors.age ? true : undefined}
          aria-describedby={errors.age ? 'profile-age-error' : undefined}
        />
        {errors.age ? <p id="profile-age-error" role="alert" className="text-xs text-ember-400">{errors.age}</p> : null}
      </div>

      <div className="space-y-2">
        <div className="flex items-end justify-between gap-3">
          <label htmlFor="profile-weight" className={labelClass}>{t('profileForm.weight')}</label>
          <div className="flex gap-2" role="group" aria-label={t('profileForm.weightUnitAria')}>
            <ToggleButton pressed={state.weightUnit === 'lb'} label="lb" onClick={() => changeWeightUnit('lb')} />
            <ToggleButton pressed={state.weightUnit === 'kg'} label="kg" onClick={() => changeWeightUnit('kg')} />
          </div>
        </div>
        <input
          id="profile-weight"
          name="weight"
          inputMode="decimal"
          type="number"
          min={0}
          step="0.1"
          value={state.weightValue}
          onChange={(e) => update({ weightValue: e.target.value })}
          className={inputClass}
          aria-invalid={errors.weight ? true : undefined}
          aria-describedby={errors.weight ? 'profile-weight-error' : undefined}
        />
        {errors.weight ? <p id="profile-weight-error" role="alert" className="text-xs text-ember-400">{errors.weight}</p> : null}
      </div>

      <div className="space-y-2">
        <div className="flex items-end justify-between gap-3">
          <span className={labelClass}>{t('profileForm.height')}</span>
          <div className="flex gap-2" role="group" aria-label={t('profileForm.heightUnitAria')}>
            <ToggleButton pressed={state.heightUnit === 'cm'} label="cm" onClick={() => changeHeightUnit('cm')} />
            <ToggleButton pressed={state.heightUnit === 'ft'} label={t('profileForm.heightUnit.imperial')} onClick={() => changeHeightUnit('ft')} />
          </div>
        </div>
        {state.heightUnit === 'cm' ? (
          <div className="space-y-1">
            <label htmlFor="profile-height-cm" className="sr-only">{t('profileForm.heightCmSr')}</label>
            <input
              id="profile-height-cm"
              name="heightCm"
              inputMode="decimal"
              type="number"
              min={0}
              step="0.1"
              value={state.heightCm}
              onChange={(e) => update({ heightCm: e.target.value })}
              className={inputClass}
              aria-invalid={errors.height ? true : undefined}
              aria-describedby={errors.height ? 'profile-height-error' : undefined}
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="profile-height-feet" className="text-xs text-ink-400">{t('profileForm.feet')}</label>
              <input
                id="profile-height-feet"
                name="heightFeet"
                inputMode="numeric"
                type="number"
                min={0}
                step={1}
                value={state.heightFeet}
                onChange={(e) => update({ heightFeet: e.target.value })}
                className={inputClass}
                aria-invalid={errors.height ? true : undefined}
                aria-describedby={errors.height ? 'profile-height-error' : undefined}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="profile-height-inches" className="text-xs text-ink-400">{t('profileForm.inches')}</label>
              <input
                id="profile-height-inches"
                name="heightInches"
                inputMode="decimal"
                type="number"
                min={0}
                step="0.1"
                value={state.heightInches}
                onChange={(e) => update({ heightInches: e.target.value })}
                className={inputClass}
                aria-invalid={errors.height ? true : undefined}
                aria-describedby={errors.height ? 'profile-height-error' : undefined}
              />
            </div>
          </div>
        )}
        {errors.height ? <p id="profile-height-error" role="alert" className="text-xs text-ember-400">{errors.height}</p> : null}
      </div>

      {preview ? (
        <p className="rounded-2xl border border-ink-700 bg-ink-950/60 px-3 py-2 text-sm text-ink-300">
          {t('profileForm.preview', {
            bmi: preview.bmi.toFixed(1),
            category: dict.bmi[preview.category],
            impact: dict.impact[preview.impact],
          })}
        </p>
      ) : null}

      <div className={`flex flex-col gap-3 ${compact ? '' : 'sm:flex-row'}`}>
        <BigButton type="submit" variant="primary" size={compact ? 'lg' : 'xl'} fullWidth>
          {submitLabel}
        </BigButton>
        {onCancel ? (
          <BigButton type="button" variant="secondary" size={compact ? 'lg' : 'xl'} fullWidth onClick={onCancel}>
            {t('profileForm.cancel')}
          </BigButton>
        ) : null}
      </div>
    </form>
  )
}
