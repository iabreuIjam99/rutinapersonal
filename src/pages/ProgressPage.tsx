import { useEffect, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Lock } from 'lucide-react'

import { loadDashboard } from '../services/sessionService'
import type { DashboardData } from '../services/sessionService'
import { PHASES, SESSIONS_PER_PHASE } from '../data/routine'
import { loadUserProfile, saveUserProfile } from '../data/userProfile'
import type { UserProfile } from '../data/userProfile'
import {
  loadWeightHistory,
  recordWeight,
  seedWeightHistoryFromProfile,
} from '../data/weightHistory'
import type { WeightEntry } from '../data/weightHistory'
import { localDateKey } from '../engine/format'
import {
  calculateBmi,
  getBmiCategory,
  KG_PER_LB,
  recommendImpactLevel,
} from '../engine/bmi'
import { useI18n } from '../i18n/LocaleProvider'
import type { MessageKey } from '../i18n/types'
import { BigButton } from '../components/ui/BigButton'
import { ProgressBar } from '../components/ui/ProgressBar'
import { UpdateBanner } from '../components/UpdateBanner'
import { LanguageSelector } from '../components/LanguageSelector'
import { WeightHistorySection } from '../components/weight/WeightHistorySection'
import { BackupSection } from '../components/BackupSection'
import {
  checkForUpdate,
  getSnapshot,
  subscribe,
} from '../services/appUpdater'
import type { UpdateState, UpdateStatus } from '../services/appUpdater'

const UPDATE_ACTION_KEYS: Record<UpdateStatus, MessageKey> = {
  idle: 'update.action.idle',
  unsupported: 'update.action.unsupported',
  'not-configured': 'update.action.notConfigured',
  checking: 'update.action.checking',
  downloading: 'update.action.downloading',
  'up-to-date': 'update.action.upToDate',
  ready: 'update.action.ready',
  offline: 'update.action.offline',
  'not-found': 'update.action.notFound',
  'http-error': 'update.action.httpError',
  'invalid-payload': 'update.action.invalidPayload',
  'download-error': 'update.action.downloadError',
}

const UPDATE_STATUS_KEYS: Partial<Record<UpdateStatus, MessageKey>> = {
  checking: 'update.status.checking',
  downloading: 'update.status.downloading',
  'up-to-date': 'update.status.upToDate',
  offline: 'update.status.offline',
  'not-configured': 'update.status.notConfigured',
  unsupported: 'update.status.unsupported',
  ready: 'update.status.ready',
  'not-found': 'update.status.notFound',
  'invalid-payload': 'update.status.invalidPayload',
  'download-error': 'update.status.downloadError',
}

