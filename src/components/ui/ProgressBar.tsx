export interface ProgressBarProps {
  value: number
  max: number
  label?: string
}

export function ProgressBar({ value, max, label = 'Progreso' }: ProgressBarProps) {
  const pct = max <= 0 ? 0 : (value / max) * 100

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuenow={value}
      aria-valuemax={max}
      className="h-2 rounded-full bg-ink-700 overflow-hidden"
    >
      <div
        data-testid="progress-fill"
        className="bg-ember-500 h-full"
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}
