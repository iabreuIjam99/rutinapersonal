import { useI18n } from '../i18n/LocaleProvider'

const RING_RADIUS = 20
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function CountdownRing({ remainingSeconds, totalSeconds }: { remainingSeconds: number; totalSeconds: number }) {
  const { t } = useI18n()
  const remaining = Math.max(0, remainingSeconds)
  const total = Math.max(0, totalSeconds)
  const time = formatCountdown(remaining)
  const progress = total <= 0 ? 0 : remaining / total
  const offset = RING_CIRCUMFERENCE * (1 - progress)

  return (
    <div className="flex flex-col items-center">
      <svg
        role="timer"
        aria-label={t('rest.secondsRemaining', { count: remaining })}
        className="w-32 h-32 text-ember-500"
        viewBox={`0 0 ${RING_RADIUS * 2} ${RING_RADIUS * 2}`}
      >
        <circle
          cx={RING_RADIUS}
          cy={RING_RADIUS}
          r={RING_RADIUS - 2}
          className="fill-none stroke-ink-700 stroke-3"
        />
        <circle
          cx={RING_RADIUS}
          cy={RING_RADIUS}
          r={RING_RADIUS - 2}
          className="fill-none stroke-ember-500 stroke-3 stroke-linecap-round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={offset}
          style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%' }}
        />
      </svg>
      <span className="mt-3 text-6xl font-mono tabular-nums text-ink-50">{time}</span>
    </div>
  )
}
