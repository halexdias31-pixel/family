# @family.

A tutoring business's site: a static front end on GitHub Pages (https://atfamily.co.uk), a Google Apps Script backend (`backend/`), and spreadsheets (the Ledger) as the database.

- **One core.** The front end is `js/` (store, sign, shell, access, view, core): one loader, one row, one pill, one save. Each kind (question, task, library, person, place, lesson) adds only its extras on top. The rest of `js/` is what `backend/files.json` serves.
- **One settings file.** Values the site and backend share live in `data/settings/settings.json`; the build turns it into one generated, never-committed module per side (`js/settings.js`, bundled first; `backend/00-gen-settings.gs`). Edit the json; no hand-edited file holds a copy (`tools/checks/settings-once.js`).
- **Generated files** are built on deploy; locally run `node tools/build.js --fast` when you need them. Never commit them.

## Shipping
- One fast check: `.github/workflows/checks.yml` runs the fast build then `tools/ci.js` (syntax, no spreadsheet id, a jsdom smoke test of the guest home and Questions › Maths). Under 3 minutes.
- Open a PR; merge with `gh api -X PUT repos/halexdias31-pixel/family/pulls/N/merge -f merge_method=merge` only when `checks` is green on the current head.
- Main deploys itself once green (`pages.yml`: backend via `apps-script.yml`, then the front end, then `tools/live-check.js`).
- No hourly or nightly jobs; no slow checks.

## Privacy
- Never put a real person's name, or a Ledger/spreadsheet id, in the repository.
- Never `git add -A`.

## The owner's one document
- `data/settings/owner.json` holds everything the owner wants: the model, how we work (standing orders, hard rules), the order of work, decisions, and every feature with its status. Read it first; `node tools/build.js --fast` draws it as `docs/owner.md`. Each idea there is a seedling in the site (kind `feature`). Never say a wish again in another doc (`tools/checks/owner.js`).

## Reference
- `data/settings/owner.json` (drawn as `docs/owner.md`) for decisions and features; `docs/owner-queue.md` (the log of owner requests; new wishes go into owner.json).
