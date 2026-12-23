import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isQuietHours } from './quiet-hours'

test('quiet hours are 23:00-06:00 Taiwan time', () => {
  const at = (time: string) => isQuietHours(new Date(`2026-12-24T${time}+08:00`))
  assert.equal(at('22:59:59'), false)
  assert.equal(at('23:00:00'), true)
  assert.equal(at('00:00:00'), true)
  assert.equal(at('05:59:59'), true)
  assert.equal(at('06:00:00'), false)
  assert.equal(at('12:00:00'), false)
})
