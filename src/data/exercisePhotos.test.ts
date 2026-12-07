import { describe, expect, it } from 'vitest'
import { exercisePhotoSources } from './exercisePhotos'

describe('exercisePhotoSources', () => {
  it('calentamiento no tiene fotos', () => {
    expect(exercisePhotoSources('calentamiento')).toBeNull()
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
  })
})
