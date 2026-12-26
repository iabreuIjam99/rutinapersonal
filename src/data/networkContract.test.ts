import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const SRC_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const EXERCISE_VIDEOS_FILE = 'data/exerciseVideos.ts'
const APP_UPDATER_FILE = 'services/appUpdater.ts'

const ALLOWED_YOUTUBE_HOSTS = new Set([
  'img.youtube.com',
  'www.youtube-nocookie.com',
  'www.youtube.com',
])
const SVG_NAMESPACE_PREFIX = 'http://www.w3.org/'

const EXTERNAL_URL_PATTERN = /https?:\/\/[^\s'"`<>()]+/g

interface SourceFile {
  relativePath: string
  content: string
}

function toPosix(path: string): string {
  return path.split(sep).join('/')
}

function isTestFile(fileName: string): boolean {
  return /\.(test|spec)\.[cm]?[jt]sx?$/.test(fileName)
}

function collectSourceFiles(directory: string): SourceFile[] {
  const files: SourceFile[] = []

  for (const entry of readdirSync(directory)) {
    const fullPath = join(directory, entry)
    const stats = statSync(fullPath)

    if (stats.isDirectory()) {
      files.push(...collectSourceFiles(fullPath))
      continue
    }

    if (!/\.(ts|tsx)$/.test(entry) || isTestFile(entry)) continue

    files.push({
      relativePath: toPosix(relative(SRC_DIR, fullPath)),
      content: readFileSync(fullPath, 'utf8'),
    })
  }

  return files
}

function extractExternalUrls(content: string): string[] {
  const matches = content.match(EXTERNAL_URL_PATTERN) ?? []
  return matches.filter((url) => !url.startsWith(SVG_NAMESPACE_PREFIX))
}

describe('network contract', () => {
  const sourceFiles = collectSourceFiles(SRC_DIR)

  it('scans the non-test source tree', () => {
    expect(sourceFiles.length).toBeGreaterThan(0)
    expect(sourceFiles.some(({ relativePath }) => relativePath === EXERCISE_VIDEOS_FILE)).toBe(
      true,
    )
  })

  it('only allows literal external urls in exerciseVideos.ts under the allowed hosts', () => {
    const offenders: string[] = []

    for (const { relativePath, content } of sourceFiles) {
      const urls = extractExternalUrls(content)

      if (relativePath !== EXERCISE_VIDEOS_FILE) {
        for (const url of urls) {
          offenders.push(`${relativePath}: ${url}`)
        }
        continue
      }

      for (const url of urls) {
        let parsed: URL
        try {
          parsed = new URL(url)
        } catch {
          offenders.push(`${relativePath}: unparseable url ${url}`)
          continue
        }

        if (parsed.protocol !== 'https:' || !ALLOWED_YOUTUBE_HOSTS.has(parsed.hostname)) {
          offenders.push(`${relativePath}: disallowed url ${url}`)
        }
      }
    }

    expect(offenders).toEqual([])
  })

  it('appUpdater.ts has no literal external hosts', () => {
    const updaterPath = join(SRC_DIR, APP_UPDATER_FILE)
    expect(existsSync(updaterPath)).toBe(true)

    const content = readFileSync(updaterPath, 'utf8')
    expect(extractExternalUrls(content)).toEqual([])
  })
})
