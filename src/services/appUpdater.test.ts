import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  isNativePlatform: vi.fn<() => boolean>(),
  httpGet: vi.fn(),
  download: vi.fn(),
  set: vi.fn(),
  notifyAppReady: vi.fn(),
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: mocks.isNativePlatform },
  CapacitorHttp: { get: mocks.httpGet },
}))

vi.mock('@capgo/capacitor-updater', () => ({
  CapacitorUpdater: {
    download: mocks.download,
    set: mocks.set,
    notifyAppReady: mocks.notifyAppReady,
  },
}))

import {
  __resetUpdateStateForTests,
  applyPendingUpdate,
  checkForUpdate,
  compareVersions,
  getPendingUpdate,
  getSnapshot,
  hasPendingUpdate,
  initAppUpdater,
  notifyReady,
  parseUpdatePayload,
  readUpdatePayload,
} from './appUpdater'
import { addSession } from '../db/sessions.repo'
import { resetDatabase } from '../db/testing'

const UPDATE_URL = 'https://example.com/update.json'
const BUNDLE_URL = 'https://example.com/dist.zip'
const BUNDLE_CHECKSUM =
  'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
const LOCAL_VERSION = '0.1.0'

function payload(version = '0.2.0'): {
  version: string
  url: string
  checksum: string
} {
  return { version, url: BUNDLE_URL, checksum: BUNDLE_CHECKSUM }
}

