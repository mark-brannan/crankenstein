import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readRecording, rowAt } from '../../dev/recording.js'

// Tenths of an amp count the milliseconds, so a row says when it was recorded.
const csv = (times) => ['us,mv,da', ...times.map((ms) => `${ms * 1000},12000,${ms * 10}`)].join('\n')

test('a recording slower than the replay rate, or with a gap, plays at its own speed', () => {
  const recording = readRecording(csv([500, 520, 540, 1540, 1560]), 100)
  assert.equal(rowAt(recording, 0)[1], 500)
  assert.equal(rowAt(recording, 0.025)[1], 520)
  assert.equal(rowAt(recording, 0.9)[1], 540)
  assert.equal(rowAt(recording, 1.045)[1], 1540)
  assert.equal(rowAt(recording, 1.06)[1], 1560)
  assert.equal(rowAt(recording, 1.2), null)
})
