import { Capacitor, CapacitorHttp } from '@capacitor/core'
import { CapacitorUpdater } from '@capgo/capacitor-updater'

import { hasActiveSession } from '../db/sessions.repo'

export type UpdateStatus =
  | 'idle'
  | 'unsupported'
  | 'not-configured'
  | 'checking'
  | 'downloading'
  | 'up-to-date'
  | 'ready'
  | 'offline'
  | 'not-found'
  | 'http-error'
  | 'invalid-payload'
  | 'download-error'

export interface UpdateState {
  status: UpdateStatus
  currentVersion: string
  remoteVersion: string | null
  code: number | null
}

const HTTP_TIMEOUT_MS = 15_000

interface ParsedVersion {
  major: number
  minor: number
  patch: number
  prerelease: string[]
  valid: boolean
}

interface PendingBundle {
  id: string
  version: string
}

const INVALID_VERSION: ParsedVersion = {
  major: 0,
  minor: 0,
  patch: 0,
  prerelease: ['invalid'],
  valid: false,
}

function parseVersion(input: string): ParsedVersion {
  if (typeof input !== 'string') {
    return INVALID_VERSION
  }

  let value = input.trim()
  if (value.startsWith('v') || value.startsWith('V')) {
    value = value.slice(1)
  }

  const plusIndex = value.indexOf('+')
  if (plusIndex >= 0) {
    value = value.slice(0, plusIndex)
  }

  const dashIndex = value.indexOf('-')
  const core = dashIndex >= 0 ? value.slice(0, dashIndex) : value
  const prereleaseRaw = dashIndex >= 0 ? value.slice(dashIndex + 1) : ''

  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(core)
  if (!match) {
    return INVALID_VERSION
  }

  const major = Number(match[1])
  const minor = Number(match[2])
  const patch = Number(match[3])

  if (
    !Number.isSafeInteger(major) ||
    !Number.isSafeInteger(minor) ||
    !Number.isSafeInteger(patch)
  ) {
    return INVALID_VERSION
  }

  const prerelease =
    prereleaseRaw.length > 0 && !prereleaseRaw.startsWith('+')
      ? prereleaseRaw.split('.')
      : []

  return { major, minor, patch, prerelease, valid: true }
}

function comparePrerelease(a: string[], b: string[]): number {
  if (a.length === 0 && b.length === 0) {
    return 0
  }
  if (a.length === 0) {
    return 1
  }
  if (b.length === 0) {
    return -1
  }

  const length = Math.max(a.length, b.length)
  for (let i = 0; i < length; i++) {
    const ai = a[i]
    const bi = b[i]
    if (ai === undefined) {
      return -1
    }
    if (bi === undefined) {
      return 1
    }
    if (ai === bi) {
      continue
    }

    const aNumeric = /^\d+$/.test(ai)
    const bNumeric = /^\d+$/.test(bi)

    if (aNumeric && bNumeric) {
      const difference = Number(ai) - Number(bi)
      if (difference !== 0) {
        return difference > 0 ? 1 : -1
      }
      continue
    }

    if (aNumeric) {
      return -1
    }
    if (bNumeric) {
      return 1
    }

    return ai > bi ? 1 : -1
  }

  return 0
}

export function compareVersions(a: string, b: string): number {
  const left = parseVersion(a)
  const right = parseVersion(b)

  if (left.major !== right.major) {
    return left.major > right.major ? 1 : -1
  }
  if (left.minor !== right.minor) {
    return left.minor > right.minor ? 1 : -1
  }
  if (left.patch !== right.patch) {
    return left.patch > right.patch ? 1 : -1
  }

  return comparePrerelease(left.prerelease, right.prerelease)
}

export function readUpdatePayload(
  data: unknown,
): { version: string; url: string; checksum: string } | null {
  let value: unknown = data

  if (typeof value === 'string') {
    try {
      value = JSON.parse(value) as unknown
    } catch {
      return null
    }
  }

  if (value === null || typeof value !== 'object') {
    return null
  }

  const record = value as Record<string, unknown>
  const version = record.version
  const url = record.url
  const checksum = record.checksum

  if (typeof version !== 'string' || version.trim().length === 0) {
    return null
  }
  if (typeof url !== 'string' || url.trim().length === 0) {
    return null
  }
  if (!url.startsWith('https://')) {
    return null
  }
  // Capgo v9 exige el SHA-256 del zip: sin checksum, download() se rechaza.
  if (typeof checksum !== 'string' || !/^[a-fA-F0-9]{64}$/.test(checksum.trim())) {
    return null
  }

  return { version, url, checksum: checksum.trim().toLowerCase() }
}

/** Alias histórico: el lector acepta objetos ya parseados o strings JSON crudos. */
export const parseUpdatePayload = readUpdatePayload

