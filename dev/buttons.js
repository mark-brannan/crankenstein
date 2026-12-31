// Works the page's buttons on a starter and sends its readings as Signal K deltas, rate times a second.
// play.js runs it beside a real server; pretend-server.js runs it in the browser.
const BATTERY = 'electrical.batteries.starter'
const seconds = () => performance.now() / 1000

const delta = ([a, v]) => JSON.stringify({
  context: 'vessels.self',
  updates: [{
    timestamp: new Date().toISOString(),
    values: [
      { path: `${BATTERY}.current`, value: Math.round(a * 10) / 10 },
      { path: `${BATTERY}.voltage`, value: Math.round(v * 1000) / 1000 }
    ]
  }]
})

// Three tries, the last of which catches: [when, action].
export function threeTries(starter, t) {
  const press = (catches) => (now) => starter.press(now, catches)
  const release = (now) => starter.release(now)
  return [[t, press(false)], [t + 2.5, release], [t + 5, press(false)], [t + 8.5, release], [t + 11, press(true)], [t + 16, release]]
}

export function runButtons(starter, reading, rate, send) {
  let queue = [] // presses and releases to come
  // Timers here run late by a millisecond or so; counting from the start keeps the rate true.
  const began = seconds()
  let sent = 0
  setInterval(() => {
    const t = seconds()
    while (queue.length && queue[0][0] <= t) queue.shift()[1](t)
    if ((t - began) * rate < sent) return
    sent = Math.floor((t - began) * rate) + 1
    send(delta(reading(t)))
  }, 1)
  return {
    press: () => starter.press(seconds(), false),
    catch: () => starter.press(seconds(), true),
    release: () => starter.release(seconds()),
    three: () => (queue = threeTries(starter, seconds()))
  }
}
