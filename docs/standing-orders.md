# Standing orders (the owner's, in one place)

Read this first in every session and on every scheduled check. It is the one place for what the owner wants; add to it whenever he says something that should hold from now on. Details live in docs/features.md (ideas and answers), docs/derive.md (direction), docs/owner-queue.md (log).

## Never stop
- Always keep working. When nothing is running, start the next item from "The queue" below. Never sit idle waiting to be told.
- Up to three agents at once, each in its own area. Report results in plain words; never ask "shall I keep going?".
- Ask the owner only for: spending money, deleting his data, emailing anyone but him, outward actions on his accounts, and real choices only he can make. Everything else: decide (pick the recommended option) and do it.

## Refactor always
- Refactor and derive everything: one way to do each thing; fewer sources of truth; no arbitrary values; rules as data, not code.
- Code may grow if it is more stable; duplication must not grow.
- Each feature tidies only what it touches; a general engine beats a special case (e.g. Docket rules: skip / only / cap / prefer).
- Goal: the site "just works".

## Hard rules
- No AI in marking: one mechanical marker, by question type. Never a wrong score: "Can not be marked yet" instead.
- Children never see prices. No real names, addresses or spreadsheet ids in the repo. Never `git add -A`; never commit build output.
- Merging is always wanted: merge every PR as soon as `checks` is green on its head (owner, 8 Dec: "obviously merge it"). Never merge red; never empty commits, close/reopen, or cancelled runs to kick CI.
- Backups before any Ledger deletion.

## The queue (top first; move items to docs/owner-queue.md when done)
1. Importer: every new source is one entry in data/settings/sources.json; keep proving "a new source needs only data".
2. Marking coverage: read handwritten answer sheets (1st Class Maths, Corbettmaths) only where the site's own working agrees; teach the marker more question types.
3. Email any worksheet or paper to a student as a proper feature (sample built by hand 8 Dec).
4. Docket on one engine: prayers, chores, food, exercise as lists picked by the same rules.
5. E-ink (Waveshare 1.54, reuse old docket-screen firmware): refresh every 15 min, shows a Finder selection the owner syncs.
6. Print & post via Lulu (built; waits for the owner's sandbox keys).
7. Database switch (Firebase) — not now; owner decides when.
