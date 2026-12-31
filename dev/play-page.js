// Fills in play.html: where the live page is, and how a button reaches the starter.
import { readFileSync } from 'node:fs'
import { madeUpStarts, usualRange } from './usual.js'

export function playPage({ live, send, query = 'panels', recording = false }) {
  const fill = {
    live: `${live}?${query}#${JSON.stringify(usualRange(madeUpStarts()))}`,
    send,
    replay: recording ? '' : 'hidden'
  }
  return readFileSync(new URL('play.html', import.meta.url), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, name) => fill[name])
}
