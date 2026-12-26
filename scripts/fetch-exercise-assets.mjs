#!/usr/bin/env node
/**
 * Descarga las fotos de técnica de yuhonas/free-exercise-db
 * (dataset y fotos: Unlicense / dominio público) a `public/exercises/<exerciseId>/`.
 *
 * build-time only — the app never fetches at runtime.
 *
 * Uso:
 *   node scripts/fetch-exercise-assets.mjs [--force]
 *
 * Sin `--force` los archivos ya presentes se conservan (idempotente).
 */

import { mkdir, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAW = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main'
const CATALOG_URL = `${RAW}/dist/exercises.json`
// Espejo exacto de `datasetId` en `src/data/exerciseCatalog.ts`.
// `calentamiento` y los ejercicios locales con diagrama quedan fuera a
// propósito: no tienen datasetId y este script no debe descargarlos.
const EXERCISES = {
  'sentadilla-goblet': 'Goblet_Squat',
  'remo-una-mano': 'One-Arm_Dumbbell_Row',
  'press-suelo': 'Dumbbell_Floor_Press',
  'flexiones-tabla': 'Pushups',
  'plancha-core': 'Plank',
  'rueda-abdominal': 'Ab_Roller',
  'flexion-inclinada': 'Incline_Push-Up',
  'flexion-abierta': 'Push-Up_Wide',
  'remo-inclinado': 'Bent_Over_Two-Dumbbell_Row',
  'remo-kettlebell': 'One-Arm_Kettlebell_Row',
  superman: 'Superman',
  'press-militar': 'Standing_Dumbbell_Press',
  'elevacion-lateral': 'Side_Lateral_Raise',
  'elevacion-escapular': 'Dumbbell_Scaption',
  'rotacion-externa': 'External_Rotation',
  'apertura-banda': 'Band_Pull_Apart',
  'curl-biceps': 'Dumbbell_Bicep_Curl',
  'curl-martillo': 'Hammer_Curls',
  'curl-alterno': 'Dumbbell_Alternate_Bicep_Curl',
  'flexion-cerrada': 'Push-Ups_-_Close_Triceps_Position',
  'extension-triceps': 'Standing_Dumbbell_Triceps_Extension',
  'patada-triceps': 'Tricep_Dumbbell_Kickback',
  'extension-triceps-tumbado': 'Lying_Dumbbell_Tricep_Extension',
  cocoon: 'Cocoons',
  'bicho-muerto': 'Dead_Bug',
  'crunch-inverso': 'Reverse_Crunch',
  bicicleta: 'Air_Bike',
  'giro-ruso': 'Russian_Twist',
  'inclinacion-lateral': 'Dumbbell_Side_Bend',
  sentadilla: 'Bodyweight_Squat',
  'sentadilla-mancuernas': 'Dumbbell_Squat',
  zancadas: 'Dumbbell_Lunges',
  'sentadilla-bulgara': 'Split_Squat_with_Dumbbells',
  'subida-rodilla': 'Step-up_with_Knee_Raise',
  'peso-muerto-rumano': 'Stiff-Legged_Dumbbell_Deadlift',
  'puente-una-pierna': 'Single_Leg_Glute_Bridge',
  'puente-gluteo': 'Butt_Lift_Bridge',
  'extension-cadera-banda': 'Hip_Extension_with_Bands',
  'buenos-dias-banda': 'Band_Good_Morning',
}
const FRAMES = ['0.jpg', '1.jpg']
const MIN_JPEG_BYTES = 10_000

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const outputRoot = join(projectRoot, 'public', 'exercises')
const force = process.argv.includes('--force')
const total = Object.keys(EXERCISES).length * FRAMES.length

let done = 0
let failed = 0
let catalogIdPromise = null

function isJpeg(buffer) {
  return buffer.length > MIN_JPEG_BYTES && buffer[0] === 0xff && buffer[1] === 0xd8
}

function toKb(bytes) {
  return Math.round(bytes / 1024)
}

async function download(url) {
  const response = await fetch(url)
  if (!response.ok) {
    return { status: response.status, buffer: null }
  }
  return { status: response.status, buffer: Buffer.from(await response.arrayBuffer()) }
}

async function resolveFloorPressId() {
  const response = await fetch(CATALOG_URL)
  if (!response.ok) {
    throw new Error(`catalogo ${CATALOG_URL} -> ${response.status}`)
  }
  const catalog = await response.json()
  const match =
    catalog.find((exercise) => exercise.name === 'Dumbbell Floor Press') ??
    catalog.find(
      (exercise) => /floor press/i.test(exercise.name) && exercise.equipment === 'dumbbell',
    )
  if (!match || typeof match.id !== 'string' || match.id.length === 0) {
    throw new Error('el catalogo no contiene Dumbbell Floor Press')
  }
  return match.id
}

async function fetchFrame(exerciseId, dbId, frame) {
  const primary = await download(`${RAW}/exercises/${encodeURIComponent(dbId)}/${frame}`)
  if (primary.buffer || exerciseId !== 'press-suelo') {
    return primary
  }

  catalogIdPromise ??= resolveFloorPressId()
  const catalogId = await catalogIdPromise
  if (catalogId === dbId) {
    return primary
  }

  console.log(`note ${exerciseId}: fallback catalogo -> ${catalogId}`)
  return download(`${RAW}/exercises/${encodeURIComponent(catalogId)}/${frame}`)
}

async function fetchExercise(exerciseId, dbId) {
  for (const frame of FRAMES) {
    const directory = join(outputRoot, exerciseId)
    const destination = join(directory, frame)

    try {
      const existing = await stat(destination).catch(() => null)
      if (existing && !force) {
        console.log(`skip ${exerciseId}/${frame} ${toKb(existing.size)} KB (ya existe)`)
        done += 1
        continue
      }

      const { status, buffer } = await fetchFrame(exerciseId, dbId, frame)
      if (!buffer) {
        throw new Error(`HTTP ${status}`)
      }
      if (!isJpeg(buffer)) {
        throw new Error(`respuesta no es un JPEG valido (${buffer.length} bytes)`)
      }

      await mkdir(directory, { recursive: true })
      await writeFile(destination, buffer)
      console.log(`ok ${exerciseId}/${frame} ${toKb(buffer.length)} KB`)
      done += 1
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      console.log(`fail ${exerciseId}/${frame} ${reason}`)
      failed += 1
      process.exitCode = 1
    }
  }
}

async function main() {
  for (const [exerciseId, dbId] of Object.entries(EXERCISES)) {
    await fetchExercise(exerciseId, dbId)
  }

  console.log(`done ${done}/${total}`)
  if (failed > 0) {
    console.log(`failed ${failed}/${total}`)
  }
}

await main()
