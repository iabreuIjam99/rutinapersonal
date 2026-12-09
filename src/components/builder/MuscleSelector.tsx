import { useId, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { MuscleId } from '../../data/routine'
import { useI18n } from '../../i18n/LocaleProvider'
import type { MessageKey } from '../../i18n/types'

type MuscleView = 'front' | 'back'

const FRONT_MUSCLES: readonly MuscleId[] = [
  'chest',
  'shoulders',
  'biceps',
  'core',
  'quadriceps',
]

const BACK_MUSCLES: readonly MuscleId[] = ['back', 'shoulders', 'triceps', 'hamstrings-glutes']

const VIEWS: readonly { id: MuscleView; labelKey: MessageKey }[] = [
  { id: 'front', labelKey: 'muscles.view.front' },
  { id: 'back', labelKey: 'muscles.view.back' },
]

const VIEW_ADJECTIVE_KEYS: Record<MuscleView, MessageKey> = {
  front: 'muscles.view.frontAdjective',
  back: 'muscles.view.backAdjective',
}

export interface MuscleSelectorProps {
  selectedMuscles: readonly MuscleId[]
  onToggle: (id: MuscleId) => void
}

interface BodyMapProps {
  selected: ReadonlySet<MuscleId>
  onToggle: (id: MuscleId) => void
}

interface MuscleRegionProps {
  muscle: MuscleId
  view: MuscleView
  isSelected: boolean
  paths: readonly string[]
  onToggle: (id: MuscleId) => void
}

const HIT_AREA_STROKE_WIDTH = 16

function muscleRegionClass(isSelected: boolean): string {
  return [
    'group cursor-pointer transition-colors duration-200 motion-reduce:transition-none',
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-50',
    isSelected
      ? 'fill-ember-500 stroke-ember-400'
      : 'fill-ink-600 stroke-ink-400 hover:fill-ink-700 hover:stroke-ember-400',
  ].join(' ')
}

function MuscleRegion({ muscle, view, isSelected, paths, onToggle }: MuscleRegionProps) {
  const { t, dict } = useI18n()
  const toggle = () => onToggle(muscle)
  const label = t('muscles.region', {
    label: dict.muscles[muscle],
    view: t(VIEW_ADJECTIVE_KEYS[view]),
  })

  const handleKeyDown = (event: KeyboardEvent<SVGGElement>) => {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault()
      toggle()
    }
  }

  return (
    <g
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      aria-label={label}
      data-muscle={muscle}
      data-state={isSelected ? 'selected' : 'idle'}
      strokeLinejoin="round"
      strokeWidth={1.5}
      onClick={toggle}
      onKeyDown={handleKeyDown}
      className={muscleRegionClass(isSelected)}
    >
      {paths.map((d) => (
        <path
          key={`hit-${d}`}
          d={d}
          data-hit="true"
          fill="transparent"
          stroke="transparent"
          strokeLinecap="round"
          strokeWidth={HIT_AREA_STROKE_WIDTH}
          pointerEvents="all"
        />
      ))}
      {paths.map((d) => (
        <path key={`fill-${d}`} d={d} className="pointer-events-none" />
      ))}
      {paths.map((d) => (
        <path
          key={`focus-${d}`}
          d={d}
          fill="none"
          stroke="transparent"
          strokeLinecap="round"
          strokeWidth={2.5}
          className="pointer-events-none group-focus-visible:stroke-ink-50"
        />
      ))}
    </g>
  )
}

function BodyBase() {
  return (
    <g aria-hidden="true" className="fill-ink-800 stroke-ink-600" strokeWidth={1.5} strokeLinejoin="round">
      <circle cx={100} cy={26} r={15} />
      <path d="M92 40 L92 52 L108 52 L108 40 Z" />
      <path d="M78 56 Q100 48 122 56 L125 118 L119 158 Q100 172 81 158 L75 118 Z" />
      <path d="M78 58 Q63 62 57 80 L51 136 Q50 148 58 150 Q66 151 68 139 L73 98 L81 86 Z" />
      <path d="M122 58 Q137 62 143 80 L149 136 Q150 148 142 150 Q134 151 132 139 L127 98 L119 86 Z" />
      <path d="M82 156 L118 156 L115 184 Q100 192 85 184 Z" />
      <path d="M85 184 L75 260 Q73 274 83 276 Q93 278 94 264 L97 192 Z" />
      <path d="M115 184 L125 260 Q127 274 117 276 Q107 278 106 264 L103 192 Z" />
    </g>
  )
}

