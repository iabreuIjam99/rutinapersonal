import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Shuffle, Trash2 } from 'lucide-react'
import type {
  EquipmentId,
  ExerciseDefinition,
  ExerciseId,
  ImpactLevel,
  MuscleId,
  Phase,
} from '../../data/routine'
import { FULL_BODY_MUSCLES } from '../../data/routine'
import { useI18n } from '../../i18n/LocaleProvider'
import type { MessageKey } from '../../i18n/types'
import { formatTarget } from '../../engine/format'
import {
  filterCompatibleExercises,
  generateWorkout,
  moveExercise,
  recalculatePlanForImpact,
  replacementOptions,
  toggleFullBody,
} from '../../engine/workoutBuilder'
import {
  loadEquipmentSelection,
  saveEquipmentSelection,
} from '../../services/equipmentPreferences'
import { loadRestSeconds } from '../../services/restPreferences'
import { addSavedWorkout } from '../../data/savedWorkouts'
import { ExerciseAnimator } from '../ExerciseAnimator'
import { TechniqueSheet } from '../TechniqueSheet'
import { BigButton } from '../ui/BigButton'
import { SaveWorkoutDialog } from './SaveWorkoutDialog'
import type { SaveWorkoutError } from './SaveWorkoutDialog'
import { EquipmentPicker } from './EquipmentPicker'
import { MuscleSelector } from './MuscleSelector'

export interface WorkoutBuilderProps {
  catalog: readonly ExerciseDefinition[]
  phase: Phase
  onStart: (exerciseIds: readonly ExerciseId[]) => Promise<void>
  onSavedWorkout?: () => void
  disabled?: boolean
  recommendedImpact?: ImpactLevel
}

type Step = 1 | 2 | 3

const MIN_EXERCISES = 3
const MAX_EXERCISES = 10

const STEPS: readonly { value: Step; labelKey: MessageKey }[] = [
  { value: 1, labelKey: 'builder.step.equipment' },
  { value: 2, labelKey: 'builder.step.muscles' },
  { value: 3, labelKey: 'builder.step.exercises' },
]

const secondaryControlClass = [
  'inline-flex min-h-[48px] min-w-[48px] items-center justify-center gap-1.5 rounded-2xl',
  'border border-ink-700 bg-ink-800 px-3 text-sm font-semibold text-ink-200',
  'transition-colors hover:border-ink-600 hover:bg-ink-700',
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400',
  'disabled:opacity-40 motion-reduce:transition-none',
].join(' ')

const selectClass = [
  'min-h-[48px] w-full rounded-2xl border border-ink-700 bg-ink-900 px-3 text-sm font-semibold text-ink-50',
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400',
  'disabled:opacity-40',
].join(' ')

function canContinue(step: Step, equipmentCount: number, muscleCount: number): boolean {
  if (step === 1) return equipmentCount > 0
  if (step === 2) return muscleCount > 0
  return true
}

const IMPACT_OPTIONS: readonly ImpactLevel[] = ['low', 'moderate', 'high']

