import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Tracker } from '../public/attempt.js'
import { Starter } from '../../dev/starter.js'
import { madeUpStarts, usualRange } from '../../dev/usual.js'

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

test('the usual range is low before high, with the made-up inrush near 1,000 A', () => {
  const range = usualRange(madeUpStarts())
  for (const [t, aLow, aHigh, vLow, vHigh] of range) assert.ok(aLow <= aHigh && vLow <= vHigh, `at ${t} s`)
  const peak = Math.min(...range.map((row) => row[1]))
  assert.ok(peak < -900 && peak > -1150, `peak ${peak} A`)
})

test('late and repeated samples are ignored', () => {
  const tracker = new Tracker()
  tracker.sample(1, 12.7, -5)
  tracker.sample(1, 3, -5)
  tracker.sample(0.5, 3, -5)
  assert.equal(tracker.now.v, 12.7)
})

test('from voltage alone, a try after the engine has run still ends', () => {
  const starter = new Starter()
  const tracker = new Tracker()
  let k = 0
  const run = (seconds) => {
    for (const end = k + seconds * 100; k < end; k++) tracker.sample(k / 100, starter.at(k / 100)[1])
  }
  const attempt = (catches, tail) => {
    starter.press(k / 100, catches)
    run(3)
    starter.release(k / 100)
    run(tail)
    return tracker.attempt
  }
  run(2)
  const caught = attempt(true, 60)
  assert.equal(caught.running, true)
  const failed = attempt(false, 7)
  assert.notEqual(failed, caught)
  assert.ok(Math.abs(failed.end - 3) < 0.3, `cranking ended at ${failed.end}`)
})

for (const hz of [100, 1]) {
  test(`from voltage alone at ${hz} a second, stopping the engine is not a start`, () => {
    const tracker = new Tracker()
    // The page is opened with the engine running; it stops at 60 s, and the voltage falls over 3 s.
    for (let k = 0; k < 120 * hz; k++) {
      const t = k / hz
      tracker.sample(t, Math.max(12.6, Math.min(14.2, 14.2 - (t - 60) * 0.55)))
    }
    assert.equal(tracker.attempt, null)
  })
}

// Plays volts(seconds) and amps(seconds) through a tracker, one sample every `every` seconds from `from`.
function feed(volts, { until, every = 0.01, from = 0, amps = () => null } = {}) {
  const tracker = new Tracker()
  const attempts = new Set()
  for (let k = 0; from + k * every < until; k++) {
    const t = from + k * every
    tracker.sample(t, volts(t), amps(t))
    if (tracker.attempt) attempts.add(tracker.attempt)
  }
  return { tracker, attempts: [...attempts] }
}

// A 3 s try at 10 s that does not catch.
function failedTry() {
  const starter = new Starter()
  starter.press(10)
  let released = false
  return (t) => {
    if (t >= 13 && !released) {
      starter.release(13)
      released = true
    }
    return t < 10 ? [-5, 12.7] : starter.at(t)
  }
}

for (const current of [true, false]) {
  for (const every of [0.01, 1]) {
    test(`on a 13.5 V charger a failed try is not running, ${current ? 'with current' : 'voltage alone'}, every ${every} s`, () => {
      const crank = failedTry()
      const volts = (t) => (t >= 10 && t < 13 ? crank(t)[1] : 13.5)
      const amps = current ? (t) => (t >= 10 && t < 13 ? crank(t)[0] : 5) : undefined
      const { attempts } = feed(volts, { until: 25, every, amps })
      assert.equal(attempts.length, 1)
      assert.equal(attempts[0].running, false)
    })
  }
}

for (const every of [1.5, 1, 0.5, 0.2, 0.1]) {
  test(`from voltage alone every ${every} s, a failed try is found and not running, wherever the samples fall`, () => {
    for (let offset = 0; offset < every; offset += every / 10) {
      const crank = failedTry()
      const { attempts } = feed((t) => crank(t)[1], { until: 25, every, from: offset })
      assert.equal(attempts.length, 1, `offset ${offset}`)
      assert.equal(attempts[0].running, false, `offset ${offset}`)
      assert.notEqual(attempts[0].end, null, `offset ${offset}`)
    }
  })
}

for (const every of [0.01, 1]) {
  test(`from voltage alone every ${every} s, a try ends though the battery settles well under its earlier rest`, () => {
    const cranking = (t) => (t >= 10 && t < 13) || (t >= 65 && t < 68)
    const volts = (t) => (cranking(t) ? 10.4 + 0.6 * Math.cos((2 * Math.PI * t) / 0.23) : t < 10 ? 12.9 : 12.2)
    const { tracker, attempts } = feed(volts, { until: 80, every })
    assert.equal(attempts.length, 2)
    assert.ok(Math.abs(attempts[0].end - 3) <= every + 0.3, `cranking ended at ${attempts[0].end}`)
    assert.equal(tracker.previous, attempts[0])
    assert.notEqual(attempts[1].end, null)
  })
}

test('a long crank from voltage alone stays one attempt', () => {
  const { seen } = play({ crank: 15, current: false })
  assert.equal(seen.attempts.size, 1)
})

test('one slow sample under a limit is enough for the word, and a short dip is not', () => {
  const amps = (t) => (t >= 9 && t < 12 ? -250 : -5)
  const slow = feed((t) => (t >= 9 && t < 12 ? 9.5 : 12.7), { until: 20, every: 1.5, amps })
  assert.equal(slow.attempts[0].level, 1)
  const dip = feed((t) => (t >= 10 && t < 10.03 ? 9.5 : t >= 9 && t < 12 ? 10.8 : 12.7), { until: 20, amps })
  assert.equal(dip.attempts[0].level, 0)
})

for (const current of [true, false]) {
  for (const every of [0.01, 1]) {
    for (const [name, volts] of [
      ['a second after the engine stops', (t) => 14.2 - Math.max(0, t - 9) * 0.55],
      ['on a 14.4 V charger', () => 14.4]
    ]) {
      test(`a start that catches ${name} is running, ${current ? 'with current' : 'voltage alone'}, every ${every} s`, () => {
        const starter = new Starter()
        starter.press(10, true)
        const at = (t) => (t < 10 ? [5, volts(t)] : starter.at(t))
        const { attempts } = feed((t) => at(t)[1], { until: 20, every, amps: current ? (t) => at(t)[0] : undefined })
        assert.equal(attempts.length, 1)
        assert.equal(attempts[0].running, true)
      })
    }
  }
}

for (const every of [0.01, 0.05]) {
  test(`from voltage alone every ${every} s, a crank whose voltage runs smooth is one attempt to its end`, () => {
    const cranking = (t) => 11 - 4.1 * Math.exp(-(t - 10) / 0.09) + 0.05 * Math.cos((2 * Math.PI * t) / 0.2)
    const { attempts } = feed((t) => (t >= 10 && t < 18 ? cranking(t) : 12.7), { until: 25, every })
    assert.equal(attempts.length, 1)
    assert.ok(Math.abs(attempts[0].end - 8) < 0.3, `cranking ended at ${attempts[0].end}`)
  })
}

test('from voltage alone, neither a brief bump nor a heavy load leaves an attempt open for good', () => {
  const bump = feed((t) => (t < 10 ? 12.9 : t < 10.3 ? 10 : 12.2), { until: 60 })
  const load = feed((t) => 12.7 - 1.2 * Math.min(1, Math.max(0, t - 10) / 5), { until: 60 })
  for (const { attempts } of [bump, load]) {
    assert.equal(attempts.length, 1)
    assert.notEqual(attempts[0].end, null)
    assert.equal(attempts[0].running, false)
  }
})
