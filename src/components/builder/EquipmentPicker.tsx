import type { ComponentType } from 'react'
import {
  AlignHorizontalJustifyCenter,
  Cable,
  Check,
  Disc3,
  Dumbbell,
  Footprints,
  Frame,
  Weight,
} from 'lucide-react'
import type { EquipmentId } from '../../data/routine'
import { useI18n } from '../../i18n/LocaleProvider'
import type { MessageKey } from '../../i18n/types'

function BenchIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 7.5 9 12.5" />
      <path d="M9 12.5h10.5" />
      <path d="M11.5 12.5 10.5 19" />
      <path d="M18 12.5 19 19" />
      <path d="M8.5 19h12" />
    </svg>
  )
}

interface EquipmentOption {
  id: EquipmentId
  detailKey: MessageKey
  optional: boolean
  icon: ComponentType<{ className?: string }>
}

const EQUIPMENT_OPTIONS: readonly EquipmentOption[] = [
  {
    id: 'bodyweight',
    detailKey: 'equipment.detail.bodyweight',
    optional: false,
    icon: Footprints,
  },
  {
    id: 'dumbbell',
    detailKey: 'equipment.detail.dumbbell',
    optional: false,
    icon: Dumbbell,
  },
  {
    id: 'kettlebell',
    detailKey: 'equipment.detail.kettlebell',
    optional: false,
    icon: Weight,
  },
  {
    id: 'pushup-board',
    detailKey: 'equipment.detail.pushupBoard',
    optional: false,
    icon: Frame,
  },
  {
    id: 'ab-roller',
    detailKey: 'equipment.detail.abRoller',
    optional: false,
    icon: Disc3,
  },
  {
    id: 'bench',
    detailKey: 'equipment.detail.bench',
    optional: false,
    icon: BenchIcon,
  },
  {
    id: 'barbell',
    detailKey: 'equipment.detail.barbell',
    optional: true,
    icon: AlignHorizontalJustifyCenter,
  },
  {
    id: 'band',
    detailKey: 'equipment.detail.band',
    optional: true,
    icon: Cable,
  },
]

export interface EquipmentPickerProps {
  selectedEquipment: readonly EquipmentId[]
  onToggle: (id: EquipmentId) => void
}

export function EquipmentPicker({
  selectedEquipment,
  onToggle,
}: EquipmentPickerProps) {
  const { t, dict } = useI18n()

  return (
    <div
      role="group"
      aria-label={t('equipment.aria')}
      className="grid grid-cols-2 gap-3"
    >
      {EQUIPMENT_OPTIONS.map((option) => {
        const selected = selectedEquipment.includes(option.id)
        const Icon = option.icon
        const name = dict.equipment[option.id]
        const accessibleName = option.optional
          ? t('equipment.optionalSuffix', { name })
          : name

        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={selected}
            aria-label={accessibleName}
            data-state={selected ? 'selected' : 'unselected'}
            onClick={() => onToggle(option.id)}
            className={[
              'flex min-h-[88px] flex-col items-start gap-2 rounded-3xl border p-3 text-left transition',
              selected
                ? 'border-ember-500 bg-ink-800'
                : 'border-ink-700 bg-ink-900 hover:bg-ink-800',
            ].join(' ')}
          >
            <span className="flex w-full items-start justify-between gap-2">
              <span
                aria-hidden="true"
                className={selected ? 'text-ember-500' : 'text-ink-400'}
              >
                <Icon className="h-6 w-6" />
              </span>
              {selected ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-mint-500">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('equipment.selected')}
                </span>
              ) : null}
            </span>

            <span className="text-sm leading-tight font-semibold text-ink-50">
              {name}
            </span>

            <span className="mt-auto flex w-full items-end justify-between gap-2">
              <span className="text-[11px] leading-tight text-ink-400">
                {t(option.detailKey)}
              </span>
              {option.optional ? (
                <span className="shrink-0 rounded-full border border-ink-600 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-ink-200 uppercase">
                  {t('equipment.optional')}
                </span>
              ) : null}
            </span>
          </button>
        )
      })}
    </div>
  )
}