beforeEach(async () => {
  vi.clearAllMocks()
  vi.unstubAllEnvs()
  __resetUpdateStateForTests()
  await resetDatabase()

  mocks.isNativePlatform.mockReturnValue(true)
  mocks.httpGet.mockResolvedValue({ status: 200, data: payload() })
  mocks.download.mockResolvedValue({
    id: 'bundle-1',
    version: '0.2.0',
    downloaded: true,
    active: false,
  })
  mocks.set.mockReturnValue(new Promise(() => {}))
  mocks.notifyAppReady.mockResolvedValue(undefined)
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('compareVersions', () => {
  test('ordena por major, minor y patch', () => {
    expect(compareVersions('0.1.0', '0.2.0')).toBe(-1)
    expect(compareVersions('0.10.0', '0.9.9')).toBe(1)
    expect(compareVersions('1.0.0', '1.0.0')).toBe(0)
  })

  test('un prerelease es menor que la release', () => {
    expect(compareVersions('1.0.0-beta.1', '1.0.0')).toBe(-1)
    expect(compareVersions('1.0.0', '1.0.0-beta.1')).toBe(1)
    expect(compareVersions('1.0.0-beta.1', '1.0.0-beta.2')).toBe(-1)
  })

  test('acepta prefijo v e ignora build metadata', () => {
    expect(compareVersions('v1.2.3', '1.2.3')).toBe(0)
    expect(compareVersions('1.2.3+build.7', '1.2.3')).toBe(0)
  })

  test('una entrada inválida nunca se considera actualización', () => {
    expect(compareVersions('garbage', '0.0.0')).toBeLessThan(0)
    expect(compareVersions('0.0.0', 'garbage')).toBeGreaterThan(0)
    expect(compareVersions('garbage', 'garbage')).toBe(0)
  })
})

describe('parseUpdatePayload', () => {
  test('acepta un objeto con version y url', () => {
    expect(parseUpdatePayload(payload())).toEqual(payload())
  })

  test('acepta un string JSON', () => {
    expect(parseUpdatePayload(JSON.stringify(payload()))).toEqual(payload())
  })

  test('readUpdatePayload acepta objeto y string JSON crudo', () => {
    expect(readUpdatePayload(payload())).toEqual(payload())
    expect(readUpdatePayload(JSON.stringify(payload()))).toEqual(payload())
  })

  test('rechaza null, JSON inválido y campos vacíos', () => {
    expect(parseUpdatePayload(null)).toBeNull()
    expect(parseUpdatePayload('{')).toBeNull()
    expect(parseUpdatePayload({ version: '', url: BUNDLE_URL })).toBeNull()
    expect(parseUpdatePayload({ version: '0.2.0', url: '' })).toBeNull()
    expect(parseUpdatePayload({ version: '0.2.0' })).toBeNull()
  })

  test('exige un checksum SHA-256 válido', () => {
    expect(
      parseUpdatePayload({ version: '0.2.0', url: BUNDLE_URL }),
    ).toBeNull()
    expect(
      parseUpdatePayload({ version: '0.2.0', url: BUNDLE_URL, checksum: '' }),
    ).toBeNull()
    expect(
      parseUpdatePayload({
        version: '0.2.0',
        url: BUNDLE_URL,
        checksum: 'abc123',
      }),
    ).toBeNull()
    expect(
      parseUpdatePayload({
        version: '0.2.0',
        url: BUNDLE_URL,
        checksum: BUNDLE_CHECKSUM.toUpperCase(),
      }),
    ).toEqual(payload())
  })

  test('exige que la url sea https', () => {
    expect(parseUpdatePayload({ version: '0.2.0', url: 'http://example.com/dist.zip' })).toBeNull()
    expect(parseUpdatePayload({ version: '0.2.0', url: 'ftp://example.com/dist.zip' })).toBeNull()
  })
})

describe('checkForUpdate', () => {
  test('en web devuelve unsupported sin red', async () => {
    mocks.isNativePlatform.mockReturnValue(false)

    const state = await checkForUpdate({ url: UPDATE_URL })

    expect(state.status).toBe('unsupported')
    expect(mocks.httpGet).not.toHaveBeenCalled()
  })

  test('sin URL configurada devuelve not-configured', async () => {
    const state = await checkForUpdate({ url: '' })

    expect(state.status).toBe('not-configured')
    expect(mocks.httpGet).not.toHaveBeenCalled()
  })

  test('remoto igual o menor devuelve up-to-date sin descargar', async () => {
    mocks.httpGet.mockResolvedValueOnce({ status: 200, data: payload('0.1.0') })

    const equal = await checkForUpdate({ url: UPDATE_URL, version: LOCAL_VERSION })
    expect(equal.status).toBe('up-to-date')
    expect(mocks.download).not.toHaveBeenCalled()

    mocks.httpGet.mockResolvedValueOnce({ status: 200, data: payload('0.0.9') })
    const lower = await checkForUpdate({ url: UPDATE_URL, version: LOCAL_VERSION })
    expect(lower.status).toBe('up-to-date')
    expect(mocks.download).not.toHaveBeenCalled()
  })

  test('remoto mayor descarga con timeouts y guarda el bundle', async () => {
    const state = await checkForUpdate({ url: UPDATE_URL, version: LOCAL_VERSION })

    expect(mocks.httpGet).toHaveBeenCalledWith({
      url: UPDATE_URL,
      connectTimeout: 15000,
      readTimeout: 15000,
      headers: { Accept: 'application/json' },
    })
    expect(mocks.download).toHaveBeenCalledWith({
      url: BUNDLE_URL,
      version: '0.2.0',
      checksum: BUNDLE_CHECKSUM,
    })
    expect(state.status).toBe('ready')
    expect(state.remoteVersion).toBe('0.2.0')
    expect(getPendingUpdate()).toEqual({ id: 'bundle-1', version: '0.2.0' })
    expect(hasPendingUpdate()).toBe(true)
  })

  test('acepta data como string JSON (content-type octet-stream)', async () => {
    mocks.httpGet.mockResolvedValueOnce({
      status: 200,
      data: JSON.stringify(payload()),
    })

    const state = await checkForUpdate({ url: UPDATE_URL, version: LOCAL_VERSION })

    expect(state.status).toBe('ready')
    expect(mocks.download).toHaveBeenCalledTimes(1)
  })

  test('un rechazo de red devuelve offline sin lanzar', async () => {
    mocks.httpGet.mockRejectedValueOnce(new Error('network down'))

    await expect(checkForUpdate({ url: UPDATE_URL })).resolves.toMatchObject({
      status: 'offline',
    })
  })

  test('404 devuelve not-found', async () => {
    mocks.httpGet.mockResolvedValueOnce({ status: 404, data: '' })

    await expect(checkForUpdate({ url: UPDATE_URL })).resolves.toMatchObject({
      status: 'not-found',
    })
    expect(mocks.download).not.toHaveBeenCalled()
  })

  test('un error HTTP >=400 devuelve http-error con el código', async () => {
    mocks.httpGet.mockResolvedValueOnce({ status: 500, data: payload() })

    await expect(checkForUpdate({ url: UPDATE_URL })).resolves.toMatchObject({
      status: 'http-error',
      code: 500,
    })
    expect(mocks.download).not.toHaveBeenCalled()
  })

  test('una redirección no seguida es http-error, no offline', async () => {
    mocks.httpGet.mockResolvedValueOnce({ status: 302, data: '' })

    await expect(checkForUpdate({ url: UPDATE_URL })).resolves.toMatchObject({
      status: 'http-error',
      code: 302,
    })
  })

  test('un 200 con payload inválido devuelve invalid-payload', async () => {
    mocks.httpGet.mockResolvedValueOnce({
      status: 200,
      data: { version: '0.2.0', url: 'http://not-secure.example.com/dist.zip' },
    })

    await expect(checkForUpdate({ url: UPDATE_URL })).resolves.toMatchObject({
      status: 'invalid-payload',
    })
  })

  test('rechaza un manifiesto sin checksum y no intenta descargar', async () => {
    mocks.httpGet.mockResolvedValueOnce({
      status: 200,
      data: { version: '0.2.0', url: BUNDLE_URL },
    })

    await expect(
      checkForUpdate({ url: UPDATE_URL, version: LOCAL_VERSION }),
    ).resolves.toMatchObject({ status: 'invalid-payload' })
    expect(mocks.download).not.toHaveBeenCalled()
  })

  test('un fallo de descarga no se reporta como offline', async () => {
    mocks.download.mockRejectedValueOnce(new Error('download failed'))

    const state = await checkForUpdate({ url: UPDATE_URL, version: LOCAL_VERSION })

    expect(state.status).toBe('download-error')
    expect(hasPendingUpdate()).toBe(false)
  })

  test('con un bundle pendiente no vuelve a descargar ni oculta el banner', async () => {
    await checkForUpdate({ url: UPDATE_URL, version: LOCAL_VERSION })
    expect(mocks.download).toHaveBeenCalledTimes(1)

    mocks.httpGet.mockClear()
    const state = await checkForUpdate({ url: UPDATE_URL, version: LOCAL_VERSION })

    expect(state.status).toBe('ready')
    expect(state.remoteVersion).toBe('0.2.0')
    expect(mocks.httpGet).not.toHaveBeenCalled()
    expect(mocks.download).toHaveBeenCalledTimes(1)
  })

  test('evita chequeos concurrentes', async () => {
    let resolveGet!: (value: unknown) => void
    mocks.httpGet.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveGet = resolve
      }),
    )

    const first = checkForUpdate({ url: UPDATE_URL, version: LOCAL_VERSION })
    const second = checkForUpdate({ url: UPDATE_URL, version: LOCAL_VERSION })

    expect(mocks.httpGet).toHaveBeenCalledTimes(1)

    resolveGet({ status: 200, data: payload('0.1.0') })
    const [firstState, secondState] = await Promise.all([first, second])

    expect(firstState.status).toBe('up-to-date')
    expect(secondState.status).toBe('up-to-date')
  })
})

