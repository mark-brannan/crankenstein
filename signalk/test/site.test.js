import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { buildSite } from '../../dev/build-site.js'
import { threeTries } from '../../dev/buttons.js'
import { Starter } from '../../dev/starter.js'
import { Tracker } from '../public/attempt.js'

test('the site has every file its pages load, and the pretend server comes before the live page', (t) => {
  const out = mkdtempSync(join(tmpdir(), 'crankenstein-site-'))
  t.after(() => rmSync(out, { recursive: true }))
  buildSite(out)
  assert.doesNotMatch(readFileSync(join(out, 'index.html'), 'utf8'), /\{\{|undefined/)

  const page = join(out, 'signalk/public/index.html')
  const scripts = [...readFileSync(page, 'utf8').matchAll(/src="([^"]+)"/g)].map((m) => join(dirname(page), m[1]))
  assert.deepEqual(scripts, [join(out, 'dev/pretend-server.js'), join(out, 'signalk/public/live.js')])
  const seen = new Set()
  const load = (file) => {
    if (seen.has(file)) return
    seen.add(file)
    assert.ok(existsSync(file), `${file} is missing`)
    for (const [, path] of readFileSync(file, 'utf8').matchAll(/^import .* from '([^']+)'/gm)) load(join(dirname(file), path))
  }
  scripts.forEach(load)
})

test('three tries reach the tracker as three starts', () => {
  const starter = new Starter()
  const tracker = new Tracker()
  const queue = threeTries(starter, 1)
  const starts = new Set()
  for (let k = 0; k < 2000; k++) {
    const t = k / 100
    while (queue.length && queue[0][0] <= t) queue.shift()[1](t)
    const [a, v] = starter.at(t)
    tracker.sample(t, v, a)
    if (tracker.attempt) starts.add(tracker.attempt)
  }
  assert.equal(starts.size, 3)
})
