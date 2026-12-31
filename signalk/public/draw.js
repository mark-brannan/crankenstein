// Draws one picture of the moment, at any size, in color or in pure black and white for e-ink.
import { INRUSH, RELEASED } from './attempt.js'

const WINDOW = 0.7 // cranking fills this share of the graph; what follows widens into the rest
const FILLING = 0.5 // seconds: before this the window is still filling
const COLOR = { text: '#222', soft: '#666', current: '#222', voltage: '#378add', rule: '#ccc', alert: '#ef9f27', warn: '#e24b4a' }
const INK = { text: '#000', soft: '#000', current: '#000', voltage: '#000', rule: '#000', alert: '#000', warn: '#000' }

function dots(g, n) {
  const c = document.createElement('canvas')
  c.width = c.height = n
  const q = c.getContext('2d')
  q.fillStyle = '#fff'
  q.fillRect(0, 0, n, n)
  q.fillStyle = '#000'
  q.fillRect(0, 0, 1, 1)
  q.fillRect(n / 2, n / 2, 1, 1)
  return g.createPattern(c, 'repeat')
}

function timeScale(at, x0, x1) {
  const wide = (x1 - x0) * WINDOW
  const lead = at ? at.lead : 0
  const last = at?.samples.length ? at.samples[at.samples.length - 1].t : 0
  const end = (at ? (at.end ?? last) : 0) + lead
  const span = Math.max(FILLING, end)
  const xEnd = x0 + (wide * end) / span
  const after = Math.max((span * (1 - WINDOW)) / WINDOW, last + lead - end)
  const inWindow = (t) => x0 + (wide * (t + lead)) / span
  const x = (t) => (!at || at.end === null || t <= at.end ? inWindow(t) : xEnd + ((x1 - xEnd) * (t + lead - end)) / after)
  return { x, inWindow, xEnd, wide }
}

