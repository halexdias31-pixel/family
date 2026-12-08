# Features — the owner's one inbox

Everything the owner has asked for or thought of, in one place, kept tidy. Add every new request here (and log it in `docs/owner-queue.md`); merge duplicates; move status as it changes. One rule over all of it: **one way fits all** — every item is drawn by the one row and card, found by the Finder, saved by the one save; nothing hand-typed that can be derived (`docs/derive.md`).

Status: **live** (on the site) · **built** (merged, not live yet or waiting on a step) · **in progress** · **waiting on owner** · **idea** (not started) · **parked**.

## The model
In the owner's words: "@family is a glorified Docket. Everything is a task — even things that don't feel like Docket tasks (a question, a worksheet, a paper, an icon, a video, chess) are tasks for the sake of unification. Ticking a task never makes it disappear; it only shows it has been ticked (e.g. the task changes colour). This holds for every task, no exceptions."

## Order of work
Matches "The queue" in `docs/standing-orders.md`.
1. Instant feel on Apps Script (cache-first render, outbox for saves, prefetch, service worker, cut slow backend reads).
2. Stability refactor: one cache/outbox/fetch path; no request state in globals; every feature on the one core; checks for each.
3. Marking coverage: algebra equivalence; more computed-key types; handwritten reads only where they agree with the site's own working.
4. Print & post via Lulu (built; waits for the owner's sandbox keys).
5. Cloudflare (built, parked; switch only if Apps Script limits start to hurt and the owner approves the $5/month plan).

## Decisions (hold until he says otherwise)
- Ticking never hides anything; done = a visible mark (owner, 8 Dec).
- No AI in marking: one mechanical marker by question type; never a wrong score ("Can not be marked yet" instead). Marking shows only the score, never the answer.
- Children never see prices. No real names, addresses, emails or spreadsheet ids in the repo.
- Merge every PR as soon as `checks` is green; never merge red. Backups before any Ledger deletion.
- Students sign in with a handle and PIN, like the owner. Parents see nothing: no notes, no scores.
- Only the owner sets work; lesson work is picked live from the Finder; nobody is notified when a student finishes at home.
- Learn is not limited by level: students filter it themselves. A wrong answer can be retried; every attempt is kept.
- Year groups come from the people data; never ask the owner.
- The Docket sorts like Google Tasks: the viewer picks the order.
- Messages are always tasks with replies (a thread under a task); no separate inbox.
- Food: one fresh meat a week; fast days Wednesday and Friday (effectively vegan); breakfast has no beef or fish; water is the seventh food group.
- A KS2 student's name is spelled with two n's, as in the people data — never "corrected".
- Past-paper scope: AQA for English; Edexcel for maths (plus AQA through 1st Class Maths).
- Subjects are views of the learning web; the Finder goes general before specific by nesting; every menu is a Finder facet.
- Dropped: calendar view, Google Tasks, Google Keep; user payments (Stripe) for print.

## Site speed & stability
- The site "just works": every tap lands, never an empty body, last good payload drawn at once — **live**.
- Docket and Learn match the approved mock-ups; minimal but responsive animation — **live**.
- Sign-in sessions tidied and capped — **built** (`backend/access-job-authTidy8Dec.gs`).
- Deploy waits for its one-off jobs before checking — **built** (`pages.yml`).
- Sub-second loads via a database move — **parked** (see Later).

## Learn & content
- Learning web from one premise (sequences of numbers); curricula are views; questions generated from nodes — **in progress** (`docs/derive.md`, `docs/concept-web.md`).
- Premise layers for every subject, reviewed before wiring in — **waiting on owner** (`docs/premises-draft.md`, "For the owner to decide").
- One importer for every source (papers, worksheets, mark schemes) — **in progress**, queue 1 (`tools/gen/paper-pdfs.js`, `data/settings/sources.json`).
- Sources given (permissions in `data/settings/source-names.json`) — **built / in progress**:
  KS2 SATs all years (satspapersguide.co.uk/ks2-year-6-sats/ks2-year-6-sats-papers/) · KS1 SATs (satspapers.org.uk/Page.aspx?TId=4) · gov.uk STA 2024+ (OGL) · Medly KS4 (medlyai.com/uk/past-papers) · 1st Class Maths Edexcel and AQA (1stclassmaths.com/edexcelrevision, /aqarevision) · Corbettmaths (corbettmaths.com/contents/).
- KS1/KS2 SATs complete from 2016, reading with booklets — **in progress**.
- Edexcel GCSE Maths Higher papers from his folder — **built** (six short reads set inactive).
- Exam inserts and formula sheets derived from the web, not stored — **idea**.
- AQA English Literature public-domain set texts, automatically — **built** (`tools/import-texts.js`).
- Student progress: what's done, estimated grade by topic — **idea**.
- Speed reader (one word at a time) beside read-aloud — **idea**.
- Eastern Orthodox icons as items under Religious Studies — **built** (kind `icon`, `data/icons.json`).
- Video tasks: each video in one Drive folder is an item — **waiting on owner** (make the folder).
- Media: music, audio, video, reels as one item, one player — **idea**.

## Marking
- One mechanical marker for every question type; past papers exactly like worksheets — **in progress**, queue 2.
- Handwritten answer sheets, only where the site's own working agrees — **in progress**, queue 2.
- One attempt record for every press — **built**. Three done states (not, part, done) — **live**.

## Docket & food & exercise
- Docket on one engine; rules as data (skip / only / cap / prefer) — **in progress**, queue 4 (`docs/rotations.md`, `js/shared-time.js`).
- Fast days and one fresh meat a week as rotation rules, not food code — **in progress** (`kinds.json docket.list.rotate.food`).
- Task model: one repeat format (every/unit/on), `lasts`, `at`, own ids, Area from title prefix — **built**.
- The Docket as one list (Now, Today, Later), the Finder over its rows — **live**.
- Reading plans (Bible, Wisdom, Fathers) advance only when ticked — **live**.
- Lessons, birthdays, DBS renewals, place bookings as derived Docket items — **live**.
- His own Docket edits (trash, liturgy, CGP, car records, tax, catechumen class, pet feeding…) — **live** (each logged in `docs/owner-queue.md`).
- Info dump: one Docket task to dump text into; files to his Drive later — **idea** (v1).
- Notifications: the Home Screen app pings before timed items — **idea**.
- Gmail sync: useful emails become Docket items — **idea**.

## Tutoring & students
- Tutoring is Places and Tutors, on his reference card face — **live**.
- People in the main menu; your own card is your settings — **live**.
- One price formula and seats — **live**.
- Homework: owner sets any item or selection with a due date; overdue stays on top; threads under the task — **idea**.
- Messages and an AI assistant as threads under tasks — **idea**.
- Posts/comments; clubs and teams as a shared Docket — **idea**.
- Video calls inside lessons/clubs (Jitsi/Daily; no recording without consent) — **idea**.
- Chess: two players on one device, a task never done — **built** (`js/chess.js`). More games (word/party, arcade, emulators, hometown racer) — **idea**.

## Sending & printing
- Email any worksheet or paper to a student (Share › "Email to a student"), and mark the reply — **in progress**, queue 3.
- Print & post via Lulu: any Finder selection; owner approves on his Docket and pays through his Lulu account — **built**, **waiting on owner** (sandbox keys) (`docs/print-post.md`, `backend/print-post.gs`).
- Amazon Associates links on shop items (e.g. a lab kit) — **idea**.

## Devices (e-ink, Siri)
- E-ink (Waveshare ESP32-S3 1.54"): shows the Finder selection he syncs ("Show on e-ink"), every 15 minutes — **built** (`tools/eink`).
- Siri via Apple Shortcuts, no AI: what's next, add, mark done, read today's reading; one authenticated call each — **idea**; which signal first (alarm, charger, NFC, car) — **waiting on owner**.
- LEGO building instructions on his iPad (Technic 42212 first) — **live**.

## Business ideas
- LEGO trade-in: batches of ≤100 pieces on a white backing with a calibration card and scale, ~5 photos with a shake between; plain code matches against the set's Rebrickable inventory; weights cross-check; minifigures checked — **idea**.
- Garage — **idea** (details to come from the owner).
- Room organiser from photos/3D scans — **idea**.

## Later / parked
- Cloudflare Workers + D1 backend: phase 1 built beside the old one; phase 2 **waiting on owner** (account, API token, Workers Paid decision) (`docs/cloudflare-plan.md`).
- Firebase / database switch — **parked**: not now; owner decides when.
