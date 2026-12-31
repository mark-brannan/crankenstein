import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Pairer } from '../public/pair.js'

const settings = { voltagePath: 'v', currentPath: 'a' }
const delta = (path, value, ms) => ({ updates: [{ timestamp: new Date(ms).toISOString(), values: [{ path, value }] }] })

function pairer(paths = settings) {
  const out = []
  return { out, pair: new Pairer(paths, (...sample) => out.push(sample)) }
}

test('voltage sent before its current is paired with that current, not the one before', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  for (const every of [1500, 2500]) {
    const { out, pair } = pairer()
    pair.take(delta('a', -5, 0))
    pair.take(delta('v', 12.7, 0))
    pair.take(delta('v', 10, every))
    pair.take(delta('a', -250, every))
    pair.take(delta('v', 12.6, 2 * every))
    pair.take(delta('a', -5, 2 * every))
    assert.deepEqual(out, [[0, 12.7, -5], [every, 10, -250], [2 * every, 12.6, -5]])
  }
})

test('both in one delta go out at once', () => {
  const { out, pair } = pairer()
  pair.take({ updates: [{ timestamp: new Date(50).toISOString(), values: [{ path: 'v', value: 10 }, { path: 'a', value: -250 }] }] })
  assert.deepEqual(out, [[50, 10, -250]])
})

test('a current that does not come holds the voltage only briefly, and a stopped one is not used', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { out, pair } = pairer()
  pair.take(delta('a', -5, 0))
  pair.take(delta('v', 12.7, 1000))
  assert.deepEqual(out, [])
  t.mock.timers.tick(50)
  pair.take(delta('v', 12.6, 5000))
  t.mock.timers.tick(50)
  assert.deepEqual(out, [[1000, 12.7, -5], [5000, 12.6, null]])
})

test('with no current ever seen, voltage does not wait', () => {
  const { out, pair } = pairer()
  pair.take(delta('v', 12.7, 0))
  assert.deepEqual(out, [[0, 12.7, null]])
})

test('voltages faster than the current keep their order and lose none', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { out, pair } = pairer()
  pair.take(delta('a', -5, 0))
  for (const ms of [10, 20, 30]) pair.take(delta('v', 12, ms))
  t.mock.timers.tick(50)
  assert.deepEqual(out.map(([ms]) => ms), [10, 20, 30])
})

test('a current stamped a little before its voltage is still its own, not the next reading\'s', () => {
  const { out, pair } = pairer()
  for (let k = 0; k < 4; k++) {
    pair.take(delta('a', k ? -100 * k : 0, 1000 + 20 * k))
    pair.take(delta('v', 12 - k, 1005 + 20 * k))
  }
  pair.take(delta('a', -400, 1080))
  assert.deepEqual(out.map(([, v, a]) => [v, a]), [[12, 0], [11, -100], [10, -200], [9, -300]])
})
