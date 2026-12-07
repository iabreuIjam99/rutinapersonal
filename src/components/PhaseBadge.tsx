import type { PhaseId } from '../data/routine'
import { getPhase } from '../engine/phase'

export interface PhaseBadgeProps {
  phaseId: PhaseId
}

export function PhaseBadge({ phaseId }: PhaseBadgeProps) {
  const phase = getPhase(phaseId)

  return (
    <span
      data-testid="phase-badge"
      className="inline-flex items-center rounded-full border border-ink-700 bg-ink-800 px-3 py-1 text-xs font-semibold text-ink-200"
    >
      {phase.label}
    </span>
  )
}
