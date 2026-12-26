import { describe, expect, it } from 'vitest'
import {
  exerciseDiagramSource,
  exerciseMedia,
  exercisePhotoSources,
} from './exercisePhotos'

const BENCH_IDS = [
  'press-inclinado-banco',
  'remo-una-mano-banco',
  'press-hombros-sentado-banco',
  'curl-predicador-banco',
  'extension-triceps-sentado-banco',
  'sentadilla-banco-copa',
] as const

describe('exercisePhotoSources', () => {
  it('calentamiento no tiene fotos ni diagrama', () => {
    expect(exercisePhotoSources('calentamiento')).toBeNull()
    expect(exerciseDiagramSource('calentamiento')).toBeNull()
    expect(exerciseMedia('calentamiento')).toEqual({ kind: 'svg' })
  })

  it.each(BENCH_IDS)('%s usa un diagrama local único', (id) => {
    expect(exercisePhotoSources(id)).toBeNull()
    expect(exerciseDiagramSource(id)).toBe(`/exercises/${id}/diagram.jpg`)
    expect(exerciseMedia(id)).toEqual({
      kind: 'diagram',
      src: `/exercises/${id}/diagram.jpg`,
    })
  })

  it.each([
    'sentadilla-goblet',
    'remo-una-mano',
    'press-suelo',
    'flexiones-tabla',
    'plancha-core',
    'rueda-abdominal',
  ] as const)('%s devuelve dos rutas locales', (id) => {
    expect(exercisePhotoSources(id)).toEqual([`/exercises/${id}/0.jpg`, `/exercises/${id}/1.jpg`])
    expect(exerciseDiagramSource(id)).toBeNull()
    expect(exerciseMedia(id)).toEqual({
      kind: 'frames',
      sources: [`/exercises/${id}/0.jpg`, `/exercises/${id}/1.jpg`],
    })
  })
})
