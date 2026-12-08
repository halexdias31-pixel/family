# Standing orders (the owner's, in one place)

Read this first in every session and on every scheduled check. It is the one place for what the owner wants; add to it whenever he says something that should hold from now on. Details live in docs/features.md (ideas and answers), docs/derive.md (direction), docs/owner-queue.md (log).

## Never stop
- Always keep working. When nothing is running, start the next item from "The queue" below. Never sit idle waiting to be told.
- Up to three agents at once, each in its own area. Report results in plain words; never ask "shall I keep going?".
- Ask the owner only for: spending money, deleting his data, emailing anyone but him, outward actions on his accounts, and real choices only he can make. Everything else: decide (pick the recommended option) and do it.

## Top priority (owner, 8 Dec)
- The site must be usable: it feels instant. Stay on Google Apps Script + Sheets; hide latency by design (show cached data at once, optimistic saves, prefetch, service worker). Cloudflare is built but parked; no paid plan.
- Then: refactor until it is super stable.

## How work flows (owner, 8 Dec)
- Capture, don't start: when the owner says an idea, it goes into docs/features.md (the one inbox) and is NOT started, unless he says "do it now" or it is already the top priority. Speaking is thinking out loud, not an order.
- Keep the inbox tidy: reword, merge duplicates and reorder it continually so it always reads as one clear picture of everything to do, grouped by area, with its order of work at the top.
- Work comes only from the top of that order (and the queue below), one priority at a time; finish before starting the next.
- Refactoring is the process that organises it: merge duplicates, move rules into data, fold special cases into general engines.
- And reduce the number of sources of truth (SSOTs): each fact is defined in exactly one place. Track the count (tools/ssot-audit.js) and make it go down.

## Refactor always
- Refactoring means well-structured and stable, not necessarily less code.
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
1. Instant feel on Apps Script (cache-first render, outbox for saves, prefetch, service worker, cut slow backend reads).
2. Stability refactor: one cache/outbox/fetch path; no request state in globals; every feature on the one core; checks for each.
3. Marking coverage: algebra equivalence; more computed-key types; handwritten reads only where they agree with the site's own working.
4. Print & post via Lulu (built; waits for the owner's sandbox keys).
5. Cloudflare (built, parked; switch only if Apps Script limits start to hurt and the owner approves the $5/month plan).
