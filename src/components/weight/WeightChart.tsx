import { KG_PER_LB } from '../../engine/bmi'
import { formatShortDate } from '../../engine/format'
import type { WeightUnit } from '../../data/userProfile'
import type { WeightEntry } from '../../data/weightHistory'
import { useI18n } from '../../i18n/LocaleProvider'

export type WeightMetric = 'weight' | 'bmi'

export interface WeightChartProps {
  entries: readonly WeightEntry[]
  metric: WeightMetric
  unit: WeightUnit
}

interface ChartPoint {
  date: string
  value: number
}

const WIDTH = 320
const HEIGHT = 160
const PADDING = 18

function toDisplayWeight(weightKg: number, unit: WeightUnit): number {
  return unit === 'kg' ? weightKg : weightKg / KG_PER_LB
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function metricPoints(
  entries: readonly WeightEntry[],
  metric: WeightMetric,
  unit: WeightUnit,
): ChartPoint[] {
  if (metric === 'weight') {
    return entries.map((entry) => ({
      date: entry.date,
      value: round1(toDisplayWeight(entry.weightKg, unit)),
    }))
  }
  return entries
    .filter((entry): entry is WeightEntry & { bmi: number } => entry.bmi !== null)
    .map((entry) => ({ date: entry.date, value: round1(entry.bmi) }))
}

function formatValue(value: number, metric: WeightMetric, unit: WeightUnit): string {
  return metric === 'weight' ? `${value.toFixed(1)} ${unit}` : value.toFixed(1)
}

function formatDelta(value: number, metric: WeightMetric, unit: WeightUnit): string {
  const sign = value > 0 ? '+' : value < 0 ? '−' : ''
  const absolute = Math.abs(value).toFixed(1)
  return metric === 'weight' ? `${sign}${absolute} ${unit}` : `${sign}${absolute}`
}

export function WeightChart({ entries, metric, unit }: WeightChartProps) {
  const { t, locale } = useI18n()
  const points = metricPoints(entries, metric, unit)

  if (points.length < 2) {
    return (
      <div className="rounded-2xl border border-ink-700 bg-ink-950/40 p-4">
        <p className="text-sm text-ink-400">{t('weight.empty')}</p>
        {entries.length === 1 && metric === 'weight' ? (
          <p className="mt-2 text-sm text-ink-300">
            {t('weight.firstPoint')}:{' '}
            {formatValue(points[0]!.value, metric, unit)}
          </p>
        ) : null}
        {metric === 'bmi' && entries.length > 0 ? (
          <p className="mt-2 text-sm text-ink-400">{t('weight.noBmi')}</p>
        ) : null}
      </div>
    )
  }

  const values = points.map((point) => point.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min
  const yPad = range === 0 ? 1 : range * 0.18
  const minY = min - yPad
  const maxY = max + yPad

  const times = points.map((point) => new Date(`${point.date}T00:00:00`).getTime())
  const minTime = Math.min(...times)
  const maxTime = Math.max(...times)
  const timeRange = maxTime - minTime

  const xFor = (time: number): number =>
    PADDING + ((time - minTime) / timeRange) * (WIDTH - PADDING * 2)
  const yFor = (value: number): number =>
    HEIGHT - PADDING - ((value - minY) / (maxY - minY)) * (HEIGHT - PADDING * 2)

  const coordinates = points.map((point, index) => ({
    ...point,
    x: xFor(times[index]!),
    y: yFor(point.value),
  }))
  const polyline = coordinates.map((point) => `${point.x},${point.y}`).join(' ')

  const first = points[0]!
  const last = points[points.length - 1]!
  const delta = last.value - first.value
  const metricLabel = t(metric === 'weight' ? 'weight.weight' : 'weight.bmi')
  const description = points
    .map(
      (point) =>
        `${formatShortDate(point.date, locale)}: ${formatValue(point.value, metric, unit)}`,
    )
    .join(', ')

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-400">
        <span>
          {t('weight.min')} {formatValue(min, metric, unit)}
        </span>
        <span>
          {t('weight.max')} {formatValue(max, metric, unit)}
        </span>
        <span className="text-ink-200">{t('weight.delta', {
          delta: formatDelta(delta, metric, unit),
        })}</span>
      </div>

      <svg
        role="img"
        aria-label={t('weight.chartAria', { metric: metricLabel })}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-auto w-full text-ember-400"
      >
        <title>{t('weight.chartAria', { metric: metricLabel })}</title>
        <desc>{description}</desc>
        <line
          x1={PADDING}
          y1={HEIGHT - PADDING}
          x2={WIDTH - PADDING}
          y2={HEIGHT - PADDING}
          className="stroke-ink-700"
          strokeWidth={1}
        />
        <polyline
          points={polyline}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {coordinates.map((point) => (
          <circle
            key={point.date}
            cx={point.x}
            cy={point.y}
            r={3.5}
            fill="currentColor"
          >
            <title>
              {formatShortDate(point.date, locale)}:{' '}
              {formatValue(point.value, metric, unit)}
            </title>
          </circle>
        ))}
      </svg>

      <div className="flex justify-between text-xs text-ink-500">
        <span>{formatShortDate(first.date, locale)}</span>
        <span>{formatShortDate(last.date, locale)}</span>
      </div>

      <ol aria-label={t('weight.listAria')} className="sr-only">
        {points.map((point) => (
          <li key={point.date}>
            {formatShortDate(point.date, locale)}: {formatValue(point.value, metric, unit)}
          </li>
        ))}
      </ol>
    </div>
  )
}
