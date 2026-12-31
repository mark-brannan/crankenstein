# AGENTS.md

Crankenstein records every engine start and reads the start battery from it. An
npm workspace, with no code yet:

- `core/`: the calculation. It imports nothing from Signal K and is not
  published.
- `signalk/`: the Signal K server plugin, `signalk-crankenstein` on npm once
  there is code.

There is nothing to build or test yet. CI runs the shared checks from
[mark-brannan/.github](https://github.com/mark-brannan/.github). A pull request
is titled `area: summary`.
