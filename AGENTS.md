# AGENTS.md

Crankenstein records every engine start and reads the start battery from it. An
npm workspace:

- `core/`: the calculation. It imports nothing from Signal K and is not
  published.
- `signalk/`: the Signal K server plugin, `signalk-crankenstein`, not yet
  published. `public/` is the live page; it runs in the browser as it is, with
  no build step.
- `dev/`: tools for trying it with no boat. `starter.js` is a made-up starter
  motor on a small diesel, used by the tests too; `usual.js` makes the gray
  "usual range" from forty of its starts.
- `specs/`: decisions about how it looks and behaves.

`npm test` runs the tests. `npm run play` opens a throwaway Signal K server and a
page with a "Hold to crank" button; it never touches a real server's settings.
`npm run site` builds the same page to run with no server, in `site-dist/`;
`pages.yml` publishes it from main.
CI runs the tests and the shared checks from
[mark-brannan/.github](https://github.com/mark-brannan/.github). A pull request
is titled `type(area): summary`, which release-please reads: merging its release
pull request tags `signalk-crankenstein-vX.Y.Z`. Publishing to npm is off until the
repository variable `NPM_PUBLISH` is `true` (see `publish.yml`).
