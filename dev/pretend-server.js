// Stands in for the Signal K server on the published site, so the live page runs there unchanged.
// build-site.js loads it ahead of live.js; the page around it posts the name of each button pressed.
import { withDefaults } from '../signalk/settings.js'
import { runButtons } from './buttons.js'
import { Starter } from './starter.js'

const realFetch = window.fetch
window.fetch = (url, options) => url === '/signalk/v1/api/crankenstein/settings'
  ? Promise.resolve(new Response(JSON.stringify(withDefaults())))
  : realFetch(url, options)

let socket = null
window.WebSocket = class {
  constructor() {
    socket = this
    setTimeout(() => this.onopen())
  }

  send() {} // the subscription; both paths are always sent
}

const starter = new Starter()
const actions = runButtons(starter, (t) => starter.at(t), 100, (data) => socket?.onmessage?.({ data }))
addEventListener('message', (e) => {
  if (e.origin === location.origin && Object.hasOwn(actions, e.data)) actions[e.data]()
})
