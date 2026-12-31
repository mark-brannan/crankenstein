// Finds start attempts in a stream of samples. Knows nothing of Signal K or of the page.
// A sample is (time in seconds, volts, amps or null); discharge is negative.

export const INRUSH = 0.14 // seconds; the limits for cranking count after it
const LEAD = 0.05 // seconds kept from before the start, so its edge is drawn
const DRAWS = -80 // A: the starter is turning
export const RELEASED = -60 // A: it no longer is
const DROP = 1 // V below rest: the starter is turning, when there is no current
const RECOVERED = 0.6 // V below rest: it no longer is, when there is no current
const SETTLE = 0.2 // seconds recovered in a row, longer than one compression
const FULL = 13 // V: a 12 V lead battery rests no higher; above it, something is charging it
const SETTLING = 0.5 // seconds, the time constant of the resting voltage's average
const CHARGING = 0.3 // V above rest: the alternator is at work, so the engine runs
const CHARGE_HOLD = 0.3 // seconds of charging in a row
const TRIP = 0.05 // seconds in a row under a limit before the word shows
const AFTER = 5 // seconds drawn after cranking ends
const AVERAGE = 0.5 // seconds averaged into the voltage number
const HOLD = 0.5 // seconds the number stands still at least
const STEP = 0.1 // V it has to move by

export class Tracker {
  constructor({ alertVoltage = 10, warnVoltage = 9 } = {}) {
    this.limits = [alertVoltage, warnVoltage]
    this.now = null // the latest sample
    this.attempt = null // the one being drawn: under way, or the latest
    this.previous = null // the last unsuccessful one before it
    this.shown = null // the steady voltage
    this.shownAt = -Infinity
    this.recent = [] // the last AVERAGE seconds
    this.rest = null // resting voltage: a slow average outside attempts
  }

  sample(t, v, a = null) {
    if (this.now && t <= this.now.t) return
    const gap = this.now ? t - this.now.t : 0
    const s = { t, v, a }
    const at = this.attempt
    this.now = s
    this.recent.push(s)
    while (this.recent[0].t < t - AVERAGE) this.recent.shift()
    if (!at || at.end !== null) {
      const turning = a === null ? this.rest !== null && v < this.rest - DROP : a < DRAWS
      if (turning) this.#begin(s)
      else {
        if (at && !at.done) this.#after(at, s)
        if (!at || at.done) this.#settle(v, gap)
      }
    } else this.#crank(at, s)
    this.#steady(t)
  }

  // Nothing is learned while charging, or the alternator's voltage would pass for rest and a later try never end.
  #settle(v, gap) {
    if (v > FULL) this.rest ??= FULL
    else this.rest = this.rest === null ? v : this.rest + (v - this.rest) * (1 - Math.exp(-gap / SETTLING))
  }

  #begin(s) {
    const old = this.attempt
    if (old) this.previous = old.running ? null : old
    const lead = this.recent.filter((q) => q.t >= s.t - LEAD)
    const start = s.t
    this.recent = [s]
    this.attempt = {
      start,
      rest: this.rest ?? lead[0].v,
      samples: lead.map((q) => ({ ...q, t: q.t - start })),
      lead: start - lead[0].t,
      lowest: null,
      level: 0, // 1 alert, 2 warn; only rises
      under: [null, null], // since when it has been under each limit
      clear: null, // since when the starter has looked released
      charging: null,
      end: null, // when cranking ended
      running: false,
      done: false
    }
  }

  #crank(at, s) {
    const t = s.t - at.start
    at.samples.push({ ...s, t })
    if (t > INRUSH) {
      at.lowest = Math.min(at.lowest ?? Infinity, s.v)
      this.limits.forEach((limit, i) => {
        at.under[i] = s.v < limit ? (at.under[i] ?? t) : null
        if (at.under[i] !== null && t - at.under[i] >= TRIP - 1e-6) at.level = Math.max(at.level, i + 1)
      })
    }
    const clear = s.a === null ? s.v > at.rest - RECOVERED : s.a > RELEASED
    at.clear = clear ? (at.clear ?? t) : null
    // Current is a plain witness; voltage has to stay up, or one compression would end the attempt.
    if (at.clear !== null && t - at.clear >= (s.a === null ? SETTLE : 0.03) - 1e-6) at.end = at.clear
  }

  #after(at, s) {
    const t = s.t - at.start
    at.samples.push({ ...s, t })
    const charging = s.v > at.rest + CHARGING && (s.a === null || s.a > 0)
    at.charging = charging ? (at.charging ?? t) : null
    if (at.charging !== null && t - at.charging >= CHARGE_HOLD - 1e-6) at.running = true
    if (t - at.end >= AFTER) at.done = true
  }

  #steady(t) {
    const at = this.attempt
    const inrush = at && at.end === null && t - at.start < INRUSH + 0.2
    if (inrush && this.shown !== null) return
    const from = at && at.end === null ? at.start + INRUSH : -Infinity
    const kept = this.recent.filter((q) => q.t > from)
    if (!kept.length) return
    const mean = kept.reduce((sum, q) => sum + q.v, 0) / kept.length
    if (this.shown !== null && (t - this.shownAt < HOLD || Math.abs(mean - this.shown) < STEP)) return
    this.shown = mean
    this.shownAt = t
  }
}