export function WorkoutBuilder({
  catalog,
  phase,
  onStart,
  onSavedWorkout,
  disabled = false,
  recommendedImpact = 'high',
}: WorkoutBuilderProps) {
  const { t, dict } = useI18n()
  const [step, setStep] = useState<Step>(1)
  const [equipment, setEquipment] = useState<readonly EquipmentId[]>(() =>
    loadEquipmentSelection(),
  )
  const [muscles, setMuscles] = useState<readonly MuscleId[]>([])
  const [plan, setPlan] = useState<readonly ExerciseId[]>([])
  const [insufficientCount, setInsufficientCount] = useState<number | null>(null)
  const [impactLevel, setImpactLevel] = useState<ImpactLevel>(recommendedImpact)
  const [effectiveRestSeconds] = useState(
    () => loadRestSeconds() ?? phase.restSeconds,
  )
  const [impactWarning, setImpactWarning] = useState<{
    count: number
    impactLevel: ImpactLevel
  } | null>(null)
  const [sheetExerciseId, setSheetExerciseId] = useState<ExerciseId | null>(null)
  const [starting, setStarting] = useState(false)
  const [saveOpen, setSaveOpen] = useState(false)
  const [saveError, setSaveError] = useState<SaveWorkoutError | null>(null)
  const [saveNotice, setSaveNotice] = useState(false)
  const lastRecommendedImpact = useRef(recommendedImpact)

  const insufficientMessage = (
    count: number,
    impactLevel: ImpactLevel,
  ): string =>
    t(count === 1 ? 'builder.insufficient.one' : 'builder.insufficient.other', {
      impact: dict.impact[impactLevel].toLowerCase(),
      count,
    })

  useEffect(() => {
    if (lastRecommendedImpact.current === recommendedImpact) return
    lastRecommendedImpact.current = recommendedImpact
    if (plan.length === 0) {
      setImpactLevel(recommendedImpact)
      return
    }

    const result = recalculatePlanForImpact(
      catalog,
      plan,
      equipment,
      muscles,
      recommendedImpact,
    )
    if (result.status === 'ready') {
      setImpactLevel(recommendedImpact)
      setPlan(result.exerciseIds)
      setImpactWarning(null)
    } else {
      setImpactWarning({
        count: result.availableIds.length,
        impactLevel: recommendedImpact,
      })
    }
  }, [catalog, equipment, muscles, plan, recommendedImpact])

  const catalogById = useMemo(
    () => new Map(catalog.map((exercise) => [exercise.id, exercise])),
    [catalog],
  )

  const compatibleExercises = useMemo(
    () => filterCompatibleExercises(catalog, equipment, muscles, impactLevel),
    [catalog, equipment, muscles, impactLevel],
  )

  const fullBodySelected =
    muscles.length === FULL_BODY_MUSCLES.length &&
    FULL_BODY_MUSCLES.every((muscle) => muscles.includes(muscle))

  const unusedExercises = compatibleExercises.filter(
    (exercise) => !plan.includes(exercise.id),
  )

  const sheetExercise =
    sheetExerciseId === null ? undefined : catalogById.get(sheetExerciseId)

  const handleEquipmentToggle = (id: EquipmentId): void => {
    const next = equipment.includes(id)
      ? equipment.filter((item) => item !== id)
      : [...equipment, id]
    setEquipment(next)
    saveEquipmentSelection(next)
    setInsufficientCount(null)
  }

  const handleMuscleToggle = (id: MuscleId): void => {
    setMuscles((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
    setInsufficientCount(null)
  }

  const handleFullBody = (): void => {
    setMuscles((current) => toggleFullBody(current))
    setInsufficientCount(null)
  }

  const handleBack = (): void => {
    setInsufficientCount(null)
    setStep((current) => (current === 3 ? 2 : 1))
  }

  const handleContinue = (): void => {
    if (!canContinue(step, equipment.length, muscles.length)) return
    setInsufficientCount(null)
    setImpactWarning(null)

    if (step === 1) {
      setStep(2)
      return
    }

    if (step === 2) {
      const result = generateWorkout(catalog, equipment, muscles, Math.random, impactLevel)
      if (result.status === 'insufficient') {
        setInsufficientCount(result.availableIds.length)
        return
      }
      setPlan(result.exerciseIds)
      setStep(3)
    }
  }

  const handleImpactChange = (next: ImpactLevel): void => {
    if (next === impactLevel) return
    const result = recalculatePlanForImpact(catalog, plan, equipment, muscles, next)
    if (result.status === 'insufficient') {
      setImpactWarning({ count: result.availableIds.length, impactLevel: next })
      return
    }
    setPlan(result.exerciseIds)
    setImpactLevel(next)
    setImpactWarning(null)
  }

  const handleRemove = (index: number): void => {
    setPlan((current) => {
      if (current.length <= MIN_EXERCISES) return current
      return current.filter((_, itemIndex) => itemIndex !== index)
    })
  }

  const handleMove = (index: number, direction: -1 | 1): void => {
    setPlan((current) => moveExercise(current, index, direction))
  }

  const handleReplace = (index: number, nextId: ExerciseId): void => {
    const currentId = plan[index]
    if (currentId === undefined) return
    const options = replacementOptions(catalog, currentId, plan, equipment, muscles, impactLevel)
    if (!options.includes(nextId)) return
    setPlan((current) =>
      current.map((id, itemIndex) => (itemIndex === index ? nextId : id)),
    )
  }

  const handleAdd = (nextId: ExerciseId): void => {
    if (plan.length >= MAX_EXERCISES || plan.includes(nextId)) return
    if (!compatibleExercises.some((exercise) => exercise.id === nextId)) return
    setPlan((current) => [...current, nextId])
  }

  const handleStart = async (): Promise<void> => {
    if (disabled || starting || plan.length === 0) return
    setStarting(true)
    try {
      await onStart(plan)
    } finally {
      setStarting(false)
    }
  }

  const handleSaveWorkout = (name: string): void => {
    const result = addSavedWorkout(name, plan)
    if (!result.ok) {
      setSaveError(result.reason)
      return
    }
    setSaveError(null)
    setSaveOpen(false)
    setSaveNotice(true)
    onSavedWorkout?.()
  }

  const startDisabled = disabled || starting || plan.length === 0

  return (
    <section
      aria-label={t('builder.aria')}
      className="rounded-4xl border border-ink-700 bg-ink-900 p-4 sm:p-5"
    >
      <nav aria-label={t('builder.progressAria')}>
        <ol className="flex flex-wrap items-center gap-x-1 gap-y-2 text-xs font-semibold sm:text-sm">
          {STEPS.map((item) => {
            const active = step === item.value
            const done = step > item.value
            return (
              <li key={item.value} className="flex items-center gap-1">
                {item.value > 1 ? (
                  <span aria-hidden="true" className="px-0.5 text-ink-600">
                    →
                  </span>
                ) : null}
                <span
                  aria-current={active ? 'step' : undefined}
                  className={[
                    'rounded-full border px-2.5 py-1 transition-colors motion-reduce:transition-none',
                    active
                      ? 'border-ember-400 bg-ember-500/15 text-ember-400'
                      : done
                        ? 'border-mint-500/40 bg-mint-500/10 text-mint-500'
                        : 'border-ink-700 bg-ink-900 text-ink-400',
                  ].join(' ')}
                >
                  {item.value} {t(item.labelKey)}
                </span>
              </li>
            )
          })}
        </ol>
      </nav>

      {step === 1 ? (
        <div className="mt-5 space-y-4">
          <div>
            <h2 className="text-lg font-black text-ink-50">
              {t('builder.equipment.title')}
            </h2>
            <p className="mt-1 text-sm text-ink-400">
              {t('builder.equipment.body')}
            </p>
          </div>

          <EquipmentPicker
            selectedEquipment={equipment}
            onToggle={handleEquipmentToggle}
          />

          {equipment.length === 0 ? (
            <p className="text-sm font-semibold text-ember-400" role="status">
              {t('builder.equipment.required')}
            </p>
          ) : null}
        </div>
      ) : null}

      {step === 2 ? (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-ink-50">
                {t('builder.muscles.title')}
              </h2>
              <p className="mt-1 text-sm text-ink-400">
                {t('builder.muscles.body')}
              </p>
            </div>
            <button
              type="button"
              aria-pressed={fullBodySelected}
              onClick={handleFullBody}
              className={[
                'inline-flex min-h-[56px] items-center justify-center rounded-2xl border px-4 text-base font-black',
                'transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400',
                'motion-reduce:transition-none',
                fullBodySelected
                  ? 'border-ember-400 bg-ember-500 text-ink-950'
                  : 'border-ember-500/60 bg-ember-500/15 text-ember-400 hover:bg-ember-500/25',
              ].join(' ')}
            >
              {t('builder.muscles.fullBody')}
            </button>
          </div>

          <MuscleSelector selectedMuscles={muscles} onToggle={handleMuscleToggle} />

          {muscles.length === 0 ? (
            <p className="text-sm font-semibold text-ember-400" role="status">
              {t('builder.muscles.required')}
            </p>
          ) : null}

          {insufficientCount !== null ? (
            <p
              role="alert"
              className="rounded-2xl border border-ember-500/40 bg-ember-500/10 p-3 text-sm font-semibold text-ember-400"
            >
              {insufficientMessage(insufficientCount, impactLevel)}
            </p>
          ) : null}
        </div>
      ) : null}

      {step === 3 ? (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-black text-ink-50">
                {t('builder.exercises.title')}
              </h2>
              <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm text-ink-400">
                <span>{dict.phases[phase.id].label}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {t('builder.exercises.rest', { seconds: effectiveRestSeconds })}
                </span>
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-ink-700 bg-ink-800 px-3 py-1 text-xs font-semibold text-ink-200">
              {t('builder.exercises.count', {
                count: plan.length,
                max: MAX_EXERCISES,
              })}
            </span>
          </div>

          <div className="space-y-2 rounded-2xl border border-ink-700 bg-ink-950/40 p-3">
            <p className="text-sm font-semibold text-ink-200">
              {t('builder.impact.title')}
            </p>
            <div
              role="group"
              aria-label={t('builder.impact.title')}
              className="grid grid-cols-1 gap-2 sm:grid-cols-3"
            >
              {IMPACT_OPTIONS.map((option) => {
                const pressed = option === impactLevel
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => handleImpactChange(option)}
                    className={[
                      'min-h-[56px] rounded-2xl border px-3 text-sm font-bold transition-colors',
                      'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400',
                      'motion-reduce:transition-none',
                      pressed
                        ? 'border-ember-400 bg-ember-500/15 text-ember-400'
                        : 'border-ink-700 bg-ink-900 text-ink-300 hover:border-ink-600',
                    ].join(' ')}
                  >
                    {dict.impact[option]}
                  </button>
                )
              })}
            </div>
            <p className="text-xs text-ink-400">
              {t('builder.impact.recommended', {
                impact: dict.impact[recommendedImpact],
              })}
            </p>
            {impactWarning ? (
              <p role="alert" className="text-sm font-semibold text-ember-400">
                {insufficientMessage(
                  impactWarning.count,
                  impactWarning.impactLevel,
                )}
              </p>
            ) : null}
          </div>

          <ol aria-label={t('builder.exerciseListAria')} className="space-y-3">
            {plan.map((exerciseId, index) => {
              const exercise = catalogById.get(exerciseId)
              if (!exercise) return null

              const target = exercise.targetsByPhase[phase.id]
              const options = replacementOptions(
                catalog,
                exerciseId,
                plan,
                equipment,
                muscles,
                impactLevel,
              )

              return (
                <li
                  key={exerciseId}
                  className="rounded-3xl border border-ink-700 bg-ink-950/60 p-3"
                >
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink-800 text-xs font-black text-ink-200"
                    >
                      {index + 1}
                    </span>

                    <button
                      type="button"
                      aria-label={t('builder.viewTechnique', {
                        name: exercise.name,
                      })}
                      onClick={() => setSheetExerciseId(exercise.id)}
                      className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-ink-700 bg-ink-900 p-1 transition-colors hover:border-ink-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400 motion-reduce:transition-none"
                    >
                      <ExerciseAnimator
                        exerciseId={exercise.id}
                        hint={exercise.hint}
                        compact
                        className="h-full w-full"
                      />
                    </button>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-snug font-semibold text-ink-50">
                        {exercise.name}
                      </p>
                      <p className="mt-1 text-xs font-medium text-ember-400">
                        {dict.muscles[exercise.primaryMuscle]}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-ink-400">
                        <span>{t('builder.sets', { count: target.sets })}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-ink-200">
                          {formatTarget(target)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                    <button
                      type="button"
                      aria-label={t('builder.changeAria', { name: exercise.name })}
                      disabled={options.length === 0}
                      onClick={() => {
                        const nextId = options[Math.floor(Math.random() * options.length)]
                        if (nextId !== undefined) handleReplace(index, nextId)
                      }}
                      className={secondaryControlClass}
                    >
                      <Shuffle aria-hidden="true" className="h-4 w-4" />
                      {t('builder.change')}
                    </button>

                    <div className="flex items-center gap-2 sm:justify-end">
                      <button
                        type="button"
                        aria-label={t('builder.moveUp', { name: exercise.name })}
                        disabled={index === 0}
                        onClick={() => handleMove(index, -1)}
                        className={secondaryControlClass}
                      >
                        <ArrowUp aria-hidden="true" className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        aria-label={t('builder.moveDown', { name: exercise.name })}
                        disabled={index === plan.length - 1}
                        onClick={() => handleMove(index, 1)}
                        className={secondaryControlClass}
                      >
                        <ArrowDown aria-hidden="true" className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        aria-label={t('builder.remove', { name: exercise.name })}
                        disabled={plan.length <= MIN_EXERCISES}
                        onClick={() => handleRemove(index)}
                        className={[
                          secondaryControlClass,
                          'text-ember-400 hover:border-ember-500/60 hover:bg-ember-500/10',
                        ].join(' ')}
                      >
                        <Trash2 aria-hidden="true" className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>

          <div className="space-y-2">
            <select
              aria-label={t('builder.addAria')}
              value=""
              disabled={
                plan.length >= MAX_EXERCISES || unusedExercises.length === 0
              }
              onChange={(event) => {
                const nextId = event.currentTarget.value
                if (nextId === '') return
                handleAdd(nextId as ExerciseId)
              }}
              className={selectClass}
            >
              <option value="">
                {plan.length >= MAX_EXERCISES
                  ? t('builder.add.max')
                  : unusedExercises.length === 0
                    ? t('builder.add.none')
                    : t('builder.add.placeholder')}
              </option>
              {unusedExercises.map((exercise) => (
                <option key={exercise.id} value={exercise.id}>
                  {catalogById.get(exercise.id)?.name ?? exercise.id}
                </option>
              ))}
            </select>

            <p className="text-xs text-ink-400">
              {t('builder.editHint', {
                min: MIN_EXERCISES,
                max: MAX_EXERCISES,
              })}
            </p>
          </div>

          <div className="space-y-2">
            <BigButton
              variant="secondary"
              size="lg"
              fullWidth
              onClick={() => {
                setSaveError(null)
                setSaveNotice(false)
                setSaveOpen(true)
              }}
            >
              {t('builder.save.open')}
            </BigButton>
            {saveNotice ? (
              <p role="status" className="text-sm font-semibold text-mint-500">
                {t('builder.save.saved')}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        {step > 1 ? (
          <BigButton variant="secondary" size="lg" fullWidth onClick={handleBack}>
            {t('builder.back')}
          </BigButton>
        ) : null}

        {step === 3 ? (
          <BigButton
            variant="primary"
            size="xl"
            fullWidth
            disabled={startDisabled}
            onClick={() => {
              void handleStart()
            }}
          >
            {t('builder.start')}
          </BigButton>
        ) : (
          <BigButton
            variant="primary"
            size="xl"
            fullWidth
            disabled={!canContinue(step, equipment.length, muscles.length)}
            onClick={handleContinue}
          >
            {t('builder.continue')}
          </BigButton>
        )}
      </div>

      {sheetExercise ? (
        <TechniqueSheet
          open
          exerciseId={sheetExercise.id}
          name={sheetExercise.name}
          hint={sheetExercise.hint}
          onClose={() => setSheetExerciseId(null)}
        />
      ) : null}

      <SaveWorkoutDialog
        open={saveOpen}
        error={saveError}
        onSave={handleSaveWorkout}
        onClose={() => setSaveOpen(false)}
      />
    </section>
  )
}
