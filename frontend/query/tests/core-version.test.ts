import { expect, test } from 'vitest'
import {
  canUpdateCoreVersion,
  hasNewerCoreVersion,
} from '../src/ipc/core-version'

test('stable SemVer ignores an optional v and only accepts a higher remote version', () => {
  expect(hasNewerCoreVersion('mihomo', 'v0.22.0', '0.22.0')).toBe(false)
  expect(hasNewerCoreVersion('mihomo', 'v0.22.0', 'v0.22.1')).toBe(true)
  expect(hasNewerCoreVersion('mihomo', '0.22.1', 'v0.22.0')).toBe(false)
  expect(hasNewerCoreVersion('mihomo', 'v0.22.0', 'N/A')).toBe(false)
})