const SHOULDER_PATHS: readonly string[] = [
  'M78 58 Q64 60 58 72 Q55 82 63 87 Q72 89 78 80 Z',
  'M122 58 Q136 60 142 72 Q145 82 137 87 Q128 89 122 80 Z',
]

const BICEP_PATHS: readonly string[] = [
  'M62 91 Q54 101 53 118 Q53 132 60 136 Q68 135 68 122 L73 99 Q69 93 62 91 Z',
  'M138 91 Q146 101 147 118 Q147 132 140 136 Q132 135 132 122 L127 99 Q131 93 138 91 Z',
]

function FrontBody({ selected, onToggle }: BodyMapProps) {
  const { t } = useI18n()
  return (
    <svg
      data-testid="muscle-map"
      role="group"
      aria-label={t('muscles.silhouette', {
        view: t(VIEW_ADJECTIVE_KEYS.front),
      })}
      viewBox="0 0 200 320"
      className="mx-auto h-auto w-full max-w-[190px]"
    >
      <BodyBase />
      <g>
        <MuscleRegion
          muscle="shoulders"
          view="front"
          isSelected={selected.has('shoulders')}
          paths={SHOULDER_PATHS}
          onToggle={onToggle}
        />
        <MuscleRegion
          muscle="chest"
          view="front"
          isSelected={selected.has('chest')}
          paths={[
            'M87 66 Q78 68 78 80 Q80 91 92 95 L99 82 L99 70 Z',
            'M113 66 Q122 68 122 80 Q120 91 108 95 L101 82 L101 70 Z',
          ]}
          onToggle={onToggle}
        />
        <MuscleRegion
          muscle="biceps"
          view="front"
          isSelected={selected.has('biceps')}
          paths={BICEP_PATHS}
          onToggle={onToggle}
        />
        <MuscleRegion
          muscle="core"
          view="front"
          isSelected={selected.has('core')}
          paths={['M89 100 L111 100 L109 148 Q100 158 91 148 Z']}
          onToggle={onToggle}
        />
        <MuscleRegion
          muscle="quadriceps"
          view="front"
          isSelected={selected.has('quadriceps')}
          paths={[
            'M86 190 L96 192 L94 244 Q93 255 86 253 Q78 251 78 240 Z',
            'M114 190 L104 192 L106 244 Q107 255 114 253 Q122 251 122 240 Z',
          ]}
          onToggle={onToggle}
        />
      </g>
    </svg>
  )
}

const TRICEP_PATHS: readonly string[] = [
  'M62 91 Q54 101 53 118 Q53 132 60 136 Q68 135 68 122 L73 99 Q69 93 62 91 Z',
  'M138 91 Q146 101 147 118 Q147 132 140 136 Q132 135 132 122 L127 99 Q131 93 138 91 Z',
]

const HAMSTRING_GLUTE_PATHS: readonly string[] = [
  'M100 152 Q84 150 82 168 Q82 184 100 188 Z',
  'M100 152 Q116 150 118 168 Q118 184 100 188 Z',
  'M86 192 L97 193 L95 250 Q94 260 87 258 Q80 256 80 246 Z',
  'M114 192 L103 193 L105 250 Q106 260 113 258 Q120 256 120 246 Z',
]

function BackBody({ selected, onToggle }: BodyMapProps) {
  const { t } = useI18n()
  return (
    <svg
      data-testid="muscle-map"
      role="group"
      aria-label={t('muscles.silhouette', {
        view: t(VIEW_ADJECTIVE_KEYS.back),
      })}
      viewBox="0 0 200 320"
      className="mx-auto h-auto w-full max-w-[190px]"
    >
      <BodyBase />
      <g>
        <MuscleRegion
          muscle="shoulders"
          view="back"
          isSelected={selected.has('shoulders')}
          paths={SHOULDER_PATHS}
          onToggle={onToggle}
        />
        <MuscleRegion
          muscle="back"
          view="back"
          isSelected={selected.has('back')}
          paths={['M80 64 L120 64 L122 108 L112 140 L100 148 L88 140 L78 108 Z']}
          onToggle={onToggle}
        />
        <MuscleRegion
          muscle="triceps"
          view="back"
          isSelected={selected.has('triceps')}
          paths={TRICEP_PATHS}
          onToggle={onToggle}
        />
        <MuscleRegion
          muscle="hamstrings-glutes"
          view="back"
          isSelected={selected.has('hamstrings-glutes')}
          paths={HAMSTRING_GLUTE_PATHS}
          onToggle={onToggle}
        />
      </g>
    </svg>
  )
}

