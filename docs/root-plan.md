# Root plan (owner, 1 Dec: "tear this thing down and make it all derived")

The front end becomes three things over the base facts. Everything else hand-made in `js/` is deleted, not patched.
Measure: `tools/arbitrary-scan.js` (511 at start), `tools/one-fact.js`, `tools/because.js`. Shipped as `claude/root-N` PRs.

## 1. Base facts (data/settings/kinds*, one fact once)
Per kind, only what is true of the kind:
- `fields`: name, type, and for a link the kind it points to (an id, never a copy).
- `see`: who may see the record (`audience`: self, parent, tutor, anyone) and which fields are kept from whom (`hide.prices`).
- `verbs`: which role may read/save/delete (the backend's own gate; unchanged).
Removed from the schema: `find.group`, `find.label`, `find.facets` orders, `doors`/`doorsSay`, `cardFields.cls`, per-screen `actions` labels,
`findSay`/`listSay` copies. Labels come from `say` words keyed by field/kind id.

## 2. One view rule (js/view.js, replaces find-doors, find-facets' hand menus, me-* screens, cards-people)
- `next(records)`: the facet (a field of the kinds left) that best splits what is left (largest entropy); its answers ordered by share.
- `name(id)`: the word for a kind/field id from `say`, else the id itself.
- `card(record, viewer)`: every field the viewer may see, in schema order; a link field drawn as the linked record's name.
Find, Docket and account are the same tree: the root is all records the viewer may see.

## 3. One access rule (js/access.js, from `may_`/`can_`)
`sees(viewer, record, field?)`: viewer's role from their own person record (tiers/roles table); a child's data only to self, their parents,
their tutors and admins; `prices` fields never to a child; nothing to `anyone` but kinds open to `anyone`. The backend's gate is the real
guard and is not touched; this function only decides what is drawn.

## Files to delete (in order, each its own PR)
1. Dead code: functions in `js/` no file calls.
2. `js/find-doors.js` (front doors: Profiles, Settings, Videos as hand items) -> view rule.
3. `js/me-settings.js`, `js/me-shelves.js`, `js/me-roles.js`, `js/me-card.js`, `js/me-people.js`, `js/me-fields.js` -> card rule.
4. `js/cards-people.js`, hand parts of `js/cards-parts.js` -> card rule.
5. Hand menus in `js/find-facets.js`, `js/shell-pages.js` -> `next()`.
6. Schema keys listed in section 1.

## Checks
Kept for their intent (security, privacy, one fact): sign-walk, guest-all (no price, no save, nobody's data for a guest), one-action-roles,
one-role, one-price, docket-private, pin-hash, one-fact, ids-kept, version-one. `profile-roles` reads `settingDoorItems_` (a hand door): it
is rewritten to hold `access.sees` against permissions.json when step 3 lands, not before.

## Structure from the things themselves (owner, 1 Dec)
Menu order, grouping, membership, names and the concept web are derived by code from the records' own properties (kinds group by the
fields and links they share; a group is named by what its members share; order and splits by information gain over what is left). Only
style comes from world evidence, with sources cited. To be replaced (they draw structure from Wikidata/Wikipedia): data/settings/wikidata*.json,
concepts*.json, tools/concept-web.js, tools/concept-web-subjects.js, tools/wikidata-link.js, tools/fetch-science.js (their grouping and naming
use; plain facts such as dates may stay as cited world facts).

## The web from premises (owner, 1 Dec: derived by code from hand-written premises, never from world sources)
- Maths: the one premise is counting as Peano put it (`pr.peano`: there is a first number; every number has a next). The only per-concept
  input is `data/settings/definitions-maths.json`: each concept defined by its parts (ids). `tools/web-defs.js` (fast step, lib
  `tools/lib/defs.js`) derives needs (the parts), order (after every part), groups (concepts sharing their deepest part) and group names
  (that part's name) into `data/web-maths.json`, and fails the build on a part that is no concept, a circular definition, or a concept the
  premise does not reach. Defined: the 13 old premises (now derived from `pr.peano`) and all 144 maths ideas. `tools/concept-web.js` gives a
  defined concept exactly its parts as needs (rule `defined`), names it by its own name, and reads no Wikidata for maths
  (data/settings/wikidata.json is gone). Next: the 328 UK statement
  concepts (`st.*`, counter `concepts_with_no_definition`) get definitions too.
- Science (owner, 1 Dec: "there is matter, and it changes", `sc.matter`) and English ("sounds stand for meaning, and marks stand for
  sounds", `en.sign`): `data/settings/definitions-science.json` and `-english.json` define the core concepts by their parts, derived the
  same way into `data/web-<subject>.json`. `tools/concept-web-subjects.js` adds them to the drafts and links each UK statement to the core
  concepts its words name (rule `names`). Wikidata is gone from both (tools/wikidata-link.js and wikidata-*.json deleted). Counter
  `concepts_reaching_no_premise` (science 177, English 107 at start) lists the statements whose words name no core concept: more
  definitions bring it down. tools/fetch-science.js stays: its tables are cited world facts (animals and their classes), not the web's structure.

## Following from the sharpened root (1 Dec)
- *Grouping by end* (`persons`): done, each kind's end derived (tools/kinds.js endsOf).
- *Topic order from the webs* (`learn`): done, tools/topic-order.js links topics to web concepts through what their questions cite.
- *Typed answers to the person's record* (`should`, `persons`): done, js/learn.js learnKeep_ (signed in); a guest's stay in the page.
- *Level from paper facts* (`should`: fewest steps): questions with no `level` to take it from their exam via isced.json school.uk; not yet built.

## Consequence pass (owner, 1 Dec: no fact may lie dormant)
Each bullet ends with `[checks: …]`: the kept checks (tools/<name>.js run by CI) or `c:` assertions of tools/consequences.js that prove it, or `none`. tools/consequences.js reads this list in CI and fails on a bullet without a marker, a check CI no longer runs, or an assertion that does not hold.
A record. Since 2 Dec (owner) axioms.json holds brute facts only; the consequence names below are no longer ids, and each is cited by the brute
fact(s) it follows from: least-noticing, not-choose → `persons`; noticing-time → `world+persons`; true-now, proper-names, owner-worry, and the
method (small, once, derived) → `should`; learn/purpose, lawful → `should+persons`; pays → `persons+world`; events → `world`.
Cursor: **every entry passed once** (2 Dec: `should`, `persons`, `noticing-time`, `world`, `number`, `least-noticing`, `not-choose`, then every derived entry). What is left is below as not met or blocked, each with where or why. Each consequence: met, or not met + where.
- `should` — one word, one sense: 9 keys held a text another key already held (Open ×3, Remove ×5, Close, Share, Delete). **Met** now: moved to `aliases`; tools/words.js refuses one text under two keys (the `_about`'s tools/one-word.js never existed). Synonyms (two texts, one sense) are not checked by code: not met. [checks: words, c:subjects-only]
- `should` — four viewers: **met** (2 Dec). Each kind's and field's end is derived (tools/kinds.js endsOf, fieldEndsOf); what each role is sent on rows it is no party to (`roles.serves`) is derived from the four viewers (the see roles) and the kinds open to each (tools/kinds.js servesOf; `own` the person's alone, `exchange` only the parties to the row and the keeper); items.gs and js/access.js filter by it. The keeper is still sent all. [checks: profile-roles, guest-all, admin-kinds, kinds]
- `should` — know, do, notice, habit, character: **met** for knowing and doing: a repeating record is asked as did-you (js/learn.js learnHabit_) and every answer, signed in, is kept on the person's own submissions (learnKeep_); a guest's stays in the page. Character and noticing: no record; **not met** (no fact says what would show them). [checks: c:learn-keep]
- `persons` — **met** (3 Dec): the page's `lang` and every word follow the person's choice (pills named in each language's own name, js/shell.js langPart_; js/shared-country.js lang_), words.<lang>.json per key with English fallback (text_, W_). [checks: c:lang-choice, c:lang-fallback]
- `persons` — child by law where they are: **met** — one fact, settings.json `majority.age` by country with its statute, read by `adultAge_` (js/shared.js) both sides. [checks: c:majority]
- `persons` — child chooses within what carers allow: **met** (backend/post-family.gs postChildAllows_, the people tab's `allows` cell; js/access.js sees_ → allowedFor_). [checks: c:carer-sets-allows, c:child-within-allows]
- `persons` — a thing belongs with its end: **met**: each kind's end is derived (tools/kinds.js endsOf) and Find's records come end by end (js/shell.js stuffItemsBuild_). [checks: kinds]
- `persons` — notice few things at once (refined 2 Dec: so a person looks over a set in turns): **met** (2 Dec): no choice is hidden to fit a count; every row shows all its values ordered by what they share, then by name (js/shell.js rowOf_). Large enough / fingertip: tools/css-rules.js (met as far as its rules go). [checks: c:no-cap, css-rules]
- `persons` — marks that mean: **met**: long answers are marked by code against their scheme's criteria (js/mark-levels.js, learn.js learnCriteria_), marks and points met shown; a levelled scheme with nothing to mark by says it cannot mark yet. [checks: c:marks-mean]
- `persons` — agree in return for something: shop/prices (data/settings/shop.json, `prices` hidden from children) met. [checks: profile-roles]
- `noticing-time` — **met**: no motion (style.css sets every transition and animation to none), no message that hides itself on a timer, no time limit on a question; the only timers are the load watchdog (index.html) and Find's 700 ms prefetch, neither shown. [checks: c:no-motion]
- `world` — things in a place at a time: **met** for events (bookings and lessons carry a time and venue; one zone, settings.json `tz`). Change takes time: facts that change carry the date they were checked (settings.json calendar.exams `say`); **not met** for the 11+ date (no one published rule; marked "not verified"). [checks: c:one-zone]
- `world` — true-now on drawings: the drawing marker accepted a stretched copy shifted along the key's line (line/through, line/direction checked the infinite line). **Met** now: the key's points must lie on the line as drawn (js/learn.js learnLineOk_); 316/316 generated examples pass, 316/316 stretched-and-shifted copies fail. [checks: c:line-as-drawn]
- `number` — **met** for questions: numbers come from each level's largest (qgen `gen.largest`) and answers are worked out by code (tools/lib/qgen.js). **Not met** in the site's own settings: hand-typed numbers remain (docs/arbitrary.md, 169 by tools/arbitrary-scan.js, which may only fall). [checks: arbitrary-scan]
- `least-noticing` — nothing moves unless chosen: **met** (2 Dec): no setInterval, polling, autoplay, scrollIntoView or visibility refresh in js/; the only timer is index.html's hidden load watchdog. Fewest things on a screen: **met** (2 Dec) by `notice.few` (see `persons`). [checks: c:no-motion]
- `least-noticing` — one fact shown once: a level and its key stage disagreed on 60 rows (`KS3, GCSE` / `KS3`). **Met** now: tools/lib/library-schema.js validate refuses a key-stage cell lacking every stage of one of the row's levels (stages from settings levels, isced school.uk); the rows were rewritten by code. [checks: c:stages-agree]
- `pays` via `persons` (agree in return) — offer or agreement: **met** (2 Dec): tools/kinds.js fieldEndsOf calls a money field an agreement when the kind's rows name their parties (`sheet.owner` or a person's own `store`), else an offer; no kind is named. [checks: kinds]
- `not-choose` — **met** as far as grep finds: no preset `checked`/`selected`/`autofocus` in js/ or index.html. Find's first question and default sort are an order, not a choice made for the person. [checks: c:no-preset]

- `proper-names` — **met**: a chip says the records' shared name, never an id (js/shell.js chipName_); a card's heading is its kind's first needed field or its name (view.js cardHead_); ids, slugs, codes and yes/no are never a line (fieldMachine_); a comma-joined value is that many values; one casing per kind (kindSay_); one text per words key (tools/words.js). A field with no `field-<name>` word is named from its own name split into words: proper only as far as the schema's names are. [checks: c:no-id-label, c:card-face, words]
- `true-now` — **met** for what is fetched: the payload is asked `no-store` on every load (js/store.js), service workers and caches are cleared (index.html), a card's times are the next from now (view.js cardNext_), a record not whole is not asked (learnAnswerPart_), a stored `sent` answer is marked on read. **Blocked**: the 11+ date (no published rule; marked "not verified"). A page left open is not refreshed (least-noticing forbids polling); each act asks its kind again. [checks: c:no-store]
- `learn` — depth over breadth: topics take their web's order (tools/topic-order.js, js/topic-order.js) — **met**; a wrong answer is asked again when Next comes round (js/shell.js `next`, 2 Dec) — **met** within a visit. **Not met**: the order across visits does not yet read the person's kept submissions (needs a read of `submitAnswer` rows into LEARN.tried at load). [checks: topic-order]
- `purpose` — `learn` said short: the site helps each person become more able, and the one part of that code can watch is across visits: what they got wrong comes back, what they got right is known. **Met** and run end to end (3 Dec, cycle 7): an answer pressed in the page is kept by the backend as theirs alone and seeds their next visit. Whether they *became* more able is in them, not the site: no check can see it. [checks: c:learn-seed]
- `events` — **met**: bookings and lessons carry time and venue (kinds/booking.json, one zone `tz`); no payment on the site (owner, 28 Nov), a payment's due date is the first lesson's (backend/booking.gs rule 1.39). [checks: c:one-zone, c:no-payment]
- `lawful` — **met**: a child's data only to self, carers, tutors, admins (js/access.js, backend gate, guest-all, docket-private); no price to a child; majority by statute; media played in its own site's player (shell.js playPart_); no AI (tools/no-ai.js); backups kept `safety.keepDays`. **Blocked (owner: legal)**: no privacy notice (UK GDPR art. 13) nor Children's Code (ICO Age Appropriate Design Code) statement on the site; data/settings/laws.json is empty. Their text and the ICO registration are the owner's to give. [checks: guest-all, profile-roles, no-ai]
- `pays` — **met**: offer/agreement derived (above), prices hidden from children, Google's daily limits watched in CI (tools/quota.js). Money taken off the site (owner, 28 Nov). [checks: profile-roles, quota]
- `owner-worry` — **met** as far as found: checks in CI only, backups by the nightly job, Pages deploys after green; nothing waits on the owner to run. [checks: c:ci-gates]
- `small` — **met** for lists: kinds one file each (data/settings/kinds/), index.html FILES written by tools/files-order.js. **Not met**: js/shared.js (1053 lines), js/library.js (960), js/find-parts.js (801) are large; root plan step 1 (dead code) is where they shrink. [checks: files-order, kinds]
- `once` — **met** by tools/one-fact.js and ids-kept in CI. [checks: one-fact, ids-kept]
- `derived` — **not met** while tools/arbitrary-scan.js counts hand-made decisions (168, 2 Dec; may only fall). [checks: arbitrary-scan]
- `no-ai` — **met**: tools/no-ai.js in CI; essays marked by their scheme's criteria in code (above). The open question of sending essays to an AI is closed by the owner's fact (2 Dec): never. [checks: no-ai]

## Consequence pass, cycle 2 (2 Dec, against main after the day's changes)
Cursor: **every entry re-read once** (2 Dec). Each entry re-read against current code; only what changed since cycle 1 is written, then the entries found unchanged.
- `small` — **met** now: js/shared.js is 25 lines (split into js/shared-*.js), library.js 282, find-parts.js 208; the largest js file is cards-render.js (506). [checks: c:small-files]
- `derived` / `number` — **not met**, falling: tools/arbitrary-scan.js counts 74 (2 Dec, from 168). Owner-taste values are named in their block's `needs` and docs/owner-queue.md (the tutor rate cap is one fact, settings.json limits.rateMax). [checks: arbitrary-scan]
- `owner-worry` — **met** further: a trigger whose function is gone is deleted when triggers are installed (backend/setup.gs installTriggers_), none named by hand. [checks: c:triggers-tidy]
- `least-noticing` / `true-now` — **met** now by a rule (2 Dec): which version runs is the site's, not the person's choice, so a newer build swaps itself in (on load, on return to the tab, bfcache `pageshow`; up to 8 retries 15 s apart while the edge catches up), but never over an answer typed or drawn and not yet sent: the swap waits for the person's next act that leaves none (index.html versionCheck_ `unsent`). Cycle 1 missed these timers; they serve true-now and move nothing the person chose. [checks: c:version-swap]
- `lawful` — **met** in code (2 Dec): data/settings/laws.json holds each law from its primary source (world:legislation, world:ico, world:gov-uk); majority is read from it, a child sees no price, backups kept safety.keepDays. **Owner's**: ICO fee, privacy notice, Children's Code DPIA and statement, DBS checks, cancellation terms (each entry's `owner`). [checks: c:laws, c:majority, c:child-no-price, c:keep-days]
- `persons` — **met** (3 Dec): the page's `lang` and every word follow the person's choice (pills named in each language's own name, js/shell.js langPart_; js/shared-country.js lang_), words.<lang>.json per key with English fallback (text_, W_). [checks: c:lang-choice, c:lang-fallback]
- `learn` — across visits: **met** now: the person's kept answers (`submissions.mine`) seed LEARN.tried at load (js/learn.js learnSeed_), so a wrong one is asked again and a right one not as new. [checks: c:learn-seed]
- `not-choose` — still **met**: the only preset `checked`/`selected` in js/ are a control showing its record's own value (js/cards-render.js), not a choice made for the person. [checks: c:no-preset]
- `noticing-time` — still **met**: no setInterval, autoplay, scrollIntoView or CSS motion in js/; the `setTimeout`s are zero-delay work pumps (library-words.js), Find's prefetch and a fetch deadline (library.js), none shown. [checks: c:no-motion]
- `once` / `no-ai` / `pays` / `events` / `proper-names` / `should` (one word, four viewers) / `persons` (majority, ends, few, marks, agreement) / `world` — unchanged since cycle 1 (their checks and files stand: tools/one-fact.js, ids-kept.js, no-ai.js, quota.js, words.js in CI). Since met: `persons` — a carer-set allowance (backend/post-family.gs postChildAllows_). Still **not met**: `should` — character and noticing have no record; `world` — the 11+ date unverified. [checks: one-fact, ids-kept, no-ai, quota, words, c:carer-sets-allows]

## Consequence pass, cycle 3 (2 Dec: brute facts only)
Cursor: **every brute fact passed once** (2 Dec: `persons`, `should`, `world`, `number`, the owner's facts). Each consequence cites the brute fact(s) in data/settings/axioms.json it follows from, no derived name.
- `persons` (sees clearly only what stands out) — a card's main content (the question, its words, the answer) was drawn muted, as its secondary lines are. **Met** now: muted only for the lines behind a card's tap (css/020-base.css `.card > details > p`); everything else on the card in the text colour. [checks: c:muted-lines]
- `persons` (notices only a few things at once) — a guest answering one question at a time also saw the logo and the whole sign-in row. **Met** now: while one question is open the logo hides and sign-in is the one word "Sign in", its box opened by a tap (js/sign.js signRow_, js/shell.js paint). [checks: c:sign-one-word]
- `persons` (a few things at once, looked over in turns) — no chips or cards cut by a count: **met**. [checks: c:no-cap]
- `persons` (languages; each reads best in their own) — **met** (3 Dec): the page's `lang` and every word follow the person's choice (pills named in each language's own name, js/shell.js langPart_; js/shared-country.js lang_), words.<lang>.json per key with English fallback (text_, W_). [checks: c:lang-choice, c:lang-fallback]
- `persons` (choose) + `should` (those who look after them) — a carer-set allowance on a child's choices: **met** (a carer keeps Find's own choices for a child as pill buttons, js/shell.js allowsPart_; backend postChildAllows_). [checks: c:allows-pills, c:child-within-allows]
- `persons` (fingertip covers an area; large enough) — tools/css-rules.js in CI: **met** as far as its rules go. [checks: css-rules]
- `should` (the screen changes only when a person chooses or a fact changes) — **met**: no timer changes what is shown (js setTimeouts only pump arriving data), every transition and animation is off (css/020-base.css), nothing moves focus or scrolls by itself. Dead `select`/radio rules left from removed controls deleted (css/020-base.css); tools/css-rules.js already refuses a `<select>`. [checks: c:no-motion, c:no-select, css-rules]
- `should` (one sense per word; shown only to those named) — unchanged from cycle 2. [checks: words, profile-roles]
- `world` (in a place at a time; change takes time) — **met**: bookings and lessons carry a time and place; a tutor's lesson needs the travel from the event before it (backend/booking-places.gs placeLeadsPure_, booking-tutors.gs tutorBusyPure_). [checks: c:one-zone]
- `number` — **met** for questions (qgen); **not met**, falling, in the site's own settings: tools/arbitrary-scan.js counts 70 (2 Dec, from 73). [checks: arbitrary-scan]
- `no-ai` — **met**: no model service is called from js/ or backend/ (marking is code). [checks: no-ai]
- `no-rate-cap` — **met**: no rate cap in settings or backend (only SEAT_RATE_MAX, an extra seat as a share of the rate). [checks: c:no-rate-cap]
- `owner-night` — **met**: backend/nightly.gs ownerNight_ reads settings ownerNight.starts. [checks: c:owner-night]
- `term-dates` — **met**: js/shared-terms.js tdYear_ dates terms from the councils' published dates (tools/term-dates.js); no year guessed. [checks: term-dates]

## Consequence pass, cycle 4 (2 Dec: exact words)
Cursor: **every brute fact passed once, citing the word it rests on** (2 Dec). Only what changed since cycle 3 is written; rules in code now cite `word:<w>` where one exists (tools/because.js), `should` kept only for least work.
- `persons` word:choose + word:look-after + word:allow — a carer-set allowance on a child's choices: **met** now (backend/post-family.gs postChildAllows_ / allowsOf_, read by js/access.js; sent to the carers and to the child, backend/doget.gs, dopost.gs). [checks: c:carer-sets-allows, c:child-within-allows, c:allows-pills]
- `persons` word:reads — **met** (3 Dec): the page's `lang` and every word follow the person's choice (pills named in each language's own name, js/shell.js langPart_; js/shared-country.js lang_), words.<lang>.json per key with English fallback (text_, W_). [checks: c:lang-choice, c:lang-fallback]
- `persons` word:clearly, word:fingertip — **met** as far as tools/css-rules.js rules go. [checks: css-rules]
- `persons` word:child + `should` word:shows — booking emails reached roles by a hand list; **met** now: the roles that may be told of a booking are the notify roles whose tier sees prices (backend/constants.gs NOTIFY_KINDS.bookings). [checks: arbitrary-scan]
- `number` — **not met**, falling: tools/arbitrary-scan.js counts 69 (from 70). [checks: arbitrary-scan]
- `world` word:time / word:place, `no-ai`, `no-rate-cap`, `owner-night`, `term-dates` — unchanged from cycle 3: **met**. [checks: c:one-zone, no-ai, c:no-rate-cap, c:owner-night, term-dates]

## Consequence pass, cycle 5 (2 Dec: derive, not cap)
Cursor: **every owner fact passed** (2 Dec: `any-hour`, `owner-night`, `no-ai`, `no-rate-cap`, `term-dates`; next: cycle 6 at `should`). Each consequence cites the fact it follows from.
- `should` word:derive — a bound no fact gives is a hand-made value; the payload cache capped its chunk count at 200, a number CacheService never sets (it limits each value's size only, CACHE_CHUNK). **Met** now: the count is whatever the write made (backend/core.gs cachePut_ / cacheGet_). arbitrary-scan 69 -> 67. [checks: arbitrary-scan]
- `should` word:derive — rule tags: 47 tags about waste caps had been moved to `word:derive` by keyword; they cite `should` again, the nightly backup `owner-night+should`. [checks: because]
- `world` world:england — the six term names were a typed list ('Autumn 1'…'Summer 2'). **Met** now: England's three school terms are said once (settings.json calendar.terms, because world:england); each half's name is its term plus its count since the last holiday break (js/shared-terms.js tdYear_). arbitrary-scan 67 -> 66. Still **not met**: settings.json `hours` and `limits.*` cite no source; they wait on owner facts (docs/owner-queue.md). [checks: arbitrary-scan, because]
- `persons` act for an end — a list a person makes (a list item's many values, its covers; a lesson's extra dates) is as long as that person's end needs; no fact gives 50 or 20, so the count caps went (each value keeps its size bound). **Met** now: backend/post-account.gs listItemTidy_, backend/post-booking.gs rdate. arbitrary-scan 66 -> 63. [checks: arbitrary-scan]
- `persons` + owner (2 Dec): a lesson may start any hour (`world`: a day has 24 hours; settings `hours` gone); no count caps on favourite links, library cards, submissions or answers per post; answer text bounded only by a Sheets cell (limits.cellMax, world:standards). **Met** now, photos and jobs too: each is one cell (`photos`, links; `jobs`, a JSON list; backend/constants.gs PHOTO_FIELDS, JOB_FIELDS), no numbered photos_1..8 / job_1..6 column is left in code or settings (checked 2 Dec). Still **not met**: qualifications are numbered fields qual_1..20 (QUAL_MAX), a count no fact gives. arbitrary-scan 63 -> 58. [checks: arbitrary-scan]
- `number` — a count or an order is worked out from a first and each next one, never typed out; tools/english-words.js listed its stages as a typed 1..4 and a hand mapping (KS1→1…GCSE→4). **Met** now: each stage's number is the one its name gives, the unnumbered one (GCSE) the next after them; the stage list and the template's per-stage choice are built from that (generated files unchanged). [checks: build]
- `persons` act for an end + `world:standards` — a lesson comment and the library log line were cut at 1000 and 2000 characters, the words-cell key list at 600 keys; no fact gives these. **Met** now: each is bounded by what holds it (a Sheets cell, limits.cellMax; the words cell by WORDS_MAX). backend/items.gs, library-drive.gs, core.gs. arbitrary-scan 58 -> 55. [checks: arbitrary-scan]
- `persons` + owner (2 Dec: no limits except world-forced) — a note (a kept note, an error said back, an address) was cut at noteMax 300, a taste no fact gives. **Met** now: a note is bounded by its cell (NOTE_MAX reads limits.cellMax); a push by its payload, limits.pushMax 4096 (world:standards, RFC 8030 s.7.2). backend/constants.gs, push.gs. arbitrary-scan 55 -> 51. [checks: arbitrary-scan]
- `world` (a thing on a row was there at the row's time) — where a person first shows up was a typed list of seven [tab, id, date] triples. **Met** now: every tab whose schema columns (kinds.json ledger) name a person and a date; each row marks each person it names at each of its dates (backend/people.gs HANDLE_ACTIVITY). arbitrary-scan 51 -> 47. [checks: arbitrary-scan]
- `persons` act for an end + owner (2 Dec: no limits except world-forced) — a library import's flagged list was cut at 40 and the Drive check counted at most 500 files; no fact gives either. **Met** now: each is as long as what it reports (backend/library-drive.gs, setup.gs). arbitrary-scan 47 -> 45. [checks: arbitrary-scan]
- `persons` + `any-hour` + owner (2 Dec: no limits except world-forced) — a lesson was 15 minutes to 4 hours, and a repeat was drawn at most 600 times; no fact gives either. **Met** now: a lesson need only take some time (`world`: change takes time), its lengths on offer run to the longest free run; a repeat runs to its own UNTIL/COUNT or the day asked. [checks: arbitrary-scan]
- `should` (show only what they need now) — travel time was worked out for every day of the next fortnight (a typed 15), though a card shows only each lesson's next one. **Met** now: only the days of each lesson's next one (backend/post-booking.gs postLessons_). arbitrary-scan 4 -> 3. [checks: arbitrary-scan]
- `any-hour` — a lesson can be at any hour of any day. **Met**: the bookable week is every day the site names (settings.json days, all seven) times the day's 24 hours (backend/constants.gs AVAIL_DAYS, AVAIL_HOURS); free slots, a tutor's openings and the longest free run are read off that whole week (backend/booking.gs, booking-tutors.gs); no shortest or longest lesson (post-booking-shape.gs). [checks: c:any-hour]
- `owner-night` — in the keeper's night the site needs nothing of him and stops no one else. **Met**: its start is read from the fact's words (tools/cards-gen.js, SHARED_SETTINGS.ownerNight), and only the nightly jobs read it (backend/nightly.gs, spread over his night); no other code gates a person's action on it. [checks: c:owner-night, c:night-blocks-none]
- `no-ai` — the site checks what a person says only by marks a person can read. **Met**: no tracked code calls an AI service (tools/no-ai.js); marking is the readable code of js/learn.js and js/mark-levels.js. [checks: no-ai, c:marks-mean]
- `no-rate-cap` — a teacher's hourly pay has no most. **Met**: no rateMax in settings, backend or js. [checks: c:no-rate-cap]
- `term-dates` — each year's term days are those most places publish. **Met**: tools/term-dates.js takes the most common date per boundary across England's councils (LGSL 36), kept in data/settings/term-dates.json, put in SHARED_SETTINGS.termDates. [checks: term-dates]

## Consequence pass, cycle 6 (2 Dec: each root again, against the code as it now stands)
Cursor: **every root and owner fact passed** (3 Dec: `should`, `world`, `number`, `persons`, `no-ai`, `no-rate-cap`, `owner-night`, `any-hour`, `term-dates`; next: cycle 7 at `should`). Each consequence cites the fact it follows from.
- `should` (each word in one sense only) — **met**: every fact word is defined once, at its first use, and pinned to one Wikidata sense; every rule tag names a fact, a word or a world source (base-words 0, because 0). [checks: base-words, because]
- `should` (shows what is known about a person only to them, those who look after them, those who teach them and the keeper) — **met** for signed-out and child views and for prices: a guest sees a student's Find and nothing of anyone's own, a child no price, no action is callable by a tier that could not before. [checks: guest-all, profile-roles, one-action-roles, c:child-no-price]
- `should` (those who teach them see only what serves the teaching) — **met** (3 Dec): the teacher's role (derived, fact `teacher`) is run through items.gs, get-people.gs and factsFor_ in the backend vm; it is sent of a student only fields whose end is who the row is, knowing or teaching, no price, no way to reach a person, and facts of its own students only. Was not: a booking's `price` (not in hide.prices, so a child saw it too) and `split_emails` reached a tutor who taught the student but not that booking; `price` is now a price, and a contact field (email, phone, address) has the end `own` (tools/kinds.js fieldEndsOf, over the ledger's columns). [checks: c:tutor-teaching]
- `should` (show only what they need now; fewest things and steps) — **met**: a card's face is its heading and times; no choice list is cut by a count or hidden behind More. [checks: c:card-face, c:no-cap]
- `should` (nothing moves unless they chose to watch it) — **met**: no interval, autoplay or scroll in js/, every CSS transition and animation off. [checks: c:no-motion]
- `should` (never choose for them; proper names) — **met**: nothing preset, no drop-down; a chip or heading is a name, never an id. [checks: c:no-preset, c:no-select, c:no-id-label]
- `should` (all shown is true now) — **met**: every read asks no-store; a newer build swaps itself in, waiting on unsent answers. [checks: c:no-store, c:version-swap]
- `world` (each thing in a place at a time; change takes time) — **met** (3 Dec), now checked in the code itself, not only by the zone: getting from one lesson's place to the next takes the route's minutes, an unknown route routeUnknownPure_ (the longest known route, else NTS 2023 mean, never none), every busy span lasts, and a lesson whose getting-there overlaps the one before is refused (backend/booking-places.gs placeLeadsPure_, booking-tutors.gs tutorBusyPure_, canTakePure_). Still **not met**: the 11+ date (no one published rule). [checks: c:one-zone, c:travel-time]
- `world` + `persons` (change takes time; a person reads a few things at a time) — **met** (3 Dec): a block can hold several readings, each plan's place worked out from time on its own, and an item's `tracks` are a declared field the inbox and the site's tidy keep. Chosen, the item shows each plan's passage under its step, one chapter a reading without `cuts`, a plan read once a day moving on once a day. [checks: c:tracks-per-block, c:readings-per-block]
- `number` (a first, and each next one) — **met** for orders: a stage's number is the one its name gives, the unnamed one the next after the highest (tools/english-words.js), now checked. The three hand lists left (booking status, action and focus words, backend/constants.gs) wait on the owner's words (docs/owner-queue.md OWNER). [checks: c:stage-from-name, arbitrary-scan]
- `persons` (each reads best in their own language) — **met** (3 Dec): pills named in each language's own name choose it; `<html lang>` and every word follow, English per missing word. [checks: c:lang-choice, c:lang-fallback]
- `persons` (child by the law where they are; within what carers allow; a thing with its end; a few things at once; fingertip) — unchanged and **met**. [checks: c:majority, c:child-within-allows, c:allows-pills, kinds, c:no-cap, css-rules]
- `persons` (a teacher helps another know) + `world` — an 11+ date is a place's, not the country's: London's boroughs and consortium each set their own (Bexley council, Sutton SET, London 11+ Consortium). **Not met**: no date stored until the owner names which areas (docs/owner-queue.md OWNER). [checks: none]
- `no-ai` / `no-rate-cap` / `owner-night` / `any-hour` / `term-dates` — unchanged and **met**. [checks: no-ai, c:no-rate-cap, c:owner-night, c:night-blocks-none, c:any-hour, term-dates]

## Consequence pass, cycle 7 (3 Dec: behaviour, not wording)
Cursor: **every root and owner fact passed** (3 Dec: `should`, `world`, `number`, `persons`, `any-hour`; next: cycle 8 at `should`). For each fact, its most important consequence that was proved only by grepping code text is now proved by running the real code on fixture data (the backend vm, tools/lib/backend-vm.js, or js/ in a node vm), each made to fail by breaking the rule it guards. No violation found.
- `should` + `persons` (a child is never told a price) — **met**, run: the booking receipt (backend/post-booking.gs lessonNotify_, through js/cards-render.js) sent to a student carries no price and to a grown-up it does; every kind's money part said to any child-like reader says none. [checks: c:child-no-price, profile-roles]
- `book-at-once` (owner, 3 Dec: agreeing and paying happen off the site) — **met**, run: making a booking books it at once (one Book event puts its person on and the job is active), a Cancel takes it away, and no stage list, move list, booking machine or `move` action remains. [checks: c:book-at-once]
- `persons` (a child chooses within what those who look after them allow) — **met**, run both ends: postChildAllows_ refuses a grown-up who does not look after the child, keeps only Find's questions, and allowsOf_ reads back what was kept; signed in as a child, js/access.js sees_ hides a record whose Find kind is not allowed, shows one that is, and none allowed is no limit. [checks: c:carer-sets-allows, profile-roles]
- `should` (learn / purpose) — **met**, run end to end: js/learn.js learnKeep_ → backend submissionsAppend_ → submissionsBuild_ `mine` (no one else's) → learnSeed_, a wrong answer asked again on the next visit. [checks: c:learn-seed]
- `number` (a first, and each next one) — **met**, run: tools/english-words.js stageNums numbers KS3, GCSE, KS1, KS2 as 3, 4, 1, 2. [checks: c:stage-from-name]
- `persons` (a body needs food, rest and movement again and again, with no end; owner, 3 Dec) — **met**, run: a Docket item the person makes one with no end (docketAgainPure_) is answered through the page's own answer path, the answer kept with its time, the item still there and asked again at once. [checks: c:no-end]
- `persons` (a thing belongs with the end it was made for) + `should` (proper names; nothing moves unless they chose) — **met**, run (owner, 3 Dec): Find's first row is the ends in should's words (Know, Teach, …), each kind inside its end; no chip or card shows an id or the same name as a sibling; a topic is asked before a paper; what follows the chips waits until its slices and words are in, so it is drawn once. [checks: tree-walk]
- `any-hour` — **met**, run: the backend's bookable hours, evaluated, are the day's 24 on each of settings.json days. [checks: c:any-hour]
- `world` (change takes time) and `should` (those who teach see only what serves teaching) were already run (c:travel-time, c:tutor-teaching); `no-ai`, `no-rate-cap`, `owner-night`, `term-dates` are absences in code, which only a reading of the code can prove: unchanged. [checks: c:travel-time, c:tutor-teaching, no-ai, c:no-rate-cap, c:night-blocks-none, term-dates]

