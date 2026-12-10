import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ProfileForm } from '../components/ProfileForm'
import { RestTimePicker } from '../components/RestTimePicker'
import { loadUserProfile, saveUserProfile } from '../data/userProfile'
import type { UserProfile } from '../data/userProfile'
import { recordWeight, seedWeightHistoryFromProfile } from '../data/weightHistory'
import { calculateBmi, weightInKg } from '../engine/bmi'
import { localDateKey } from '../engine/format'
import { loadRestSeconds, saveRestSeconds } from '../services/restPreferences'
import { useI18n } from '../i18n/LocaleProvider'
import { BigButton } from '../components/ui/BigButton'
import { LanguageSelector } from '../components/LanguageSelector'

function resolveFrom(state: unknown): string {
  if (state && typeof state === 'object' && 'from' in state) {
    const from = (state as { from?: unknown }).from
    if (typeof from === 'string' && from.length > 0) return from
  }
  return '/'
}

export function ProfilePage() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const location = useLocation()
  const [profile] = useState<UserProfile | null>(() => loadUserProfile())
  const [restSeconds, setRestSeconds] = useState<number | null>(() => loadRestSeconds())
  const from = resolveFrom(location.state)

  const handleSubmit = (next: UserProfile) => {
    saveUserProfile(next)
    const bmi = calculateBmi(next)
    recordWeight(
      localDateKey(Date.now()),
      weightInKg(next),
      Number.isFinite(bmi) && bmi > 0 ? bmi : null,
    )
    navigate(from, { replace: true })
  }

  useEffect(() => {
    if (profile === null) return
    seedWeightHistoryFromProfile(profile, localDateKey(Date.now()))
  }, [profile])

  const handleRestChange = (seconds: number | null): void => {
    saveRestSeconds(seconds)
    setRestSeconds(seconds)
  }

  return (
    <div className="pt-6 pb-4 px-4 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-ink-50">{t('profilePage.title')}</h1>
        <BigButton variant="ghost" size="lg" onClick={() => navigate(from)}>
          {t('profilePage.back')}
        </BigButton>
      </div>
      <p className="text-sm text-ink-400">{t('profilePage.intro')}</p>
      <div className="flex justify-end">
        <LanguageSelector />
      </div>
      <section className="rounded-2xl border border-ink-800 bg-ink-900 p-4">
        <ProfileForm
          initialProfile={profile}
          submitLabel={t('profilePage.save')}
          onSubmit={handleSubmit}
        />
      </section>
      <section className="space-y-3 rounded-2xl border border-ink-800 bg-ink-900 p-4">
        <h2 className="text-lg font-semibold text-ink-50">
          {t('profilePage.rest.title')}
        </h2>
        <p className="text-sm text-ink-400">{t('profilePage.rest.body')}</p>
        <RestTimePicker value={restSeconds} onChange={handleRestChange} />
      </section>
    </div>
  )
}
