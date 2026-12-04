# @family.

A tutoring business's site: a static front end on GitHub Pages (https://atfamily.co.uk), a Google Apps Script backend (`backend/`), and spreadsheets (the Ledger) as the database.

- **One core.** The front end is `js/` (store, sign, shell, access, view, core): one loader, one row, one pill, one save. Each kind (question, task, library, person, place, lesson) adds only its extras on top. The rest of `js/` is what `backend/files.json` serves.
- **One settings file.** Values the site and backend share live in `data/settings/settings.json`; the build copies them into `js/core.js` and `backend/constants.gs`. Edit the json, never the copies.
- **Principles.** `docs/principles.md` is a short guidance note (privacy, no prices to children, marking by code only, fewest steps). Nothing checks it.
- **Generated files** are built on deploy; locally run `node tools/build.js --fast` when you need them. Never commit them.

## Shipping
- One fast check: `.github/workflows/checks.yml` runs the fast build then `tools/ci.js` (syntax, the no-price-to-children rule, no spreadsheet id, a jsdom smoke test of the guest home and Questions › Maths). Under 3 minutes.
- Open a PR; merge with `gh api -X PUT repos/halexdias31-pixel/family/pulls/N/merge -f merge_method=merge` only when `checks` is green on the current head.
- Main deploys itself once green (`pages.yml`: backend via `apps-script.yml`, then the front end, then `tools/live-check.js`).
- No hourly or nightly jobs; no slow checks.

## Privacy
- Never put a real person's name, or a Ledger/spreadsheet id, in the repository.
- Never `git add -A`.

## Reference
- `docs/map-detail.md` (screens, data, deploying); `docs/owner-queue.md` (the to-do list; log every owner request there).
