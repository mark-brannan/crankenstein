// Puts each voltage with the current of the same reading. The server sends every path as a delta of its own, in
// the source's order, so a voltage newer than the latest current waits a moment for its own.
const WAIT = 50 // ms
const STALE = 2000 // ms: a current that stopped arriving must not pass for one that holds still

export class Pairer {
  // out(ms, volts, amps or null) is called once for each voltage, in order.
  constructor({ voltagePath, currentPath }, out) {
    Object.assign(this, { voltagePath, currentPath, out })
    this.current = null // the latest, { value, stamp }
    this.held = null // the voltage waiting, { value, stamp }
    this.timer = null
  }

  take(delta) {
    for (const { timestamp, values } of delta.updates ?? []) {
      if (!values) continue
      const stamp = timestamp ? Date.parse(timestamp) : Date.now()
      const current = values.find((q) => q.path === this.currentPath)
      if (current) this.#current({ value: current.value, stamp })
      const voltage = values.find((q) => q.path === this.voltagePath)
      if (typeof voltage?.value === 'number') this.#voltage({ value: voltage.value, stamp })
    }
  }

  #current(current) {
    // The voltage held goes with the current stamped nearest to it, which may be the one before.
    const off = (c) => Math.abs(c.stamp - this.held.stamp)
    if (this.held && this.current && off(this.current) < off(current)) this.#send()
    this.current = current
    if (this.held && current.stamp >= this.held.stamp) this.#send()
  }

  #voltage(voltage) {
    if (this.held) this.#send()
    this.held = voltage
    if (!this.current || this.current.stamp >= voltage.stamp) this.#send()
    else this.timer = setTimeout(() => this.#send(), WAIT)
  }

  #send() {
    clearTimeout(this.timer)
    const { value, stamp } = this.held
    this.held = null
    const fresh = this.current && Math.abs(stamp - this.current.stamp) < STALE
    this.out(stamp, value, fresh ? this.current.value : null)
  }
}
