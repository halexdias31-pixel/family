# @family. — where to start

A tutoring business's site: static front end on GitHub Pages, Google Apps Script backend (`backend/`), spreadsheets as the database.

**Purpose:** children learn.
**Bedrock:** lawful, pays for itself, the owner without worry.
**Method:** the fewest base facts; everything else derived. Nothing hand-made (owner, 30 Nov): content, lists and mappings come mechanically from their source; hand entry only for facts a person alone can give. No manual steps (owner, 30 Nov): nothing waits on the owner or on Claude to run, press, delete or tidy; jobs, migrations, cleanups and backups run and expire by themselves in code.

## Before any work
- Read the Ledger `claude_notes` rows whose column is `Handover` (16 Nov), then the `Principles` rows N-20261116-ss1…ss9: the plan in order.

## Reading cheaply
- Grep first, then Read a line range. Never Read a big file whole (`style.css`, `check/states.js`, `data/*.json` — use a `node -e` one-liner).
- Cut files are read as one: Find by `tools/find-src.js`; `me-*`, `shell-*`, `book-*` by `tools/piece-src.js`.
- A comment ending `§` was shortened (its old story is gone). A pathless Grep skips `docs/`, `data/`, `attic/`.

## Commands
- Checks run in CI, never by hand (owner, 30 Nov): `.github/workflows/checks.yml` runs the build, the ten kept checks, `tools/pin-hash.js`, `tools/answers-attached.js` and `tools/one-fact.js` (no base fact stored twice) on every PR and push to main; red blocks the merge and Pages deploys only after green. `.github/workflows/site-walk.yml` walks the live site after each deploy and nightly; a failure files a `site-walk` issue. Design from first principles; ship after `node tools/build.js --fast` when you need generated files locally. No full build.

## Reference
- `docs/map-detail.md` (screens, data, deploying, CI; grep it); the past is in git log.
- `docs/owner-queue.md` is the to-do list. Every owner request is logged in owner-queue's Owner-asked section the moment it's said.

## How Claude works (owner, 29 Nov)
- Parallel jobs, one area each (owner, 30 Nov): each in its own worktree, merged to main when ready; generated files are built on deploy, not committed, so jobs only clash on real source files.
- Faster by design (owner, 30 Nov): Claude makes itself faster without asking: more parallel jobs on smaller areas, shared files split per area (the build finds them, no hand lists), small changes shipped as soon as CI is green, mistakes made impossible at the source rather than found later.
- One fact, one place (owner, 30 Nov): a record holds another's fact only as its id; the write path refuses copies. Checks run in CI, never by hand.
- A change that follows from the principles ships without asking first; tell the owner after. Ask only for a new fact or taste.
