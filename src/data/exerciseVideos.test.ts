import { describe, expect, it } from 'vitest'
import { EXERCISE_CATALOG } from './exerciseCatalog'
import {
  EXERCISE_YOUTUBE_IDS,
  getExerciseYoutubeId,
  youtubeEmbedUrl,
  youtubeThumbnailUrl,
  youtubeWatchUrl,
} from './exerciseVideos'

const SAMPLE_ID = 'dQw4w9WgXcQ'

describe('exercise videos map', () => {
  it('has exactly the 46 exercise catalog ids as keys', () => {
    const catalogIds = EXERCISE_CATALOG.map(({ id }) => id)
    const mapKeys = Object.keys(EXERCISE_YOUTUBE_IDS)

    expect(catalogIds).toHaveLength(46)
    expect(mapKeys).toHaveLength(46)
    expect(new Set(mapKeys)).toEqual(new Set(catalogIds))
  })

  it('only stores undefined or 11-character YouTube ids', () => {
    for (const [exerciseId, youtubeId] of Object.entries(EXERCISE_YOUTUBE_IDS)) {
      if (youtubeId === undefined) continue
      expect(
        /^[A-Za-z0-9_-]{11}$/.test(youtubeId),
        `${exerciseId} has invalid youtube id ${youtubeId}`,
      ).toBe(true)
    }
  })

  it('returns the exact thumbnail, embed and watch urls', () => {
    expect(youtubeThumbnailUrl(SAMPLE_ID)).toBe(
      'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    )
    expect(youtubeEmbedUrl(SAMPLE_ID)).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1&autoplay=1&playsinline=1',
    )
    expect(youtubeWatchUrl(SAMPLE_ID)).toBe(
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    )
  })

  it('encodes the youtube id in every helper', () => {
    expect(youtubeThumbnailUrl('a/b')).toBe('https://img.youtube.com/vi/a%2Fb/hqdefault.jpg')
    expect(youtubeEmbedUrl('a/b')).toContain('/embed/a%2Fb?rel=0&modestbranding=1&autoplay=1&playsinline=1')
    expect(youtubeWatchUrl('a/b')).toBe('https://www.youtube.com/watch?v=a%2Fb')
  })

  it('getExerciseYoutubeId matches the literal map for every catalog id', () => {
    for (const { id } of EXERCISE_CATALOG) {
      expect(getExerciseYoutubeId(id)).toBe(EXERCISE_YOUTUBE_IDS[id])
    }
  })
})
