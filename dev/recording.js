// A recording has a header row, then microseconds, millivolts and tenths of an amp (discharge negative).

// Averages the rows into bins of 1/rate seconds: [seconds from the first, amps, volts], in order. Empty bins are left out.
export function readRecording(text, rate) {
  const bins = new Map()
  for (const row of text.trim().split('\n').slice(1)) {
    const [us, mv, da] = row.split(',').map(Number)
    const k = Math.floor((us / 1e6) * rate)
    const bin = bins.get(k) ?? { n: 0, a: 0, v: 0 }
    bins.set(k, { n: bin.n + 1, a: bin.a + da / 10, v: bin.v + mv / 1000 })
  }
  const rows = [...bins].sort(([a], [b]) => a - b)
  return rows.map(([k, { n, a, v }]) => [(k - rows[0][0]) / rate, a / n, v / n])
}

// The latest row at t seconds, or null once the recording is over.
export function rowAt(recording, t) {
  return t > recording.at(-1)[0] ? null : recording.findLast((row) => row[0] <= t)
}
