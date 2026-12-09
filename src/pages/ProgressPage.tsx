import { useEffect, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Lock } from 'lucide-react'

import { loadDashboard } from '../services/sessionService'
import type { DashboardData } from '../services/sessionService'
import { PHASES, SESSIONS_PER_PHASE } from '../data/routine'
import { loadUserProfile } from '../data/userProfile'
import type { UserProfile } from '../data/userProfile'
import { BMI_CATEGORY_LABELS, IMPACT_LABELS, calculateBmi, getBmiCategory, recommendImpactLevel } from '../engine/bmi'
import { BigButton } from '../components/ui/BigButton'
import { ProgressBar } from '../components/ui/ProgressBar'
import { UpdateBanner } from '../components/UpdateBanner'
import {
  checkForUpdate,
  getSnapshot,
  subscribe,
} from '../services/appUpdater'
import type { UpdateState, UpdateStatus } from '../services/appUpdater'

const updateButtonLabels: Record<UpdateStatus, string> = {
  idle: 'Buscar actualización',
  unsupported: 'Solo disponible en Android',
  'not-configured': 'Actualizaciones no configuradas',
  checking: 'Comprobando…',
  downloading: 'Descargando…',
  'up-to-date': 'Ya tienes la última versión',
  ready: 'Actualización lista',
  offline: 'Sin conexión',
  'not-found': 'Actualización no encontrada (404)',
  'http-error': 'Error del servidor',
  'invalid-payload': 'Manifiesto inválido',
  'download-error': 'No pudimos descargar',
}

const updateStatusMessages: Partial<Record<UpdateStatus, string>> = {
  checking: 'Comprobando si hay una versión nueva…',
  downloading: 'Descargando la nueva versión…',
  'up-to-date': 'Ya tienes la última versión',
  offline: 'Sin conexión. Inténtalo de nuevo.',
  'not-configured': 'Configura VITE_UPDATE_URL para activar las actualizaciones.',
  unsupported: 'Las actualizaciones OTA solo están disponibles en la app Android.',
  ready: 'Nueva versión descargada. Aplícala cuando quieras.',
  'not-found': 'Actualización no encontrada (404)',
  'invalid-payload': 'Manifiesto inválido',
  'download-error': 'No pudimos descargar la actualización. Inténtalo de nuevo.',
}

function httpErrorText(code: number | null): string {
  return `Error del servidor (HTTP ${code ?? '?'})`
}

function updateButtonLabel(state: UpdateState): string {
  return state.status === 'http-error'
    ? httpErrorText(state.code)
    : updateButtonLabels[state.status]
}

export function ProgressPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState(false)
  const [profile] = useState<UserProfile | null>(() => loadUserProfile())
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

  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 text-ink-50">
        <p className="text-sm">No pudimos leer el progreso</p>
        <BigButton variant="secondary" size="lg" onClick={load}>
          Reintentar
        </BigButton>
      </div>
    )
  }

  if (data === null) {
    return <div className="text-ink-400">Cargando progreso</div>
  }

  const updateBusy =
    updateState.status === 'checking' || updateState.status === 'downloading'
  const updateApplied = updateState.status === 'ready'
  const updateMessage =
    updateState.status === 'http-error'
      ? httpErrorText(updateState.code)
      : updateStatusMessages[updateState.status]

  const profileSummary = profile
    ? (() => {
        const bmi = calculateBmi(profile)
        const category = getBmiCategory(bmi)
        const impact = recommendImpactLevel(bmi, profile.age)
        return {
          name: `${profile.firstName} ${profile.lastName}`.trim(),
          badge: `IMC ${bmi.toFixed(1)} · ${BMI_CATEGORY_LABELS[category]} · ${IMPACT_LABELS[impact]} recomendado`,
        }
      })()
    : null

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-ink-50 text-lg font-bold">Progreso</h2>
        <p className="text-ink-400 text-sm">Sesiones totales: {data.completedSessions}</p>
        <p className="text-ink-400 text-sm">
          Racha: {data.streak} día{data.streak === 1 ? '' : 's'}
        </p>
      </div>

      <section aria-label="Mi perfil" className="rounded-xl border border-ink-700 bg-ink-800/50 p-4 flex flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-ink-50 text-sm font-bold">Mi perfil</p>
            {profileSummary ? (
              <>
                <p className="text-ink-200 text-sm">{profileSummary.name}</p>
                <p className="text-ink-400 text-xs">{profileSummary.badge}</p>
              </>
            ) : (
              <p className="text-ink-400 text-xs">Sin perfil guardado. Puedes añadirlo para recibir una recomendación de impacto.</p>
            )}
          </div>
          <Link
            to="/profile"
            state={{ from: '/progress' }}
            className="min-h-[48px] inline-flex items-center text-sm font-semibold text-ember-400 underline underline-offset-4"
          >
            Editar perfil
          </Link>
        </div>
      </section>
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
                <p className="text-ink-50 text-sm font-bold">{phase.label}</p>
                <p className="text-ink-400 text-xs">{phase.tagline}</p>
              </div>
              <div data-testid={`phase-state-${phase.id}`} className="flex items-center gap-2">
                {isCompleted ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-mint-500" aria-hidden="true" />
                    <span className="text-mint-500 text-xs font-bold">Completada</span>
                  </>
                ) : isActual ? (
                  <span className="text-ember-500 text-xs font-bold">En curso</span>
                ) : (
                  <>
                    <Lock className="h-5 w-5 text-ink-400" aria-hidden="true" />
                    <span className="text-ink-400 text-xs font-bold">Bloqueada</span>
                  </>
                )}
              </div>
            </div>
            <ProgressBar value={completed} max={SESSIONS_PER_PHASE} label={phase.label} />
            <p className="text-ink-400 text-xs">
              {completed} de {SESSIONS_PER_PHASE} sesiones
            </p>
          </div>
        )
      })}

      <section
        aria-label="Actualizaciones"
        className="border-t border-ink-700 pt-4 flex flex-col gap-3"
      >
        <p className="text-ink-400 text-xs">Versión {updateState.currentVersion}</p>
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
