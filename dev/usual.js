// The usual range of a set of starts, and forty made-up diesel starts to take it from.
import { Tracker } from '../signalk/public/attempt.js'
import { Starter } from './starter.js'

const TIMES = Array.from({ length: 110 }, (_, k) => (k < 20 ? k / 100 : 0.2 + (k - 20) / 30))

// One row per moment: seconds into the start, then the 5% and 95% amps and the 5% and 95% volts.
export function usualRange(attempts) {
  return TIMES.flatMap((t) => {
    const near = attempts.map(({ samples }) => samples.find((s) => s.t >= t - 1e-6)).filter(Boolean)
    if (near.length < attempts.length / 2) return []
    const at = (key, share) => near.map((s) => s[key]).sort((a, b) => a - b)[Math.round(share * (near.length - 1))]
    const round = (n, to) => Math.round(n * to) / to
    return [[round(t, 1000), round(at('a', 0.05), 1), round(at('a', 0.95), 1), round(at('v', 0.05), 100), round(at('v', 0.95), 100)]]
  })
}

// Even steps from -1 to 1, in a different order for each thing varied, so every run gives the same starts.
const vary = (i, step) => 2 * ((0.5 + i * step) % 1) - 1

export function madeUpStarts(count = 40) {
  return Array.from({ length: count }, (_, i) => {
    const starter = new Starter({
      inrush: 1100 * (1 + 0.06 * vary(i, 0.618)),
      turning: 280 * (1 + 0.15 * vary(i, 0.414)),
      period: 0.2 * (1 + 0.12 * vary(i, 0.732)),
      phase: Math.PI * vary(i, 0.236),
      ohms: 0.005 * (1 + 0.08 * vary(i, 0.303))
    })
    const tracker = new Tracker()
    starter.press(0.1)
    for (let k = 0; k < 350; k++) {
      const [a, v] = k < 10 ? [-5, 12.7] : starter.at(k / 100)
      tracker.sample(k / 100, v, a)
    }
    return tracker.attempt
  })
}
