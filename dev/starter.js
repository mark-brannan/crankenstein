// A made-up starter motor on a small diesel, and its battery: [amps, volts] at any time.
// Every number is invented. The inrush, about 1,000 A at its peak, is a guess: more than a car's, and slower to fade.
const REST = [-5, 12.7]

export class Starter {
  constructor({ inrush = 1100, turning = 280, period = 0.2, phase = 0, ohms = 0.005 } = {}) {
    Object.assign(this, { inrush, turning, period, phase, ohms })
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
    const still = Math.exp(-t / 0.09) // 1 before the motor moves, 0 once it is up to speed
    const turning = this.turning + 130 * Math.cos((2 * Math.PI * t) / this.period + this.phase)
    const amps = (this.inrush * still + turning * (1 - still)) * Math.min(1, t / 0.012)
    const sag = 0.25 * t + 0.2 * Math.min(this.tired, 10)
    return [-Math.max(5, amps), REST[1] - this.ohms * amps - sag * Math.min(1, t / 0.05)]
  }

  #running(t) {
    return [45 * (1 - Math.exp(-t / 0.8)) - 5 * Math.exp(-t / 0.1), 14.2 - 2 * Math.exp(-t / 0.9)]
  }
}
