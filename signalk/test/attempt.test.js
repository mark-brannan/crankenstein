import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Tracker } from '../public/attempt.js'
import { Starter } from '../../dev/starter.js'

// Plays a made-up start through the tracker at 100 samples a second.
function play({ crank = 2, catches = false, current = true, tries = 1, rest = 2, tail = 7 } = {}) {
  const starter = new Starter()
  const tracker = new Tracker()
  const seen = { words: [], numbers: [], attempts: new Set() }
  let k = 0
  const run = (seconds) => {
    for (const end = k + seconds * 100; k < end; k++) {
      const [a, v] = starter.at(k / 100)
      tracker.sample(k / 100, v, current ? a : null)
      const at = tracker.attempt
      if (at) seen.attempts.add(at)
      const word = at?.running ? 'Running' : at?.level
      if (word !== seen.words.at(-1)) seen.words.push(word)
      if (tracker.shown !== seen.numbers.at(-1)?.v) seen.numbers.push({ t: k / 100, v: tracker.shown })
    }
  }
  run(rest)
  for (let i = 0; i < tries; i++) {
    starter.press(k / 100, catches)
    run(crank)
    starter.release(k / 100)
    run(tail)
  }
  return { tracker, seen }
}

for (const current of [true, false]) {
  const how = current ? 'voltage and current' : 'voltage alone'
  test(`a failed try is one attempt, not running, from ${how}`, () => {
    const { tracker, seen } = play({ current })
    assert.equal(seen.attempts.size, 1)
    assert.equal(tracker.attempt.running, false)
    assert.ok(Math.abs(tracker.attempt.end - 2) < 0.3, `cranking ended at ${tracker.attempt.end}`)
  })
  test(`a start that catches is one attempt, running, from ${how}`, () => {
    const { tracker, seen } = play({ current, catches: true, crank: 4 })
    assert.equal(seen.attempts.size, 1)
    assert.equal(tracker.attempt.running, true)
  })
}

test('the last failed try is kept behind the next one', () => {
  const { tracker, seen } = play({ tries: 2 })
  assert.equal(seen.attempts.size, 2)
  assert.equal(tracker.previous, [...seen.attempts][0])
})

test('a warning comes on once and never drops back within a try', () => {
  const { seen } = play({ crank: 11 })
  assert.deepEqual(seen.words.filter((w) => w !== undefined), [0, 1, 2])
})

test('the voltage number stands still for half a second at least', () => {
  const { seen } = play({ crank: 11 })
  const times = seen.numbers.map((q) => q.t)
  for (let i = 1; i < times.length; i++) assert.ok(times[i] - times[i - 1] >= 0.499, `${times[i - 1]} then ${times[i]}`)
})

test('late and repeated samples are ignored', () => {
  const tracker = new Tracker()
  tracker.sample(1, 12.7, -5)
  tracker.sample(1, 3, -5)
  tracker.sample(0.5, 3, -5)
  assert.equal(tracker.now.v, 12.7)
})