describe('applyPendingUpdate', () => {
  test('sin pendiente devuelve nothing', async () => {
    await expect(applyPendingUpdate()).resolves.toBe('nothing')
    expect(mocks.set).not.toHaveBeenCalled()
  })

  test('con pendiente llama set con el id', async () => {
    await checkForUpdate({ url: UPDATE_URL, version: LOCAL_VERSION })

    await expect(applyPendingUpdate()).resolves.toBe('applied')
    expect(mocks.set).toHaveBeenCalledWith({ id: 'bundle-1' })
  })

  test('con una sesión activa en Dexie devuelve blocked-session y no llama set', async () => {
    await checkForUpdate({ url: UPDATE_URL, version: LOCAL_VERSION })
    await addSession({
      id: 'active-session',
      date: '2026-01-01',
      startedAt: Date.now(),
      finishedAt: null,
      phaseId: 'adaptacion',
      status: 'active',
      totalSets: 1,
      completedSets: 0,
      durationSeconds: 0,
    })

    await expect(applyPendingUpdate()).resolves.toBe('blocked-session')
    expect(mocks.set).not.toHaveBeenCalled()
  })
})

describe('notifyReady', () => {
  test('en nativo llama a notifyAppReady', () => {
    notifyReady()
    expect(mocks.notifyAppReady).toHaveBeenCalledTimes(1)
  })

  test('en web no toca el plugin', () => {
    mocks.isNativePlatform.mockReturnValue(false)
    notifyReady()
    expect(mocks.notifyAppReady).not.toHaveBeenCalled()
  })
})

describe('initAppUpdater', () => {
  test('en web no hace nada', () => {
    mocks.isNativePlatform.mockReturnValue(false)
    vi.stubEnv('VITE_UPDATE_URL', UPDATE_URL)

    initAppUpdater()

    expect(mocks.httpGet).not.toHaveBeenCalled()
  })

  test('en nativo con URL lanza un chequeo silencioso', async () => {
    vi.stubEnv('VITE_UPDATE_URL', UPDATE_URL)

    initAppUpdater()

    await vi.waitFor(() => expect(mocks.httpGet).toHaveBeenCalledTimes(1))
    await vi.waitFor(() => expect(getSnapshot().status).toBe('ready'))
  })
})
