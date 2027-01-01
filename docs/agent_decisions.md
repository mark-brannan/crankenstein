# Agent decisions

Append-only. Each entry is a call an agent made in pencil: a default it took
under the one-way-door test, with its undo. Written by `agent-decision`; the
heading is the UTC stamp, so `agent_decisions.md#<stamp>` links one entry.

### 20261231t072334z
- crankenstein pr-title takes area: summary, as the repo has no release-please Undo: set conventional back to its default in .github/workflows/ci.yml ([#2](https://github.com/mark-brannan/crankenstein/pull/2))

### 20261231t072339z
- crankenstein gate is nonempty and pr-title only; no code to test Undo: add jobs to ci-gate needs ([#2](https://github.com/mark-brannan/crankenstein/pull/2))

### 20261231t072342z
- crankenstein queue PR carries no secret-scan workflow Undo: add a secret-scan caller workflow ([#2](https://github.com/mark-brannan/crankenstein/pull/2))

### 20261231t074113z
- PR titles are area: summary, since the repo has no release-please Undo: edit .github/workflows ([#2](https://github.com/mark-brannan/crankenstein/pull/2))

### 20261231t074118z
- No tests, coverage, prose-budget or release-please jobs until crankenstein has code Undo: edit .github/workflows ([#2](https://github.com/mark-brannan/crankenstein/pull/2))

### 20261231t074125z
- conflict-sweep runs on every branch, the shared workflow's current snippet, not the siblings' main-only copy Undo: edit .github/workflows ([#2](https://github.com/mark-brannan/crankenstein/pull/2))

### 20261231t135636z
- The resting voltage is not learned above 13 V, as a 12 V lead battery rests no higher Undo: change FULL in signalk/public/attempt.js ([#3](https://github.com/mark-brannan/crankenstein/pull/3#discussion_r5109641171)) ([#3](https://github.com/mark-brannan/crankenstein/pull/3))

### 20261231t140323z
- Only the demo shows the made-up usual range; a real server shows none until starts are recorded Undo: serve a range from the plugin instead of the page address ([#3](https://github.com/mark-brannan/crankenstein/pull/3#discussion_r5109643631)) ([#3](https://github.com/mark-brannan/crankenstein/pull/3))

### 20261231t171245z
- The live-page spec also records two things the page already did: the bars' place and which way each graph moves Undo: delete the last two bullets of specs/live-page.md ([#4](https://github.com/mark-brannan/crankenstein/pull/4))

### 20261231t171251z
- The requested spec starts a specs/ folder, with a one-line pointer in AGENTS.md Undo: move specs/live-page.md and drop the AGENTS.md pointer ([#4](https://github.com/mark-brannan/crankenstein/pull/4))

### 20261231t225919z
- coverage counts dev/ along with signalk/ and core/; c8 pinned at 12.0.0 as portolani ([#7](https://github.com/mark-brannan/crankenstein/pull/7))

### 20270101t065746z
- Release files: npm publishing is switched by the repository variable NPM_PUBLISH; release-please is skipped while neither app secret is set; the plugin package lists its files and carries a copy of LICENSE. Undo: revert the PR's commit ([#8](https://github.com/mark-brannan/crankenstein/pull/8))