function ViewGlyph({ view }: { view: MuscleView }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      className="h-5 w-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx={12} cy={6} r={2.5} />
      <path d="M7 11h10l-1 5H8z" />
      <path d="M9 16v5M15 16v5" />
      {view === 'front' ? <path d="M12 11v10" /> : <path d="M12 8v12" />}
    </svg>
  )
}

function SelectedIndicator() {
  return (
    <svg
      data-testid="muscle-selected-indicator"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 16 16"
      className="h-3.5 w-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 8.5 6.2 11.5 13 4.5" />
    </svg>
  )
}

function viewButtonClass(isActive: boolean): string {
  return [
    'flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border px-3 text-base font-bold',
    'transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400 motion-reduce:transition-none',
    isActive
      ? 'border-ember-400 bg-ember-500 text-ink-950'
      : 'border-ink-700 bg-ink-800 text-ink-200 hover:border-ink-600 hover:bg-ink-700',
  ].join(' ')
}

function muscleButtonClass(isSelected: boolean): string {
  return [
    'flex min-h-[56px] w-full items-center gap-2.5 rounded-2xl border px-3 py-2 text-left text-sm font-semibold',
    'transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400 motion-reduce:transition-none',
    isSelected
      ? 'border-ember-400 bg-ember-500/15 text-ink-50'
      : 'border-ink-700 bg-ink-800 text-ink-200 hover:border-ink-600 hover:bg-ink-700',
  ].join(' ')
}

export function MuscleSelector({ selectedMuscles, onToggle }: MuscleSelectorProps) {
  const { t, dict } = useI18n()
  const [view, setView] = useState<MuscleView>('front')
  const titleId = useId()
  const selected = new Set<MuscleId>(selectedMuscles)
  const muscles = view === 'front' ? FRONT_MUSCLES : BACK_MUSCLES
  const viewAdjective = t(VIEW_ADJECTIVE_KEYS[view])

  return (
    <section
      aria-labelledby={titleId}
      className="rounded-4xl border border-ink-700 bg-ink-900 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={titleId} className="text-lg font-black text-ink-50">
            {t('muscles.title')}
          </h2>
          <p className="mt-1 text-sm text-ink-400">{t('muscles.body')}</p>
        </div>
        <span
          aria-live="polite"
          className="shrink-0 rounded-full border border-ink-700 bg-ink-800 px-3 py-1 text-xs font-semibold text-ink-200"
        >
          {t(
            selected.size === 1
              ? 'muscles.selected.one'
              : 'muscles.selected.other',
            { count: selected.size },
          )}
        </span>
      </div>

      <div
        role="group"
        aria-label={t('muscles.viewAria')}
        className="mt-4 grid grid-cols-2 gap-2"
      >
        {VIEWS.map((option) => {
          const isActive = option.id === view
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => setView(option.id)}
              className={viewButtonClass(isActive)}
            >
              <ViewGlyph view={option.id} />
              <span>{t(option.labelKey)}</span>
            </button>
          )
        })}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,190px)_1fr] sm:items-start">
        <div className="rounded-3xl border border-ink-800 bg-ink-950/60 px-3 py-4">
          <p className="mb-2 text-center text-xs font-semibold tracking-wide text-ink-400 uppercase">
            {t('muscles.viewLabel', { view: viewAdjective })}
          </p>
          {view === 'front' ? (
            <FrontBody selected={selected} onToggle={onToggle} />
          ) : (
            <BackBody selected={selected} onToggle={onToggle} />
          )}
          <p className="mt-2 text-center text-[11px] font-medium text-ink-400">
            {t('muscles.tapHint')}
          </p>
        </div>

        <ul
          aria-label={t('muscles.listAria', { view: viewAdjective })}
          className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2"
        >
          {muscles.map((muscle) => {
            const isSelected = selected.has(muscle)
            const label = dict.muscles[muscle]
            return (
              <li key={muscle}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onToggle(muscle)}
                  className={muscleButtonClass(isSelected)}
                >
                  <span
                    aria-hidden="true"
                    className={[
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border',
                      isSelected
                        ? 'border-ember-400 bg-ember-500 text-ink-950'
                        : 'border-ink-600 bg-ink-900 text-ink-400',
                    ].join(' ')}
                  >
                    {isSelected ? <SelectedIndicator /> : <span className="text-base leading-none">+</span>}
                  </span>
                  <span className="min-w-0 flex-1 leading-snug">{label}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
