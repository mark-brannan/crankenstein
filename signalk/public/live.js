// The live page: Signal K deltas in, one picture per screen refresh out.
// #[[seconds, low amps, high amps, low volts, high volts], ...] draws a usual range behind the start. Nothing
// records starts yet, so only dev/play.js passes one, and it is made up.
// ?panels adds the e-ink previews; ?delay reports how long a delta takes to reach the screen.
import { Tracker } from './attempt.js'
import { draw, toInk } from './draw.js'

const query = new URLSearchParams(location.search)
const canvas = document.getElementById('main')
const note = document.getElementById('note')
const settings = await fetch('/signalk/v1/api/crankenstein/settings').then((r) => {
  if (!r.ok) throw new Error(`The Crankenstein plugin did not answer (${r.status}). Is it enabled?`)
  return r.json()
}).catch((e) => {
  note.textContent = e.message
  throw e
})
const usual = location.hash ? JSON.parse(decodeURIComponent(location.hash.slice(1))) : null
const tracker = new Tracker(settings)

let waiting = [] // when each delta not yet drawn was stamped
const delays = []
const frames = []
window.crankenstein = { tracker, delays, frames }

function paint() {
  const w = canvas.clientWidth
  const h = Math.round(Math.max(300, Math.min(460, w * 0.56)))
  const d = window.devicePixelRatio || 1
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
    canvas.width = Math.round(w * d)
    canvas.height = Math.round(h * d)
    canvas.style.height = `${h}px`
  }
  const g = canvas.getContext('2d')
  g.setTransform(d, 0, 0, d, 0, 0)
  draw(g, w, h, w < 500 ? 12 : 14, tracker, settings, { usual })
}

let asked = false
function refresh() {
  if (asked) return
  asked = true
  requestAnimationFrame(() => {
    asked = false
    paint()
    if (!query.has('delay')) return
    const stamps = waiting
    waiting = []
    // The next task runs once this frame has been handed over to the screen.
    const { port1, port2 } = new MessageChannel()
    port1.onmessage = () => {
      const at = performance.timeOrigin + performance.now()
      frames.push(at)
      for (const s of stamps) delays.push(at - s)
      if (delays.length > 20000) delays.splice(0, 10000)
      if (frames.length > 20000) frames.splice(0, 10000)
    }
    port2.postMessage(0)
  })
}

let latestCurrent = null
function take(delta) {
  for (const { timestamp, values } of delta.updates ?? []) {
    if (!values) continue
    const stamp = timestamp ? Date.parse(timestamp) : Date.now()
    const current = values.find((q) => q.path === settings.currentPath)
    if (current) latestCurrent = { value: current.value, stamp }
    const voltage = values.find((q) => q.path === settings.voltagePath)
    if (typeof voltage?.value !== 'number') continue
    // A current that stopped arriving must not pass for one that holds still.
    const fresh = latestCurrent && Math.abs(stamp - latestCurrent.stamp) < 2000
    tracker.sample(stamp / 1000, voltage.value, fresh ? latestCurrent.value : null)
    if (query.has('delay')) waiting.push(stamp)
    refresh()
  }
}

function connect() {
  const socket = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/signalk/v1/stream?subscribe=none`)
  socket.onopen = () => {
    note.textContent = ''
    const paths = [settings.voltagePath, settings.currentPath].filter(Boolean)
    socket.send(JSON.stringify({ context: 'vessels.self', subscribe: paths.map((path) => ({ path, policy: 'instant' })) }))
  }
  socket.onmessage = (e) => take(JSON.parse(e.data))
  socket.onclose = () => {
    note.textContent = 'Lost the Signal K server; trying again.'
    setTimeout(connect, 1000)
  }
}

export function summary(values) {
  const s = [...values].sort((a, b) => a - b)
  const at = (q) => s[Math.min(s.length - 1, Math.floor(q * s.length))]
  return { n: s.length, median: at(0.5), p95: at(0.95), max: s[s.length - 1] }
}

if (query.has('delay')) {
  setInterval(() => {
    if (!delays.length || (tracker.attempt && !tracker.attempt.done)) return
    const { n, median, p95 } = summary(delays)
    note.textContent = `Delta to screen: half within ${median.toFixed(0)} ms, 95% within ${p95.toFixed(0)} ms, over ${n} deltas. True only when the sender shares this clock.`
  }, 1000)
}

// Waveshare's own sizes and quick-update times: name, pixels, width in mm, seconds, text size.
const PANELS = [['2.9 in', 296, 128, 66.89, 0.3, 12], ['4.2 in', 400, 300, 84.8, 0.4, 14], ['7.5 in', 800, 480, 163.2, 0.4, 20], ['10.85 in', 1360, 480, 259.76, 0.6, 22]]
if (query.has('panels')) {
  const row = document.getElementById('ink')
  const widest = Math.max(...PANELS.map((p) => p[3]))
  for (const [name, w, h, mm, every, f] of PANELS) {
    const figure = row.appendChild(document.createElement('figure'))
    const panel = figure.appendChild(document.createElement('canvas'))
    figure.appendChild(document.createElement('figcaption')).textContent = `${name}, ${w} \u00d7 ${h}, every ${every} s`
    const next = document.createElement('canvas')
    panel.width = next.width = w
    panel.height = next.height = h
    const size = () => (panel.style.width = `${mm * Math.min(96 / 25.4, (row.clientWidth - 2) / widest)}px`)
    addEventListener('resize', size)
    size()
    // A panel shows the moment its update began, one update late.
    setInterval(() => {
      panel.getContext('2d').drawImage(next, 0, 0)
      const g = next.getContext('2d', { willReadFrequently: true })
      draw(g, w, h, f, tracker, settings, { ink: true })
      toInk(g, w, h)
    }, every * 1000)
  }
}

addEventListener('resize', refresh)
refresh()
connect()
