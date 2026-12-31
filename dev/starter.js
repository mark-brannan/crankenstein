// A made-up starter motor and battery: [amps, volts] at any time. Every number here is invented.
const REST = [-5, 12.7]

export class Starter {
  constructor() {
    this.pressed = null
    this.released = null
    this.catches = false
    this.tired = 0 // seconds of recent cranking, which pull the voltage down
  }

  press(t, catches = false) {
    if (this.pressed !== null && this.released === null) return
    Object.assign(this, { pressed: t, released: null, catches })
  }

  release(t) {
    if (this.pressed === null || this.released !== null) return
    this.last = this.#cranking(t - this.pressed)
    this.ran = this.catches && t - this.pressed > 1.8
    this.tired = this.ran ? 0 : this.tired * 0.7 + (t - this.pressed)
    this.released = t
  }

  at(t) {
    if (this.pressed === null) return REST
    if (this.released === null) return this.#cranking(t - this.pressed)
    if (this.ran) return this.#running(t - this.pressed - 1.8)
    const d = t - this.released
    const rest = REST[1] - 0.05 * Math.min(this.tired, 10)
    return [REST[0] + (this.last[0] - REST[0]) * Math.exp(-d / 0.03), rest + (this.last[1] - rest) * Math.exp(-d / 0.12)]
  }

  #cranking(t) {
    if (this.catches && t > 1.8) return this.#running(t - 1.8)
    const inrush = 480 * Math.exp(-t / 0.07)
    const turning = 220 + 55 * Math.cos((2 * Math.PI * t) / 0.15)
    const amps = (inrush + turning) * Math.min(1, t / 0.012)
    const sag = 0.25 * t + 0.2 * Math.min(this.tired, 10)
    return [-Math.max(5, amps), REST[1] - 0.0058 * amps - sag * Math.min(1, t / 0.05)]
  }

  #running(t) {
    return [45 * (1 - Math.exp(-t / 0.8)) - 5 * Math.exp(-t / 0.1), 14.2 - 2 * Math.exp(-t / 0.9)]
  }
}
