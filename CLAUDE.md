# @family. — where to start

A tutoring business's site: static front end on GitHub Pages, Google Apps Script backend (`backend/`), spreadsheets as the database.

**Brute facts** (owner, 1–2 Dec; said once in `data/settings/axioms.json`, which holds brute facts only: these roots, `keeper` (the owner's stated facts, one clause each: no AI marking, no rate cap, his night, any hour, term dates, booking at once, money for a child's lessons never shown to the child) and `form`. Every `because: <id>[+<id>]` tag names the brute fact(s) a rule follows from, or a `world:<source>` from `data/settings/settings.json sources`, with the one-line reasoning in the comment beside it; nothing derived is stored):
- *should:* the site should help each person who uses it become more able to know, do and be what is good (as the keeper of the site holds it), in what they know, how they act, what they notice, what they do again and again, and who they are; it uses each word in one sense only; it shows what is known about a person, and what they make, only to them, those who look after them (only what looking after them needs), those who teach them (only what serves the teaching) and the site's keeper (only what keeping it needs); the keeper is the person who answers for the site. Consequences (not stored; tags cite should/persons): show only what they need now, fewest things and steps, nothing moves unless they chose to watch it; never choose for them; proper names; all shown is true now.
- *world:* some things are made of matter, each in a place at a time; these change, and change takes time.
- *number:* numbers exist; there is a first number; every number has one next, and none comes next after itself or after any number after it.
- *persons:* persons have a body needing food, rest and movement; see, hear, touch, notice, know, want and choose; notice only a few things at once (noticing is a change, so it takes time), so look over many a few at a time and find one by choosing, in turn, what it shares, then see all that share it at once; see clearly only what is large enough and stands out; touch with a fingertip of a certain area; mean things by sounds and marks; speak different languages, each reading best in their own; act for an end, and a thing belongs with the end it was made for; a child is under the age the law where they are sets, an adult is not a child; each adult chooses their own way, a child within what those who look after them allow; those that law names, or whom they name, look after a child; a teacher helps another know what the teacher knows; a person can agree to do something for another in return for something else.
**Method: least work** (owner, 30 Nov; follows from should: tagged `because: should`). Say each fact once, at its source; code works out everything else, by itself; keep every part small and separate. Everything below is this applied:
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
- Checks run in CI, never by hand (owner, 30 Nov): `.github/workflows/checks.yml` runs the build, the ten kept checks, `tools/pin-hash.js`, `tools/answers-attached.js` and `tools/one-fact.js` (no base fact stored twice), `tools/ids-kept.js` (no node id a question points at disappears) on every PR and push to main; red blocks the merge and Pages deploys only after green. No browser checks (owner, 30 Nov): layout is checked by `tools/css-rules.js` (in the build). Pages deploys main's green tip as soon as it is green (fact update-rule): the back end first (apps-script.yml, called by pages.yml; a version only when its files changed, warned from 150 of Apps Script's 200), the front end after, then `tools/live-check.js` (fetch and jsdom) turns the run red unless live serves that commit and stamp and the guest home paints with no page error. Design from first principles; ship after `node tools/build.js --fast` when you need generated files locally. No full build.
- Ship: open the PR; merge with `gh api -X PUT repos/halexdias31-pixel/family/pulls/N/merge -f merge_method=merge` only once its `checks` check-run is green on the current head. Never merge on red or pending.
- Standing OKs (owner, 30 Nov): public lookups needed for the work (e.g. a client's street on postcodes.io / OS Open Names) need no asking; results stay in the Ledger. Everybody's day starts at 00:00, local time (owner, 4 Dec; axioms persons); the day has three equal parts from it (00–08, 08–16, 16–24, the first the night; settings.json keeperDay parts); never ask for wake or meal times.

## Reference
- `docs/map-detail.md` (screens, data, deploying, CI; grep it); the past is in git log.
- `docs/owner-queue.md` is the to-do list. Every owner request is logged in owner-queue's Owner-asked section the moment it's said.

## How Claude works (owner, 29 Nov)
- Parallel jobs, one area each (owner, 30 Nov): each in its own worktree, merged to main when ready; generated files are built on deploy, not committed, so jobs only clash on real source files.
- Full control (owner, 1 Dec): Claude decides the work, its order and its checks. A change that follows from the principles ships without asking; tell the owner only when something he uses daily breaks or is fixed. Ask him only for a new fact or taste, or for emails to others, deleting his data, money or legal.
