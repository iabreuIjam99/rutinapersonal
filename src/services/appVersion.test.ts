import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const packageJson = JSON.parse(
  readFileSync(resolve(process.cwd(), 'package.json'), 'utf8'),
) as { version: string }

const buildGradle = readFileSync(
  resolve(process.cwd(), 'android/app/build.gradle'),
  'utf8',
)

describe('app version alignment', () => {
  it('keeps Android versionName equal to package.json for Capgo builtinMinimum', () => {
    expect(buildGradle).toContain(`versionName "${packageJson.version}"`)
  })

  it('keeps the OTA version at or above 1.0.0 (native floor of the installed APK)', () => {
    const [major = 0] = packageJson.version.split('.').map(Number)
    expect(major).toBeGreaterThanOrEqual(1)
  })
})
