#!/usr/bin/env node
/**
 * Verificación manual de los IDs de YouTube configurados en
 * `src/data/exerciseVideos.ts` contra el endpoint oEmbed de YouTube.
 *
 * Uso:
 *   pnpm verify:videos
 *
 * No se ejecuta en `pnpm test`, CI ni `android:sync`: requiere red.
 * Exit code 0 si no hay IDs configurados o todos responden 200; 1 si alguno falla.
 */

import { EXERCISE_YOUTUBE_IDS } from '../src/data/exerciseVideos.ts'

const OEMBED_ENDPOINT = 'https://www.youtube.com/oembed'
const TIMEOUT_MS = 10_000

const configured = Object.entries(EXERCISE_YOUTUBE_IDS).filter(
  ([, youtubeId]) => youtubeId !== undefined && youtubeId !== null,
)

async function checkYoutubeId(youtubeId) {
  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(youtubeId)}`
  const url = `${OEMBED_ENDPOINT}?url=${encodeURIComponent(watchUrl)}&format=json`

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    await response.body?.cancel().catch(() => {})
    if (response.status === 200) {
      return { ok: true }
    }
    return { ok: false, reason: `HTTP ${response.status}` }
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') {
      return { ok: false, reason: 'timeout' }
    }
    const message = error instanceof Error ? error.message : String(error)
    return { ok: false, reason: message }
  }
}

async function main() {
  if (configured.length === 0) {
    console.log('verify:videos: 0 IDs configurados. Nada que verificar.')
    return 0
  }

  const results = new Map()
  let failed = 0

  for (const [exerciseId, youtubeId] of configured) {
    let result = results.get(youtubeId)
    if (result === undefined) {
      result = await checkYoutubeId(youtubeId)
      results.set(youtubeId, result)
    }

    if (result.ok) {
      console.log(`OK ${exerciseId} ${youtubeId}`)
    } else {
      console.log(`FAIL ${exerciseId} ${youtubeId} ${result.reason}`)
      failed += 1
    }
  }

  const passed = configured.length - failed
  console.log(`verify:videos: ${passed}/${configured.length} OK (${results.size} ID(s) único(s))`)
  return failed > 0 ? 1 : 0
}

process.exitCode = await main()
