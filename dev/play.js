// Plays starts through a throwaway Signal K server, so the live page can be tried with no boat.
//   node dev/play.js                      a "Hold to crank" page, on made-up numbers
//   node dev/play.js --recording x.csv    adds a button that replays a recording
// A recording has a header row, then microseconds, millivolts and tenths of an amp (discharge negative).
// SIGNALK_SERVER names a server checkout; without it, npx fetches the published one.
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { Starter } from './starter.js'
import { madeUpStarts, usualRange } from './usual.js'

const { values: options } = parseArgs({
  options: {
    recording: { type: 'string' },
    port: { type: 'string', default: '3390' },
    rate: { type: 'string', default: '100' }
  }
})
const port = Number(options.port)
const serverPort = port + 1
const rate = Number(options.rate)
const BATTERY = 'electrical.batteries.starter'

function readRecording(file) {
  const bins = new Map()
  for (const row of readFileSync(file, 'utf8').trim().split('\n').slice(1)) {
    const [us, mv, da] = row.split(',').map(Number)
    const k = Math.floor((us / 1e6) * rate)
    const bin = bins.get(k) ?? { n: 0, a: 0, v: 0 }
    bins.set(k, { n: bin.n + 1, a: bin.a + da / 10, v: bin.v + mv / 1000 })
  }
  const first = Math.min(...bins.keys())
  return [...bins].map(([k, { n, a, v }]) => [(k - first) / rate, a / n, v / n])
}
const recording = options.recording ? readRecording(options.recording) : null

// The throwaway server: its own folder and no login, so loopback.js keeps its ports on this computer.
const home = mkdtempSync(join(tmpdir(), 'crankenstein-'))
const write = (name, data) => writeFileSync(join(home, name), JSON.stringify(data))
mkdirSync(join(home, 'node_modules'))
mkdirSync(join(home, 'plugin-config-data'))
symlinkSync(fileURLToPath(new URL('../signalk', import.meta.url)), join(home, 'node_modules', 'signalk-crankenstein'))
write('package.json', { name: 'crankenstein-play', version: '0.0.0' })
write('settings.json', { interfaces: {}, pipedProviders: [], mdns: false })
write('baseDeltas.json', [{ context: 'vessels.self', updates: [{ values: [{ path: '', value: { name: 'Play' } }] }] }])
write('plugin-config-data/signalk-crankenstein.json', { enabled: true, configuration: {} })

const checkout = process.env.SIGNALK_SERVER
const [command, args] = checkout ? [process.execPath, [join(checkout, 'bin/signalk-server')]] : ['npx', ['-y', 'signalk-server']]
const server = spawn(command, [...args, '-c', home], {
  env: {
    ...process.env,
    PORT: String(serverPort),
    SIGNALK_NODE_CONFIG_DIR: home,
    NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --import ${new URL('loopback.js', import.meta.url)}`
  },
  stdio: ['ignore', 'pipe', 'pipe']
})
let log = ''
for (const stream of [server.stdout, server.stderr]) stream.on('data', (d) => (log = (log + d).slice(-4000)))

function quit(code = 0) {
  server.kill()
  rmSync(home, { recursive: true, force: true })
  process.exit(code)
}
process.on('SIGINT', () => quit())
process.on('SIGTERM', () => quit())
server.on('exit', (code) => {
  console.error(`The Signal K server stopped (${code}).\n${log}`)
  quit(1)
})

async function connect() {
  // No time limit: a first run downloads the server. If it dies, the exit handler above ends this.
  for (;;) {
    const open = await new Promise((done) => {
      const socket = new WebSocket(`ws://127.0.0.1:${serverPort}/signalk/v1/stream?subscribe=none`)
      socket.onopen = () => done(socket)
      socket.onerror = () => done(null)
    })
    if (open) return open
    await new Promise((done) => setTimeout(done, 250))
  }
}

const seconds = () => performance.now() / 1000
console.log(`Starting the Signal K server${checkout ? '' : '; the first run downloads it, which can take minutes'}.`)
const socket = await connect()
const starter = new Starter()
let replay = null
let queue = [] // presses and releases to come: [when, action]

function reading(t) {
  if (replay !== null) {
    const row = recording[Math.floor((t - replay) * rate)]
    if (row) return [row[1], row[2]]
    replay = null
  }
  return starter.at(t)
}

// Timers here run late by a millisecond or so; counting from the start keeps the rate true.
const began = seconds()
let sent = 0
setInterval(() => {
  const t = seconds()
  while (queue.length && queue[0][0] <= t) queue.shift()[1](t)
  if ((t - began) * rate < sent) return
  sent = Math.floor((t - began) * rate) + 1
  const [a, v] = reading(t)
  socket.send(JSON.stringify({
    context: 'vessels.self',
    updates: [{
      timestamp: new Date().toISOString(),
      values: [
        { path: `${BATTERY}.current`, value: Math.round(a * 10) / 10 },
        { path: `${BATTERY}.voltage`, value: Math.round(v * 1000) / 1000 }
      ]
    }]
  }))
}, 1)

const actions = {
  press: () => starter.press(seconds(), false),
  catch: () => starter.press(seconds(), true),
  release: () => starter.release(seconds()),
  replay: () => (replay = recording ? seconds() : null),
  three: () => {
    const t = seconds()
    const press = (catches) => (now) => starter.press(now, catches)
    const release = (now) => starter.release(now)
    queue = [[t, press(false)], [t + 2.5, release], [t + 5, press(false)], [t + 8.5, release], [t + 11, press(true)], [t + 16, release]]
  }
}

const page = readFileSync(new URL('play.html', import.meta.url), 'utf8')
  .replace('{{live}}', `http://127.0.0.1:${serverPort}/signalk-crankenstein/?panels&delay#${JSON.stringify(usualRange(madeUpStarts()))}`)
  .replace('{{replay}}', recording ? '' : 'hidden')
createServer((req, res) => {
  const name = req.url.slice(1)
  if (req.method === 'POST' && Object.hasOwn(actions, name)) {
    actions[name]()
    return res.writeHead(204).end()
  }
  if (req.url !== '/') return res.writeHead(404).end()
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(page)
}).listen(port, '127.0.0.1', () => console.log(`Play: http://localhost:${port}/`))
