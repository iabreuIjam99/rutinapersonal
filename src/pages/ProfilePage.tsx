import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ProfileForm } from '../components/ProfileForm'
import { loadUserProfile, saveUserProfile } from '../data/userProfile'
import type { UserProfile } from '../data/userProfile'
import { BigButton } from '../components/ui/BigButton'

function resolveFrom(state: unknown): string {
  if (state && typeof state === 'object' && 'from' in state) {
    const from = (state as { from?: unknown }).from
    if (typeof from === 'string' && from.length > 0) return from
  }
  return '/'
}

export function ProfilePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [profile] = useState<UserProfile | null>(() => loadUserProfile())
  const from = resolveFrom(location.state)

  const handleSubmit = (next: UserProfile) => {
    saveUserProfile(next)
    navigate(from, { replace: true })
  }

  return (
    <div className="pt-6 pb-4 px-4 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-ink-50">Tu perfil</h1>
        <BigButton variant="ghost" size="lg" onClick={() => navigate(from)}>
          Volver
        </BigButton>
      </div>
      <p className="text-sm text-ink-400">
        Tus datos se guardan solo en este dispositivo y se usan para recomendar el impacto de tus entrenamientos.
      </p>
      <section className="rounded-2xl border border-ink-800 bg-ink-900 p-4">
        <ProfileForm initialProfile={profile} submitLabel="Guardar perfil" onSubmit={handleSubmit} />
      </section>
    </div>
  )
}
