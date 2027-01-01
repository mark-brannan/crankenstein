# Contributing

Thanks for looking. crankenstein is early: only the live page works so far. The [README](README.md) says what it is meant to become.

## Setting up

```shell
git clone https://github.com/mark-brannan/crankenstein.git
cd crankenstein
npm ci
npm test
```

Node 22 or newer. `npm run play` opens a throwaway Signal K server and a page with a "Hold to crank" button; the first run downloads the server.

## Before you open a pull request

- Branch from latest `main`. One logical change per pull request.
- `core/` imports nothing from Signal K.
- Decisions about how it looks and behaves are in [specs/](specs/).
- Title the pull request `type(area): summary`, for example `fix(signalk): read a start from a slow source`. It becomes the commit subject, and the release notes are built from it: `feat`, `fix`, `perf`, `revert` and `deps` changes under `signalk/` are listed.

## Bugs

Open an [issue](https://github.com/mark-brannan/crankenstein/issues) saying what you did, what you saw and which Signal K paths your battery reports on. Security problems go through [SECURITY.md](SECURITY.md), privately.

## Code of Conduct

Participation is governed by the [Code of Conduct](https://github.com/mark-brannan/.github/blob/main/CODE_OF_CONDUCT.md), the org-wide default.

## Licence

Contributions are licensed under the [AGPL-3.0](LICENSE) that covers the project.