export function ProgressPage() {
  const { t, dict } = useI18n()
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState(false)
  const [profile, setProfile] = useState<UserProfile | null>(() => loadUserProfile())
  const [weightEntries, setWeightEntries] = useState<WeightEntry[]>(() =>
    loadWeightHistory(),
  )
  const updateState = useSyncExternalStore(subscribe, getSnapshot)

  const load = async (): Promise<void> => {
    setError(false)
    setData(null)
    try {
      setData(await loadDashboard())
    } catch {
      setError(true)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  useEffect(() => {
    if (profile === null) return
    setWeightEntries(
      seedWeightHistoryFromProfile(profile, localDateKey(Date.now())),
    )
  }, [profile])

  const handleRecordWeight = (weightKg: number, bmi: number | null): void => {
    setWeightEntries(recordWeight(localDateKey(Date.now()), weightKg, bmi))
    if (profile === null) return

    const displayValue =
      profile.weight.unit === 'kg' ? weightKg : weightKg / KG_PER_LB
    const updated: UserProfile = {
      ...profile,
      weight: {
        unit: profile.weight.unit,
        value: Math.round(displayValue * 10) / 10,
      },
    }
    if (saveUserProfile(updated)) {
      setProfile(updated)
    }
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 text-ink-50">
        <p className="text-sm">{t('progress.error')}</p>
        <BigButton variant="secondary" size="lg" onClick={load}>
          {t('progress.retry')}
        </BigButton>
      </div>
    )
  }

  if (data === null) {
    return <div className="text-ink-400">{t('progress.loading')}</div>
  }

  const updateBusy =
    updateState.status === 'checking' || updateState.status === 'downloading'
  const updateApplied = updateState.status === 'ready'
  const updateMessage =
    updateState.status === 'http-error'
      ? t('update.httpError', { code: updateState.code ?? '?' })
      : UPDATE_STATUS_KEYS[updateState.status] !== undefined
        ? t(UPDATE_STATUS_KEYS[updateState.status]!)
        : undefined

  const updateButtonLabel = (state: UpdateState): string =>
    state.status === 'http-error'
      ? t('update.httpError', { code: state.code ?? '?' })
      : t(UPDATE_ACTION_KEYS[state.status])

  const profileSummary = profile
    ? (() => {
        const bmi = calculateBmi(profile)
        const category = getBmiCategory(bmi)
        const impact = recommendImpactLevel(bmi, profile.age)
        return {
          name: `${profile.firstName} ${profile.lastName}`.trim(),
          badge: t('home.profileBadge', {
            bmi: bmi.toFixed(1),
            category: dict.bmi[category],
            impact: dict.impact[impact],
          }),
        }
      })()
    : null

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-ink-50 text-lg font-bold">{t('progress.title')}</h2>
        <p className="text-ink-400 text-sm">
          {t('progress.totalSessions', { count: data.completedSessions })}
        </p>
        <p className="text-ink-400 text-sm">
          {t(
            data.streak === 1 ? 'progress.streak.one' : 'progress.streak.other',
            { count: data.streak },
          )}
        </p>
      </div>

      <section aria-label={t('progress.profile.aria')} className="rounded-xl border border-ink-700 bg-ink-800/50 p-4 flex flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-ink-50 text-sm font-bold">
              {t('progress.profile.title')}
            </p>
            {profileSummary ? (
              <>
                <p className="text-ink-200 text-sm">{profileSummary.name}</p>
                <p className="text-ink-400 text-xs">{profileSummary.badge}</p>
              </>
            ) : (
              <p className="text-ink-400 text-xs">{t('progress.profile.empty')}</p>
            )}
          </div>
          <Link
            to="/profile"
            state={{ from: '/progress' }}
            className="min-h-[48px] inline-flex items-center text-sm font-semibold text-ember-400 underline underline-offset-4"
          >
            {t('progress.editProfile')}
          </Link>
        </div>
      </section>
      <WeightHistorySection
        entries={weightEntries}
        profile={profile}
        onRecord={handleRecordWeight}
      />
      {PHASES.map((phase) => {
        const completed = data.completedByPhase[phase.id]
        const isActual = data.progress.phase.id === phase.id
        const isCompleted = completed >= SESSIONS_PER_PHASE

        return (
          <div
            key={phase.id}
            className={`rounded-xl border p-4 flex flex-col gap-3 ${
              isActual ? 'border-ember-500 bg-ink-800' : 'border-ink-700 bg-ink-800/50'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-ink-50 text-sm font-bold">
                  {dict.phases[phase.id].label}
                </p>
                <p className="text-ink-400 text-xs">
                  {dict.phases[phase.id].tagline}
                </p>
              </div>
              <div data-testid={`phase-state-${phase.id}`} className="flex items-center gap-2">
                {isCompleted ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-mint-500" aria-hidden="true" />
                    <span className="text-mint-500 text-xs font-bold">
                      {t('progress.phase.completed')}
                    </span>
                  </>
                ) : isActual ? (
                  <span className="text-ember-500 text-xs font-bold">
                    {t('progress.phase.active')}
                  </span>
                ) : (
                  <>
                    <Lock className="h-5 w-5 text-ink-400" aria-hidden="true" />
                    <span className="text-ink-400 text-xs font-bold">
                      {t('progress.phase.locked')}
                    </span>
                  </>
                )}
              </div>
            </div>
            <ProgressBar
              value={completed}
              max={SESSIONS_PER_PHASE}
              label={dict.phases[phase.id].label}
            />
            <p className="text-ink-400 text-xs">
              {t('progress.phase.sessions', {
                completed,
                total: SESSIONS_PER_PHASE,
              })}
            </p>
          </div>
        )
      })}

      <BackupSection />

      <section
        aria-label={t('progress.updates.aria')}
        className="border-t border-ink-700 pt-4 flex flex-col gap-3"
      >
        <LanguageSelector />
        <p className="text-ink-400 text-xs">
          {t('progress.version', { version: updateState.currentVersion })}
        </p>
        <UpdateBanner />
        <BigButton
          variant="secondary"
          size="lg"
          fullWidth
          disabled={updateBusy || updateApplied}
          onClick={() => void checkForUpdate()}
        >
          {updateButtonLabel(updateState)}
        </BigButton>
        {updateMessage !== undefined && (
          <p role="status" className="text-xs text-ink-400">
            {updateMessage}
          </p>
        )}
      </section>
    </div>
  )
}