export function getCurrentVersion(): string {
  return typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.0.0'
}

let state: UpdateState = {
  status: 'idle',
  currentVersion: getCurrentVersion(),
  remoteVersion: null,
  code: null,
}

let pendingBundle: PendingBundle | null = null
let inFlight: Promise<UpdateState> | null = null
const listeners = new Set<() => void>()

function updateState(patch: Partial<UpdateState>): UpdateState {
  const nextState: UpdateState = { ...state, ...patch }
  if (nextState.status !== 'http-error') {
    nextState.code = null
  }
  state = nextState
  listeners.forEach((listener) => listener())
  return state
}

export function getSnapshot(): UpdateState {
  return state
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getPendingUpdate(): PendingBundle | null {
  return pendingBundle
}

export function hasPendingUpdate(): boolean {
  return pendingBundle !== null
}

function isNative(): boolean {
  try {
    return Capacitor.isNativePlatform()
  } catch {
    return false
  }
}

function updateUrl(optionsUrl?: string): string {
  return (optionsUrl ?? import.meta.env.VITE_UPDATE_URL ?? '').trim()
}

async function runCheck(
  url: string,
  localVersion: string,
): Promise<UpdateState> {
  updateState({ status: 'checking', remoteVersion: null })

  let response
  try {
    response = await CapacitorHttp.get({
      url,
      connectTimeout: HTTP_TIMEOUT_MS,
      readTimeout: HTTP_TIMEOUT_MS,
      headers: { Accept: 'application/json' },
    })
  } catch {
    // Solo una excepción real de red/timeout del GET se considera "offline".
    return updateState({ status: 'offline' })
  }

  if (response.status === 404) {
    return updateState({ status: 'not-found' })
  }

  if (response.status < 200 || response.status >= 300) {
    return updateState({ status: 'http-error', code: response.status })
  }

  const payload = readUpdatePayload(response.data)
  if (payload === null) {
    return updateState({ status: 'invalid-payload' })
  }

  updateState({ remoteVersion: payload.version })

  if (compareVersions(payload.version, localVersion) <= 0) {
    return updateState({ status: 'up-to-date' })
  }

  updateState({ status: 'downloading' })

  try {
    const bundle = await CapacitorUpdater.download({
      url: payload.url,
      version: payload.version,
      checksum: payload.checksum,
    })

    pendingBundle = { id: bundle.id, version: bundle.version }
    return updateState({ status: 'ready' })
  } catch {
    return updateState({ status: 'download-error' })
  }
}

export async function checkForUpdate(
  options: { url?: string; version?: string } = {},
): Promise<UpdateState> {
  try {
    if (!isNative()) {
      return updateState({ status: 'unsupported' })
    }

    // Ya hay un bundle descargado: no lo descargues otra vez ni ocultes el banner.
    if (pendingBundle !== null) {
      return updateState({
        status: 'ready',
        remoteVersion: pendingBundle.version,
      })
    }

    const url = updateUrl(options.url)
    if (url.length === 0) {
      return updateState({ status: 'not-configured' })
    }

    if (inFlight !== null) {
      return inFlight
    }

    const localVersion = options.version ?? getCurrentVersion()
    const promise = runCheck(url, localVersion).finally(() => {
      if (inFlight === promise) {
        inFlight = null
      }
    })
    inFlight = promise
    return promise
  } catch {
    return updateState({ status: 'offline' })
  }
}

export async function applyPendingUpdate(): Promise<
  'applied' | 'nothing' | 'blocked-session'
> {
  if (pendingBundle === null) {
    return 'nothing'
  }

  try {
    const active = await hasActiveSession()
    if (active) {
      return 'blocked-session'
    }
  } catch {
    // A failed read must not block the explicit update request.
  }

  const bundle = pendingBundle

  try {
    updateState({ status: 'ready', remoteVersion: bundle.version })
    void CapacitorUpdater.set({ id: bundle.id }).catch(() => {})
    return 'applied'
  } catch {
    return 'nothing'
  }
}

export function notifyReady(): void {
  if (!isNative()) {
    return
  }
  try {
    void CapacitorUpdater.notifyAppReady().catch(() => {})
  } catch {
    // never throw
  }
}

export function initAppUpdater(): void {
  try {
    if (!isNative()) {
      return
    }
    if (updateUrl().length === 0) {
      return
    }
    void checkForUpdate()
  } catch {
    // never throw
  }
}

/** Solo para pruebas: restaura el estado en memoria del módulo. */
export function __resetUpdateStateForTests(): void {
  state = {
    status: 'idle',
    currentVersion: getCurrentVersion(),
    remoteVersion: null,
    code: null,
  }
  pendingBundle = null
  inFlight = null
  listeners.forEach((listener) => listener())
}