export function draw(g, w, h, f, tracker, settings, { ink = false, usual = null } = {}) {
  const { attempt: at, previous, now, shown } = tracker
  const { goalVoltage, alertVoltage, warnVoltage, fullScaleCurrent } = settings
  const C = ink ? INK : COLOR
  const small = h < 200
  const goal = ink ? null : 'rgba(29,158,117,.14)'
  const alertFill = ink ? dots(g, 6) : 'rgba(239,159,39,.24)'
  const warnFill = ink ? dots(g, 4) : 'rgba(226,75,74,.2)'
  const big = Math.round(f * (small ? 1.5 : 2.1))
  const head = Math.round(big * 1.35)
  const pad = small ? 3 : f
  const x0 = small ? 4 : Math.round(f * 4.8)
  const barW = Math.round(Math.max(f * 2, w * 0.07))
  const barX = w - barW - (small ? 3 : Math.round(f * 0.5))
  const barEnd = barX + barW
  const x1 = barX - Math.round(f * 0.8)
  const H = h - head - pad * 2 - (small ? 0 : Math.round(f * 0.8))
  const ha = Math.round(H * 0.42) // voltage above current, as on the icon: specs/live-page.md
  const vFloor = head + H - ha
  const aCeil = vFloor + pad
  const floor = aCeil + ha
  const [aTop, aLow, vTop, vLow] = [-fullScaleCurrent * 1.07, fullScaleCurrent * 0.11, 15, 6.5]
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n))
  const ya = (a) => aCeil + ((clamp(a, aTop, aLow) - aTop) / (aLow - aTop)) * ha
  const yv = (v) => vFloor - ((clamp(v, vLow, vTop) - vLow) / (vTop - vLow)) * (vFloor - head)
  const box = (x, y, x2, y2, fill) => {
    if (!fill) return
    g.fillStyle = fill
    g.fillRect(Math.round(x), Math.round(y), Math.round(x2 - x), Math.round(y2 - y))
  }
  const line = (x, y, x2, y2, color, width = 1, dash = []) => {
    g.setLineDash(dash)
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x2, y2)
    g.strokeStyle = color
    g.lineWidth = width
    g.stroke()
    g.setLineDash([])
  }
  const text = (s, x, y, { align = 'left', color = C.soft, size = f, bold = false } = {}) => {
    g.font = `${bold ? '600 ' : ''}${size}px system-ui,sans-serif`
    g.textAlign = align
    g.textBaseline = 'middle'
    if (!bold) {
      g.lineWidth = 3
      g.lineJoin = 'round'
      g.strokeStyle = '#fff'
      g.strokeText(s, x, y)
    }
    g.fillStyle = color
    g.fillText(s, x, y)
  }
  const scale = timeScale(at, x0, x1)

  box(0, 0, w, h, '#fff')
  box(x0, ya(RELEASED), barEnd, ya(aLow), goal)
  box(x0, yv(vTop), barEnd, yv(goalVoltage), goal)
  const past = scale.inWindow(INRUSH)
  box(past, yv(alertVoltage), barEnd, yv(warnVoltage), alertFill)
  box(past, yv(warnVoltage), barEnd, vFloor, warnFill)

  const amps = Math.round(fullScaleCurrent)
  for (const [a, label] of [[-amps, `\u2212${amps} A`], [-amps / 2, `\u2212${amps / 2}`], [0, '0']]) {
    line(x0, ya(a), barEnd, ya(a), C.rule, 1, ink ? [1, 5] : [])
    if (!small) text(label, x0 - 5, ya(a), { align: 'right' })
  }
  for (const v of [8, 10, 12, 14]) {
    if (!ink || v === 12) line(x0, yv(v), barEnd, yv(v), C.rule)
    if (!small) text(v === 14 ? '14 V' : String(v), x0 - 5, yv(v), { align: 'right' })
  }

  const trace = (samples, key, x, y, color, width, dash = []) => {
    g.beginPath()
    for (const s of samples) if (s[key] !== null) g.lineTo(x(s.t), y(s[key]))
    g.setLineDash(dash)
    g.strokeStyle = color
    g.lineWidth = width
    g.lineJoin = 'round'
    g.stroke()
    g.setLineDash([])
  }
  const clipped = (width, body) => {
    g.save()
    g.beginPath()
    g.rect(x0, 0, width, h)
    g.clip()
    body()
    g.restore()
  }
  if (usual && !ink) {
    clipped(scale.wide, () => {
      for (const [low, high, y] of [[1, 2, ya], [3, 4, yv]]) {
        g.beginPath()
        for (const row of usual) g.lineTo(scale.inWindow(row[0]), y(row[low]))
        for (const row of usual.toReversed()) g.lineTo(scale.inWindow(row[0]), y(row[high]))
        g.fillStyle = 'rgba(110,110,110,.28)'
        g.fill()
      }
    })
  }
  if (previous) {
    clipped(scale.wide, () => {
      g.globalAlpha = ink ? 1 : 0.6
      const [width, dash] = ink ? [1, [3, 3]] : [1.5, [5, 4]]
      trace(previous.samples, 'a', scale.inWindow, ya, C.current, width, dash)
      trace(previous.samples, 'v', scale.inWindow, yv, C.voltage, width, dash)
    })
  }
  if (at) {
    if (at.end !== null) line(scale.xEnd, head, scale.xEnd, floor, C.soft, 1, [2, 3])
    const width = Math.max(ink ? 1.4 : 2, f / 8)
    clipped(x1 - x0, () => {
      trace(at.samples, 'a', scale.x, ya, C.current, width)
      trace(at.samples, 'v', scale.x, yv, C.voltage, width)
    })
  }

  const level = at && !at.running ? at.level : 0
  if (now) {
    if (now.a !== null) {
      const [y, zero] = [ya(now.a), ya(0)]
      box(barX, Math.min(y, zero), barEnd, Math.max(y, zero, Math.min(y, zero) + 1), C.current)
    }
    box(barX, yv(now.v), barEnd, vFloor, [C.voltage, C.alert, C.warn][level])
  }
  const mark = (attempt, dash) => {
    if (!attempt || attempt.lowest === null) return
    const y = yv(attempt.lowest)
    if (ink) line(barX - 4, y, barEnd, y, '#fff', 4)
    line(barX - 5, y, barEnd + 3, y, C.text, 2, dash)
  }
  mark(previous, [4, 3])
  mark(at, [])

  text(shown === null ? 'No voltage yet' : `${shown.toFixed(1)} V`, x0, head / 2, { color: C.text, size: big, bold: true })
  const word = at?.running ? 'Running' : ['', 'Alert', 'Warn'][level]
  if (word) {
    g.font = `600 ${big}px system-ui,sans-serif`
    const width = g.measureText(word).width
    const x = barEnd - width - f
    if (ink && level) box(x - f / 2, 2, x + width + f / 2, head - 2, '#000')
    const color = ink ? (level ? '#fff' : '#000') : at.running ? '#1d9e75' : level === 2 ? '#c5302f' : '#b36b00'
    text(word, x, head / 2, { color, size: big, bold: true })
  }
  if (!small) {
    const mid = x0 + (x1 - x0) * 0.35
    text('Current', mid, ya(aTop) + f * 1.4, { align: 'center' })
    text('Voltage', mid, yv(14.4) + f * 0.3, { align: 'center' })
    if (at?.done) text(`${at.end.toFixed(1)} s cranking`, (x0 + scale.xEnd) / 2, h - f * 0.75, { align: 'center' })
  }
}

// What an e-ink panel can hold: every pixel black or white.
export function toInk(g, w, h) {
  const image = g.getImageData(0, 0, w, h)
  const d = image.data
  for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = d[i] > 140 ? 255 : 0
  g.putImageData(image, 0, 0)
}
