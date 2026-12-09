import type { PhaseId } from '../data/routine'
import { useI18n } from '../i18n/LocaleProvider'

export interface PhaseBadgeProps {
  phaseId: PhaseId
}

export function PhaseBadge({ phaseId }: PhaseBadgeProps) {
  const { dict } = useI18n()

  return (
    <span
      data-testid="phase-badge"
      className="inline-flex items-center rounded-full border border-ink-700 bg-ink-800 px-3 py-1 text-xs font-semibold text-ink-200"
    >
      {dict.phases[phaseId].label}
    </span>
  )
}
