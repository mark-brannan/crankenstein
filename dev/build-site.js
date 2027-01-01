// Puts together the published site: play.html around the live page, with pretend-server.js in place of a server.
//   node dev/build-site.js [folder]       writes to site-dist unless told otherwise
// Folders keep their places, so the pages' own imports work as they are.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { playPage } from './play-page.js'

const from = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url))
const LIVE = '<script type="module" src="live.js"></script>'

export function buildSite(out) {
  // The folder is replaced whole, so only an earlier build may stand in it.
  const page = join(out, 'signalk/public/index.html')
  if (existsSync(out) && !(existsSync(page) && readFileSync(page, 'utf8').includes('pretend-server.js'))) {
    throw new Error(`${out} exists and is not a built site; not replacing it`)
  }
  rmSync(out, { recursive: true, force: true })
  mkdirSync(join(out, 'dev'), { recursive: true })
  cpSync(from('signalk/public'), join(out, 'signalk/public'), { recursive: true })
  for (const file of ['signalk/settings.js', 'dev/buttons.js', 'dev/pretend-server.js', 'dev/starter.js']) cpSync(from(file), join(out, file))

  const live = readFileSync(from('signalk/public/index.html'), 'utf8')
  if (!live.includes(LIVE)) throw new Error(`signalk/public/index.html no longer has ${LIVE}`)
  writeFileSync(page, live.replace(LIVE, `<script type="module" src="../../dev/pretend-server.js"></script>\n${LIVE}`))

  writeFileSync(join(out, 'index.html'), playPage({
    live: 'signalk/public/',
    // A button pressed while the live page is still loading waits for it.
    send: `((frame) => {
    const loaded = new Promise((done) => { frame.onload = done })
    return (name) => loaded.then(() => frame.contentWindow.postMessage(name, location.origin))
  })(document.querySelector('iframe'))`
  }))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) buildSite(process.argv[2] ?? from('site-dist'))
