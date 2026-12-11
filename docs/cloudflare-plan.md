# The backend on Cloudflare Workers + D1 (owner, 8 Dec)

Moving the backend and the database from Google Apps Script + Sheets (the Ledger) to Cloudflare Workers + D1. Status and the owner's decision: `data/settings/owner.json` (feature `cloudflare`).
**Phase 1 (this document's PRs)** builds the new backend beside the old one and proves it answers the same. Nothing is deployed, nothing is cut over, and the front end still calls Apps Script.
**Phase 2** waits for the owner's Cloudflare account and API token. It deploys the Worker, copies the Ledger, proves the copy, and only then flips the switch.

## 10 Dec: the plan with Sheets kept as the Ledger (PLAN ONLY, nothing live changed)

Why now: every Apps Script deploy mints a version, the cap is 200, the API cannot delete one (`apps-script.yml`, `tools/apps-script-gate.js` stops at 180), so the owner prunes by hand. And every call pays Apps Script's floor: a bare ping is **2.6 s** live, a guest payload 3.7 s by curl and 5.3 s cold in the browser (`docs/owner-queue.md`, 8 Dec). A Worker has no version cap (every deploy replaces the last; Cloudflare keeps a rollback history) and starts in milliseconds.

This variant moves **only the code** to Cloudflare. The Ledger stays the Google spreadsheet, reached through the Sheets REST API with a Google **service account**. D1 (the sections further down) becomes an optional later step, not a precondition.

### 1. What exists (phase 1, on main)

- `worker/src/index.mjs` (router: GET to `doGet`, POST to `doPost`, CORS), `book.mjs` (a synchronous Spreadsheet look-alike over a snapshot), `store.mjs` (D1 reads and guarded writes), `google.mjs` (Google's services), `sha256.mjs`, `schema.mjs`, `worker/wrangler.toml` (no ids).
- `tools/worker-build.js` bundles the very same `backend/*.gs` into `worker/gen/backend.mjs` (never committed). One implementation of every action.
- `tools/worker-test.js` + `tools/checks/worker-parity.js` + `tools/lib/worker-fixture.js`: in CI, miniflare and a made-up Ledger, 16 calls in the front end's shapes sent to Apps Script's code (`tools/lib/backend-vm.js`) and to the Worker; replies, Ledger rows, script properties and outbox must match; three planted faults must be caught. **It proves the same code gives the same answers on a local D1. It does not touch Google, Sheets, Drive, mail, triggers or the real Ledger.**
- `tools/worker-copy.js` (Ledger export to D1 SQL, and row-for-row verify), `tools/worker-cloud.js` + `.github/workflows/cloudflare.yml` (by hand only: checks a Cloudflare token, makes a D1 database; deploy not built).
- `settings.json backendBase` `{use: "apps-script", worker: ""}`; `js/store.js API_USE` honours it; empty `worker` falls back to Apps Script.

Coverage today:

| area | on the Worker today | needed for Sheets-as-Ledger |
|---|---|---|
| Sheets access and auth | D1 only (`store.mjs`); no Google auth at all | a new `sheets.mjs` store: service-account JWT (RS256 via WebCrypto) to an access token, `values:batchGet` for the snapshot, `values:batchUpdate` for changed rows. `book.mjs` stays as is |
| locking (`LockService`) | D1 transaction + version guard | Sheets has no transaction. A version cell (`_meta!A1`) read before and checked after, plus a Durable Object (or single-writer queue) that serialises writes. Apps Script and Worker must **not both write** at once: whichever is not `use` gets `READ_ONLY=1` |
| script properties | `_props` table | a `_props` tab in the Ledger (owner-only), secrets as Worker secrets |
| `CacheService` | isolate memory | same; optionally Workers KV (free: 1,000 writes/day) |
| Drive (videos, papers, photos, backups) | throws `GoogleOnly` | same service account, Drive REST; handlers made two-step (async fetch, then the sync handler) |
| mail (`MailApp`) | queued to an outbox, never sent | send after reply with `ctx.waitUntil`: Gmail API (only with Workspace delegation) or a provider (Resend/Postmark free tiers) |
| `UrlFetchApp` (Lulu, GitHub CI alarm, council pages, push) | throws | `fetch`, made async like Drive |
| push notifications (`push.gs`, VAPID ES256 in plain JS) | not exercised | WebCrypto ECDSA P-256 can sign natively; sent through the same async fetch step |
| triggers and nightly jobs (keep-warm, alarm flush, library Drive hourly, lib step, setup, nightly backup) | none | Cron Triggers (free: 5 per account) calling the same functions; keep-warm and on-edit triggers dropped. Nightly backup stays a Drive copy of the spreadsheet (one Drive API `files.copy`) |
| owner jobs / `migrate_` (`?run=`, `access-job-*.gs`) | store-only jobs run | same; jobs that touch Drive wait for the async step. **Owner jobs could stay on Apps Script**: it still holds the code, so a job is run there with no new version needed if it ships with a normal deploy |
| papers pipeline (`papers.yml`, `libImportMachine`, `papersDrive`) | store part works; Drive part throws | Drive step as above; CI key hash written into the Worker build as into `backend/ci-key.gs` |
| CPU | ~20 ms per request to set up 14k lines | over the **Free** plan's 10 ms CPU; see 5 |

### 2. What is needed to run fully on Cloudflare (Sheets kept)

Code (Claude, in PRs, nothing live until the flip):
1. `worker/src/sheets.mjs`: token from `GOOGLE_SERVICE_ACCOUNT_JSON` (cached ~55 min in the isolate), snapshot by `batchGet` of the tabs the backend reads (`items`, `events_log`, `things`, `claude_notes`, `_props`, the required tabs), sparse library rows by A1 range (the `NeedRows` retry already exists), writes by `batchUpdate`/`append`.
2. A store switch in `index.mjs`: `STORE=sheets|d1` (a Worker variable), so the parity test runs the Worker on both.
3. A Durable Object `Writer` that every write passes through (one at a time, re-reads the version cell, re-runs on a lost race). Free plan includes SQLite-backed Durable Objects.
4. Async steps for Drive, mail, fetch, push; Cron Triggers in `wrangler.toml`.
5. `READ_ONLY` gate in `postRun_` (Apps Script and Worker both honour it).
6. Deploy: finish `cloudflare.yml` (`wrangler deploy` on main after `checks`, still `workflow_dispatch` until the owner says go).
7. `tools/live-check.js`: take the backend address from `backendBase` and run its API checks against **both** Apps Script and the Worker on every deploy (today it reads only the Apps Script address from `js/store.js`).
8. Parity test extended: a fake Sheets API (local HTTP stub) so CI proves `sheets.mjs` without a real Ledger.

Secrets (Worker secrets, entered by the owner with `wrangler secret put` or the dashboard, never in the repo or chat): `GOOGLE_SERVICE_ACCOUNT_JSON`, `LEDGER_ID` (the spreadsheet id: a secret too, the repo must not hold it), `PIN_PEPPER`, `AUTH_PEPPER`, `AUTH_SECRET` (copied exactly from Apps Script's properties, or every PIN and session breaks), `LULU_CLIENT_KEY`, `LULU_CLIENT_SECRET`, `LULU_API`, `GITHUB_TOKEN`, VAPID private key, a mail key if chosen. GitHub Actions secrets for the deploy: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.

### 3. Cut-over, with Apps Script as the instant fallback

1. **Shadow.** Deploy the Worker with `use: apps-script`. live-check calls both on every deploy, read-only actions only (ping, guest payload, library read, docket text), and compares replies. A week of green.
2. **Test account.** The owner signs in on the Worker's workers.dev address with the test account; writes go to the real Ledger (same spreadsheet), with Apps Script still live. Writes from both are safe only through the version cell; keep this short.
3. **Flip.** One PR: `backendBase {use: "worker", worker: "https://family-api.<account>.workers.dev"}`. Apps Script stays deployed and untouched, with `READ_ONLY` off (no data to copy back: it is the same spreadsheet). Merge on green; live-check runs against both.
4. **Fallback** (seconds of work, one deploy): set `use` back to `apps-script`. Nothing to copy, because the Ledger never moved. The front end's outbox retries any save that failed during the switch.
5. After a month without a fallback: Apps Script deploys stop (no new versions); keep it as the fallback code. D1 stays a later, separate decision.

### 4. What the owner must do (step by step)

1. Make a Cloudflare account at dash.cloudflare.com (free). Turn on two-factor sign-in.
2. Note the **Account ID** (Workers & Pages, right side).
3. My Profile, API Tokens, Create Token, Custom: **Account, Workers Scripts, Edit**; **Account, Account Settings, Read**; (**Zone, Workers Routes, Edit** only if the API should live at api.atfamily.co.uk). Copy the token once.
4. In GitHub, repo Settings, Secrets and variables, Actions: add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Run the Cloudflare workflow by hand once: it says only "token valid".
5. In Google Cloud console (the same Google account that owns the Ledger): make a project, enable **Google Sheets API** and **Google Drive API**, IAM, Service accounts, create one (no roles), Keys, Add key, JSON. Download it.
6. Share the Ledger spreadsheet and the videos, papers and backups folders with the service account's email (Editor).
7. In Cloudflare, Workers, the worker (after the first deploy), Settings, Variables and secrets: add `GOOGLE_SERVICE_ACCOUNT_JSON` (paste the file), `LEDGER_ID`, and the peppers and keys from Apps Script, Project settings, Script properties (names in 2). Delete the downloaded JSON file afterwards.
8. Choose mail: a provider (Resend or Postmark, free tier, verify the atfamily.co.uk domain with their DNS records) or Gmail with Workspace delegation.
9. Decide the plan (see 5), then say go for the shadow, then for the flip.

### 5. Speed and cost

- **Measured today (Apps Script):** bare ping 2.6 s; guest payload 3.7 s (curl), 5.3 s cold in the browser; sign-in up to 15 s (owner, 10 Dec).
- **Estimated (Worker + Sheets API), not measured:** Worker start under 50 ms; a Google token is cached; the snapshot is one `batchGet`, typically 150 to 400 ms from Cloudflare's London edge; a write adds a `batchUpdate` of 150 to 400 ms. So a ping about **0.05 s**, a read about **0.3 to 0.6 s**, a save about **0.6 to 1 s**: roughly 5 to 8 times faster. With D1 later, reads drop to about 50 ms. The first real number comes from the shadow week (live-check times both).
- **Free plan** (Workers Free): 100,000 requests a day, **10 ms CPU per request**, 5 Cron Triggers, Durable Objects (SQLite) included, KV 100,000 reads / 1,000 writes a day. Requests fit easily. **CPU does not**: setting up 14k lines costs about 20 ms per request (phase 1 measurement), so the Free plan would fail requests unless the bundle is trimmed (lazy per-action loading, an estimate that needs proof).
- **Workers Paid: $5 a month** (10 million requests, 30 s CPU). The owner's standing order is "no paid plan", so this is the open decision.
- Sheets API quota: 300 reads and 300 writes a minute per project, free; ample for this site.
- Google Cloud service account: free.
- Mail provider: free tiers (Resend 3,000 a month) cover today's volume.

### The open decision

Recorded in `owner.json` `open`: pay $5/month for Workers Paid and move the code to Cloudflare (Sheets kept), or stay on Apps Script and keep pruning versions; or first try to fit the Free plan's 10 ms CPU.

---

## The one idea: the same code, on a different store

The backend is about 14,000 lines of `.gs` code (`backend/`) plus the shared `js/` files `backend/files.json` names. Rewriting it action by action would mean a second backend that drifts from the first, and every rule would end up written twice. So the Worker runs **the very same code**:

- `tools/worker-build.js` (a fast build step) wraps every file Apps Script runs, in Apps Script's own A–Z order (`tools/lib/backend-vm.js files()`), into one module, `worker/gen/backend.mjs`. The module has one factory, `backend(google)`, that returns `{ doGet, doPost }`. The file is built and never committed (`worker/.gitignore`). Settings stay shared for free: the bundled `backend/constants.gs` already holds `SHARED_SETTINGS`, written by the build from `data/settings/settings.json`. The Worker has no constants of its own.
- `worker/src/google.mjs` supplies the Google services the `.gs` code calls (`SpreadsheetApp`, `PropertiesService`, `Utilities` and the rest), backed by D1 and plain JavaScript.
- `worker/src/index.mjs` is the one router. `GET ?params` goes to `doGet(e)`, a JSON `POST` goes to `doPost(e)`, and `OPTIONS` is answered for CORS. Each request gets a fresh backend instance, as a fresh Apps Script instance would.

So every action keeps exactly one implementation. The table below says what each action needs from the platform.

### Why the store is a snapshot, and how sync code meets async D1

Apps Script code is synchronous: `sheet.getRange(...).getValues()` returns at once. D1 only answers through promises. The Worker therefore:

1. **reads a snapshot** before running. One query gets the Ledger's version (`_meta.v`). If this isolate already holds that version in memory, nothing more is read. Otherwise every tab is read, in one D1 batch.
2. **runs the request** synchronously against the snapshot (`worker/src/book.mjs`, a Spreadsheet look-alike). Every write is recorded.
3. **writes back only the changed rows** in one D1 batch, which is a transaction. The batch's first statement is a guard: `_guard` accepts a row only when the version has moved, and its `CHECK (x = 0)` then fails the whole batch. A request that lost a race is run again on the new version. This is the work `LockService` did on Google.
4. **sparse tabs**: the library tabs (`kinds.json ledger.kept`: `lib_questions`, `lib_projects`) are never read whole. When the code asks for rows the snapshot lacks, `book.mjs` throws `NeedRows`. The Worker then reads those rows (a block of 500), or the whole column when the code reads one column top to bottom (`libIndex_`), and runs the request again from the start. Nothing is written until a run completes.

The cost of this design is about 20 ms of CPU per request to set up the backend's 14k lines, plus the reads. **This is above the Workers Free plan's 10 ms CPU limit, so the Worker needs Workers Paid ($5/month, 30 s CPU).** That is a spending decision for the owner.

## Schema in D1 (derived, never typed)

`worker/migrations/0001_ledger.sql` is generated by `tools/worker-build.js` and never committed. It comes from:

- every tab in `kinds.json` `ledger.columns` (as `SCHEMA` in the built `cards-gen.gs`): people, qualifications, library_cards, receipts, venues, jobs, events, terms, herd, facts, pricing, config, options, rooms, posts, post_reactions, post_votes, post_comments, push_tokens, records, family, answers, submissions, reports, claude_notes, client_errors, health_log, lens_log, applications, lib_*, lib_log, digest_log, holidays, exams, trips, promo_codes. Most of these are old, locked tabs (`ledger.moved`). They are copied so the archive is whole, and the code never reads them.
- the backend's `WHERE` (the tabs it really reads and writes): `items`, `events_log` (columns from `ledger.events`: at, who, kind, what, item, data), `things` (`store-things.gs ITEMS_COLS`: **id | kind | words | goal | set | time | fields**), `claude_notes`, and the `lib_*` tabs (id, checksum, parts, content_1..6).

| table | holds |
|---|---|
| `t_<tab>` | one row per sheet row: `_row INTEGER PRIMARY KEY` (the sheet's own row number), one **untyped** column per header (SQLite keeps a number a number and text text, as Sheets does), and `_t`, the types SQLite would lose, as JSON (`d` a date, `b` a tick, `j` an object) |
| `_tabs` | name, header row (row 1, as JSON), row count, the column for each header position |
| `_props` | the script properties: sessions `AUTH_S_*`, `AUTH_TRIES_*`, `AUTH_RESET_*`, `PIN_BACKUP_*`, `MIGRATED_*`, `LIB_MIGRATION`, `LIB_GEN`, … (the secrets are separate: see below) |
| `_meta` | `v`, the Ledger's version: every write moves it |
| `_guard` | always empty. It exists only to fail a stale write (above). |
| `_outbox` | mail the code sent (`MailApp.sendEmail`), held for the sender (phase 2) |

If the code widens a sheet (`core.gs tabWiden_`), the store adds the column (`ALTER TABLE ADD COLUMN`) in the same batch. A blank, repeated or `_`-led header becomes `_c<n>`.

The PIN keeps its exact Apps Script semantics. The `pin` cell holds `h1$<salt>$<sha256(pepper|salt|pin)>`. `PIN_PEPPER` is a secret and never sits in a table, so a copy of D1 alone gives no PIN back. Because SHA-256 must answer synchronously inside the code, it is done in plain JavaScript (`worker/src/sha256.mjs`, checked against node's crypto).

## Action by action

Every row runs the same handler on both platforms. "Worker" says what it needs there.

| call | handler | Worker |
|---|---|---|
| GET `?ping=1` / `?ping=setup` | doget.gs keep-warm, `setupOnAdminLoad_` | works. Setup books a trigger: on the Worker a **Cron Trigger** runs `setupRun` (phase 2) |
| GET payload (guest; `?person&token&asks=1`) | `getBuild_`, `getAsks_`, CacheService | works (tested). Cache is the isolate's memory |
| GET `?docket=` / `?do=` | post-account.gs `docketAddress_` | works (tested) |
| GET `?alarm=ci&run=` | nightly.gs `alarmFromCi_` (asks GitHub) | **needs a fetch**: phase 2 (async) |
| GET `?cards=machine`, `?jobs=proven`, `?jobs=done`, `?quota` | library-machine.gs, setup.gs | works (store only); quota is Google's, dropped |
| GET `?run=<job>`, `?triggers`, `?setup` | setup.gs, access-jobs.gs (owner jobs, migrations) | works on the store. Jobs that touch Drive wait for phase 2 |
| POST `verifyLogin` (probe, PIN, lock, sessions) | post-signin.gs, dopost.gs `signInRow_`, booking-auth.gs | works (tested: probe, wrong PIN, first sign-in hashing a plain PIN with PIN_PEPPER, the session) |
| POST `register` | post-signin.gs | works on the store. Its email goes to `_outbox` |
| POST `changePin` | post-signin.gs | works (tested) |
| POST `clientError` | post-signin.gs | works (tested) |
| POST `item` (door get/list/save/delete; mode set/write/print) | items.gs `postItem_` | works (tested: todo save with stale base and retry, library rows by id through the sparse tab). `mode: print` (Lulu) needs a fetch: phase 2 |
| POST `submitAnswer` | post-learning.gs | works (tested) |
| POST `docketImport`, `docketAgain` | post-account.gs | works on the store |
| POST `makeLesson`, `lessons`, `lessonPaid`, `childAllows` | post-booking.gs, post-family.gs | works on the store. Mail goes to `_outbox` |
| POST `libExport`, `libImport` | post-learning.gs, library.gs | works on the store. Import writes through the sparse tab |
| POST `libImportMachine` (papers workflow; CI key hash) | library-machine.gs | works on the store. The CI key hash comes from `backend/ci-key.gs`, which the deploy writes. Phase 2 writes it into the Worker's build the same way |
| POST `papersDrive` | papers-drive.gs (reads Drive) | **Drive**: phase 2 |
| POST `videos`, `videoPart` | videos-drive.gs, post-account.gs (Drive) | **Drive**: phase 2 |
| triggers: keep-warm, `onSheetChange`, `warmAfterEdit`, alarm flush, library Drive hourly/more, lib step, setup | core.gs, nightly.gs, library-drive.gs, setup.gs | Cron Triggers call the same functions (phase 2). Keep-warm and sheet-edit triggers are not needed on Workers |
| nightly backup (Drive copy of the Ledger) | nightly.gs | replaced by D1 Time Travel (30 days) plus a nightly `wrangler d1 export` into Drive (phase 2) |

## What stays on Google, and how

On the Worker, `UrlFetchApp`, `DriveApp`, `GmailApp`, `CalendarApp`, `DocumentApp`, `FormApp`, `Drive` and `ScriptApp.getOAuthToken` throw `GoogleOnly` with a sentence pointing here. The code already catches such failures and says so.

- **Drive** (videos, papers, venue photos, backups) stays on Google Drive. The Worker reaches it through Google's REST API with a **service account** (a JSON key, held as a Worker secret, and the Drive folders shared with that account). These calls are async, so the few handlers that use Drive (videos-drive.gs, papers-drive.gs, library-drive.gs, content.gs photo keep) become two-step in phase 2: the Worker does the Drive call first, then hands the result to the same synchronous handler.
- **Mail**: `MailApp.sendEmail` puts each message in `_outbox` in the same transaction as the write that caused it, so a failed write sends nothing. After the reply, `ctx.waitUntil` sends it, through the Gmail API with the same service account (domain-wide delegation, only with Workspace) or through a mail provider (Cloudflare Email Routing can send only to verified addresses, so a provider such as Resend or Postmark is the likely choice). Either way it is **the owner's choice and possibly a cost**.
- **Lulu, GitHub (CI alarm), council pages**: plain HTTPS fetches, async in phase 2. The keys become Worker secrets.
- **Rollback home**: the Ledger itself stays on Google as a read-only copy (below).

## Secrets (names only; Worker secrets via `wrangler secret put`, never in the repository)

`PIN_PEPPER`, `AUTH_PEPPER`, `AUTH_SECRET` (copied from the Apps Script project's properties: if they changed, every PIN and session would be lost), `GOOGLE_SERVICE_ACCOUNT_JSON` (Drive and maybe Gmail), `LULU_CLIENT_KEY`, `LULU_CLIENT_SECRET`, `LULU_API`, `GITHUB_TOKEN` (CI alarm), a mail-provider key if one is chosen. The deploy's own: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `D1_DATABASE_ID` (GitHub Actions secrets). Folder ids (`BACKUP_FOLDER_ID`, `PAPERS_FOLDER`, `POSTS_FOLDER_ID`) are plain `_props` rows, as they are script properties today.

## The data copy (Ledger → D1), with proof

1. **Export.** A new owner-only backend action (phase 2, on Apps Script) writes the whole Ledger as `{ tabs: { name: rows }, props }` to a Drive file: every tab via `getValues()`, a date as `{"$d": iso}`, and every script property except the three secrets. The owner downloads it, or the workflow fetches it with the service account. It is never committed.
2. **Load.** `node tools/worker-copy.js sql export.json > copy.sql`, then `wrangler d1 migrations apply family-ledger --remote`, then `wrangler d1 execute family-ledger --remote --file copy.sql`. The copy writes each row under its own sheet row number.
3. **Verify, row for row.** Run `wrangler d1 export family-ledger --remote --output d1.sql`, then `node tools/worker-copy.js verify export.json d1.sql`. The tool loads the D1 export into a local D1, reads it back exactly as the Worker reads it, and compares every tab (same rows, same count) and every cell. A date is compared by its instant, a number as a number, a tick as a tick, and a blank is ''. Every script property is compared too. It exits 1 and names the first differences, or says "the same, row for row".
4. CI runs steps 2 and 3 on every PR, on the made-up Ledger (`tools/worker-test.js`). A planted lost row must be caught.

## Cut-over and rollback

1. Phase 2 deploys the Worker with `backendBase.use` still `apps-script`. The owner tests it by hand at its workers.dev address, after a copy and a verify.
2. **Freeze**: a script property `READ_ONLY=1` on Apps Script makes it refuse writes for the minutes of the final copy (a small phase 2 change: one gate in `postRun_`).
3. Final export, then copy, then verify. Only when verify says "the same, row for row":
4. **Flip**: `data/settings/settings.json` `backendBase` becomes `{ "use": "worker", "worker": "https://<the worker's address>" }`. The front end then calls the Worker (`js/store.js API_USE`), and its boot prefetch (index.html, still Apps Script's address) is ignored. Merge, deploy, `tools/live-check.js` against the Worker.
5. The Ledger stays as Google's **read-only copy**: Apps Script keeps `READ_ONLY=1`, and the spreadsheet is shared read-only.
6. **Rollback** (any time in the first weeks): export D1 (`wrangler d1 export`), write it back into the Ledger with the reverse of `worker-copy.js` (phase 2: the same export shape), verify the same way, clear `READ_ONLY`, and set `backendBase.use` back to `apps-script`. Before the export, D1 Time Travel can restore any minute of the last 30 days.

## Phase 1: what is built and checked

- `worker/src/` holds the router (`index.mjs`), the Spreadsheet look-alike (`book.mjs`), the D1 store (`store.mjs`), Google's services (`google.mjs`), SHA-256 (`sha256.mjs`) and the naming (`schema.mjs`). `worker/wrangler.toml` holds no ids.
- `tools/worker-build.js` (`@step fast`) writes `worker/gen/backend.mjs` and `worker/migrations/0001_ledger.sql`.
- `tools/worker-copy.js` does the copy (`sql`) and the proof (`verify`).
- `tools/worker-test.js` runs the parity test, and `tools/checks/worker-parity.js` is its CI rule. The rule uses miniflare only, with no network and no account, and takes about 2 s. It:
  - puts a made-up Ledger (`tools/lib/worker-fixture.js`: made-up people, a place, 1,200 made-up library rows) into a local D1 through the copy, and proves it the same;
  - makes 16 calls in the front end's own shapes (ping, guest load, sign-in probe, wrong PIN, first sign-in, signed-in load with asks, Docket save stale then saved, answer, change PIN, sign-in again, client error, unknown action, the docket text, two library reads) to `backend/*.gs` as Apps Script loads it (`tools/lib/backend-vm.js`) and to the Worker;
  - asserts every reply is the same text, the two Ledgers are the same row for row afterwards, and so are the script properties and the outbox;
  - asserts that a write on a version another writer has moved is refused.
  - It also plants a lost copy row, a Worker on another day's clock, and a stale write let through, and each must be caught.
- `data/settings/settings.json` has `backendBase` (`use: apps-script`). `js/store.js` calls `API_USE`, which is Apps Script's address until the switch says otherwise.

One finding while building: run with one Apps Script instance reused across calls, the backend skipped an event-log line that a fresh instance writes, on the Docket save after sign-in. Per-instance caches can therefore change what is logged. The Worker always uses a fresh instance, and so does the parity test. This is worth a look on its own.

## Phase 2: what it needs

From the owner:
- a Cloudflare **API token** with **Account › Workers Scripts: Edit**, **Account › D1: Edit**, **Account › Workers KV Storage: Edit** (only if the cache moves to KV) and **Account › Account Settings: Read**; plus **Zone › Workers Routes: Edit** only if the Worker should answer at a custom domain such as api.atfamily.co.uk. Also the **account id**.
- **Workers Paid** ($5/month: the CPU limit above).
- a mail choice: a provider and its key, or Gmail through a Workspace service account.
- a Google Cloud **service account** with the Drive API enabled, and the videos, papers and backups folders shared with it.
- the three peppers and secrets copied from the Apps Script project's properties into Worker secrets (the owner pastes them; they never pass through chat).

Then Claude: a deploy workflow (`wrangler deploy` and `d1 migrations apply` on main, after `checks`), the export action, the Drive/mail/fetch steps made async, the Cron Triggers, `READ_ONLY`, the reverse copy, and a live check against the Worker. The cut-over follows only after the owner says go.
