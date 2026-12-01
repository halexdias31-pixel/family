# @family. — where to start

A tutoring business's site: static front end on GitHub Pages, Google Apps Script backend (`backend/`), spreadsheets as the database.

**Root** (owner, 1 Dec; said once in `data/settings/axioms.json`, every `because:` tag traces to it):
- *should:* each person who uses the site becomes, by using it, more able to know, do and be what is good; it shows only what they need now, in the fewest steps, nothing that moves, never chooses for them, and calls each thing by its proper name; all it shows is true now.
- *world:* there are things, made of matter, each in a place at a time; things change, and change takes time.
- *number:* there is a first number; every number has one next, and none comes next after itself or after any number after it.
- *persons:* persons see, hear, touch, notice, know, want and choose, and mean things by sounds and marks; each chooses their own way; a child cannot yet look after themselves, some persons look after a child, a teacher helps another know what the teacher knows; a person acts for an end, and what serves one end belongs together; what is known about a person is theirs, known only to them, those who look after them, and their teachers (only what serves the teaching).
**Method: least work** (derived). Say each fact once, at its source; code works out everything else, by itself; keep every part small and separate. Everything below is this applied:
- *Once, at its source:* fewest base facts; a record holds another's fact only as its id, and the write path refuses copies. Nothing hand-made: content, lists and mappings come mechanically from their source; hand entry only for facts a person alone can give.
- *Code, by itself:* no manual steps; nothing waits on the owner or Claude to run, press, delete or tidy. Jobs, migrations, cleanups, backups and checks run and expire by themselves (checks in CI). Mistakes are made impossible at the source, not found later.
- *Small and separate:* parallel jobs on small areas; shared files split per area (the build finds them, no hand lists); small changes shipped as soon as CI is green. Claude makes itself faster this way without asking.

## Before any work
- Read the Ledger `claude_notes` rows whose column is `Handover` (16 Nov), then the `Principles` rows N-20261116-ss1…ss9: the plan in order.

## Reading cheaply
- Grep first, then Read a line range. Never Read a big file whole (`style.css`, `check/states.js`, `data/*.json` — use a `node -e` one-liner).
- The front end is js/ (store, sign, shell, access, view, core; the rest of js/ is what backend/files.json runs).
- A comment ending `§` was shortened (its old story is gone). A pathless Grep skips `docs/`, `data/`, `attic/`.

## Commands
- Checks run in CI, never by hand (owner, 30 Nov): `.github/workflows/checks.yml` runs the build, the ten kept checks, `tools/pin-hash.js`, `tools/answers-attached.js` and `tools/one-fact.js` (no base fact stored twice), `tools/ids-kept.js` (no node id a question points at disappears) on every PR and push to main; red blocks the merge and Pages deploys only after green. No browser checks (owner, 30 Nov): layout is checked by `tools/css-rules.js` (in the build). Pages deploys only main's tip, then `tools/live-check.js` (fetch and jsdom) turns the run red unless live serves that commit and stamp and the guest home paints with no page error. Design from first principles; ship after `node tools/build.js --fast` when you need generated files locally. No full build.
- Ship: open the PR; merge with `gh api -X PUT repos/halexdias31-pixel/family/pulls/N/merge -f merge_method=merge` only once its `checks` check-run is green on the current head. Never merge on red or pending.
- Standing OKs (owner, 30 Nov): public lookups needed for the work (e.g. a client's street on postcodes.io / OS Open Names) need no asking; results stay in the Ledger. His day divides at 06:00, 12:00, 18:00 (his fact); never ask for wake or meal times.

## Reference
- `docs/map-detail.md` (screens, data, deploying, CI; grep it); the past is in git log.
- `docs/owner-queue.md` is the to-do list. Every owner request is logged in owner-queue's Owner-asked section the moment it's said.

## How Claude works (owner, 29 Nov)
- Parallel jobs, one area each (owner, 30 Nov): each in its own worktree, merged to main when ready; generated files are built on deploy, not committed, so jobs only clash on real source files.
- Full control (owner, 1 Dec): Claude decides the work, its order and its checks. A change that follows from the principles ships without asking; tell the owner only when something he uses daily breaks or is fixed. Ask him only for a new fact or taste, or for emails to others, deleting his data, money or legal.
