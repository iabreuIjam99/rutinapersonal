import { describe, expect, it } from 'vitest'
import { PROGRAMS } from './programs'
import {
  PROGRAM_PROGRESS_STORAGE_KEY,
  completedSessionsForProgram,
  enrollInProgram,
  findNextProgramSession,
  isProgramSessionCompleted,
  loadProgramProgress,
  markProgramSessionCompleted,
  programSessionKey,
  saveProgramProgress,
  type ProgramProgress,
} from './programProgress'

function storageWith(value: string | null): Pick<Storage, 'getItem' | 'setItem'> {
  let stored = value
  return {
    getItem: () => stored,
    setItem: (_key, next) => {
      stored = next
    },
  }
}

const cuerpo = PROGRAMS.find((program) => program.id === 'cuerpo-completo-casa')
const titan = PROGRAMS.find((program) => program.id === 'titan-core-espalda')

if (!cuerpo || !titan) {
  throw new Error('Expected seeded programs for progress tests')
}

describe('programProgress', () => {
  it('returns empty progress for missing, corrupt and malformed storage', () => {
    expect(loadProgramProgress(storageWith(null))).toEqual({
      enrolledProgramId: null,
      completedSessionKeys: [],
    })
    expect(loadProgramProgress(storageWith('{oops'))).toEqual({
      enrolledProgramId: null,
      completedSessionKeys: [],
    })
    expect(loadProgramProgress(storageWith(JSON.stringify({ nope: true })))).toEqual({
      enrolledProgramId: null,
      completedSessionKeys: [],
    })
    expect(
      loadProgramProgress(
        storageWith(
          JSON.stringify({ enrolledProgramId: 7, completedSessionKeys: ['a:b', 2, ''] }),
        ),
      ),
    ).toEqual({
      enrolledProgramId: null,
      completedSessionKeys: ['a:b'],
    })
  })

  it('roundtrips progress under the exact storage key', () => {
    let stored: string | null = null
    const storage = {
      getItem: () => stored,
      setItem: (key: string, value: string) => {
        expect(key).toBe(PROGRAM_PROGRESS_STORAGE_KEY)
        stored = value
      },
    }

    const progress: ProgramProgress = {
      enrolledProgramId: 'cuerpo-completo-casa',
      completedSessionKeys: ['cuerpo-completo-casa:w1-s1'],
    }

    expect(saveProgramProgress(progress, storage)).toBe(true)
    expect(stored).toBe(JSON.stringify(progress))
    expect(loadProgramProgress(storage)).toEqual(progress)
  })

  it('preserves completed keys when enrolling in another program', () => {
    const storage = storageWith(null)

    const enrolledA = enrollInProgram('cuerpo-completo-casa', storage)
    expect(enrolledA.enrolledProgramId).toBe('cuerpo-completo-casa')

    const afterFirst = markProgramSessionCompleted('cuerpo-completo-casa', 'w1-s1', storage)
    const afterSecond = markProgramSessionCompleted('cuerpo-completo-casa', 'w1-s2', storage)

    expect(afterFirst.completedSessionKeys).toEqual(['cuerpo-completo-casa:w1-s1'])
    expect(afterSecond.completedSessionKeys).toEqual([
      'cuerpo-completo-casa:w1-s1',
      'cuerpo-completo-casa:w1-s2',
    ])

    const enrolledB = enrollInProgram('titan-core-espalda', storage)
    expect(enrolledB).toEqual({
      enrolledProgramId: 'titan-core-espalda',
      completedSessionKeys: ['cuerpo-completo-casa:w1-s1', 'cuerpo-completo-casa:w1-s2'],
    })
    expect(loadProgramProgress(storage)).toEqual(enrolledB)
  })

  it('marks sessions idempotently using the exact key format', () => {
    const storage = storageWith(null)
    enrollInProgram('cuerpo-completo-casa', storage)

    const once = markProgramSessionCompleted('cuerpo-completo-casa', 'w1-s1', storage)
    const twice = markProgramSessionCompleted('cuerpo-completo-casa', 'w1-s1', storage)

    expect(programSessionKey('cuerpo-completo-casa', 'w1-s1')).toBe('cuerpo-completo-casa:w1-s1')
    expect(once.completedSessionKeys).toEqual(['cuerpo-completo-casa:w1-s1'])
    expect(twice.completedSessionKeys).toEqual(['cuerpo-completo-casa:w1-s1'])
    expect(isProgramSessionCompleted(twice, 'cuerpo-completo-casa', 'w1-s1')).toBe(true)
    expect(isProgramSessionCompleted(twice, 'cuerpo-completo-casa', 'w1-s2')).toBe(false)
  })

  it('finds the next pending session and returns null when complete', () => {
    const firstWeek = cuerpo.weeks[0]
    const firstSession = firstWeek?.sessions[0]
    if (!firstWeek || !firstSession) {
      throw new Error('Expected first session in seeded program')
    }

    let progress: ProgramProgress = {
      enrolledProgramId: cuerpo.id,
      completedSessionKeys: [],
    }

    expect(findNextProgramSession(cuerpo, progress)).toEqual({
      week: firstWeek,
      session: firstSession,
    })

    for (const week of cuerpo.weeks) {
      for (const session of week.sessions) {
        progress = {
          ...progress,
          completedSessionKeys: [
            ...progress.completedSessionKeys,
            programSessionKey(cuerpo.id, session.id),
          ],
        }
      }
    }

    expect(findNextProgramSession(cuerpo, progress)).toBeNull()
  })

  it('counts only current program sessions and ignores orphan keys', () => {
    const progress: ProgramProgress = {
      enrolledProgramId: cuerpo.id,
      completedSessionKeys: [
        programSessionKey(cuerpo.id, 'w1-s1'),
        programSessionKey(cuerpo.id, 'w2-s2'),
        programSessionKey(cuerpo.id, 'not-real'),
        programSessionKey(titan.id, 'w1-s1'),
        'orphan',
      ],
    }

    expect(completedSessionsForProgram(cuerpo, progress)).toBe(2)
  })

  it('does not throw when storage getItem/setItem fail', () => {
    const unavailable = {
      getItem: () => {
        throw new DOMException('Denied')
      },
      setItem: () => {
        throw new DOMException('Denied')
      },
    } as unknown as Storage

    expect(() => loadProgramProgress(unavailable)).not.toThrow()
    expect(() => saveProgramProgress({ enrolledProgramId: null, completedSessionKeys: [] }, unavailable)).not.toThrow()
    expect(() => enrollInProgram('cuerpo-completo-casa', unavailable)).not.toThrow()
    expect(() => markProgramSessionCompleted('cuerpo-completo-casa', 'w1-s1', unavailable)).not.toThrow()

    expect(loadProgramProgress(unavailable)).toEqual({ enrolledProgramId: null, completedSessionKeys: [] })
    expect(saveProgramProgress({ enrolledProgramId: null, completedSessionKeys: [] }, unavailable)).toBe(false)
    expect(enrollInProgram('cuerpo-completo-casa', unavailable)).toEqual({
      enrolledProgramId: 'cuerpo-completo-casa',
      completedSessionKeys: [],
    })
    expect(markProgramSessionCompleted('cuerpo-completo-casa', 'w1-s1', unavailable)).toEqual({
      enrolledProgramId: null,
      completedSessionKeys: ['cuerpo-completo-casa:w1-s1'],
    })
  })
})
