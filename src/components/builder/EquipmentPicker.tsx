import type { LucideIcon } from 'lucide-react'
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

interface EquipmentOption {
  id: EquipmentId
  name: string
  detail: string
  optional: boolean
  icon: LucideIcon
}

const EQUIPMENT_OPTIONS: readonly EquipmentOption[] = [
  {
    id: 'bodyweight',
    name: 'Peso corporal',
    detail: 'Sin equipo',
    optional: false,
    icon: Footprints,
  },
  {
    id: 'dumbbell',
    name: 'Mancuernas',
    detail: 'Par de mancuernas',
    optional: false,
    icon: Dumbbell,
  },
  {
    id: 'kettlebell',
    name: 'Kettlebell',
    detail: 'Peso con asa',
    optional: false,
    icon: Weight,
  },
  {
    id: 'pushup-board',
    name: 'Tabla de flexiones',
    detail: 'Superficie inclinada',
    optional: false,
    icon: Frame,
  },
  {
    id: 'ab-roller',
    name: 'Rueda abdominal',
    detail: 'Rueda con eje',
    optional: false,
    icon: Disc3,
  },
  {
    id: 'barbell',
    name: 'Barra',
    detail: 'Barra con discos',
    optional: true,
    icon: AlignHorizontalJustifyCenter,
  },
  {
    id: 'band',
    name: 'Banda elástica',
    detail: 'Banda de resistencia',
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
  return (
    <div
      role="group"
      aria-label="Equipo disponible"
      className="grid grid-cols-2 gap-3"
    >
      {EQUIPMENT_OPTIONS.map((option) => {
        const selected = selectedEquipment.includes(option.id)
        const Icon = option.icon
        const accessibleName = option.optional
          ? `${option.name} (opcional)`
          : option.name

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
                  Elegido
                </span>
              ) : null}
            </span>

            <span className="text-sm leading-tight font-semibold text-ink-50">
              {option.name}
            </span>

            <span className="mt-auto flex w-full items-end justify-between gap-2">
              <span className="text-[11px] leading-tight text-ink-400">
                {option.detail}
              </span>
              {option.optional ? (
                <span className="shrink-0 rounded-full border border-ink-600 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-ink-200 uppercase">
                  Opcional
                </span>
              ) : null}
            </span>
          </button>
        )
      })}
    </div>
  )
}
