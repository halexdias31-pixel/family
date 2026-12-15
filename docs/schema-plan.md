# One schema: plan (design only, 12 Dec)

Status: draft. Nothing here is wired into the site. The draft schema is
`data/settings/schema.json`. The owner's decisions stay in `data/settings/owner.json`;
this page only says how to carry them out.

## 1. The model in one paragraph

There is one kind, **task**. A person is a task that carries an `account`
block; a place is a person task (a venue). Every task has the same core fields;
anything else is an optional field declared once in the schema. What a task can
do (answer, tick, share, repeat, sign in, be summed) is derived from which fields
it has, never from a kind. Who sees it is derived from three fields
(`made_by`, `shared_with`, `people`). Labels are field names turned into words.

## 2. Types

| type | stored as | shown as |
|---|---|---|
| text / notes | string | plain text / lines |
| number | number | as is |
| minutes | whole number | "1 h 30" |
| money | number, GBP, 2 dp | "£12.50" |
| datetime / date | ISO 8601 (UTC) | device's own time zone |
| url, file | string / Drive id | a tag you tap (same look) |
| ref | task id | the task's title, tappable |
| list | array of one type | tags |
| word | one word from a master list | the word |
| repeat | {every, unit, end} | "every 8 hours" |
| entry | {by, at, occurrence, text, done, score} | pill history |

## 3. Fields

Core (every task may have them; each has proper handling, not free text):
`title, when, length, price, place, people, category, made_by, repeat, notes,
files, link`.

Optional: `costs, people_max, tags, subject, level, source, ask, answer, marks,
entries, shared_with, account`.

Allowed values: `category` is derived from the categories tasks already use
(open list); `repeat.unit` is a fixed list; `subject` and `level` point at
their one master file. No allowed-value list is restated anywhere else.

System fields (`id`, `made_by`, `entries`) are written by the one save only.

## 4. Can and sees

- **answer** when `ask` is present; **done** always (per person, per occurrence,
  an entry); **share** always; **repeat** when `repeat`; **sign in** when
  `account`; **sum** when `price`.
- **sees**: maker + `shared_with` + `people`. Sharing is full access. Public
  means shared with the guest account. Owner powers are just owner-only setting
  tasks shared with him; no email checks, no roles.
- Secret fields (account details, address) go only to the person and accounts
  the person task is shared with.

## 5. Inventory and classification

Counted on main at fb6f3007 (leaf values, `_about` included).

### 5a. data/settings (40 top-level entries, 54 json files incl. subfolders, 143,649 leaf values)

| file(s) | values | class | note |
|---|---:|---|---|
| kinds.json, kinds.schema.json | 4,250 | **a** | replaced by schema.json |
| permissions.json | 240 | **a** | becomes `sees` (3 fields) |
| settings.json: tz, currency, units, days, outcomes, listedPending, notifyKinds, requiredTabs, storeTrim, signIn, limits, siteRules, choices | ~360 | **a** | types, lists and rules in schema |
| settings.json: calendar, schoolYear, settings.json termDates, dbsYears, levels, print, eink, safety, mail, videos, configSeeds, roomGroups, optionSeeds, holds, nightly | ~470 | **b** | owner's values: become owner-only setting tasks (notes) |
| settings.json: sources, factWords, senses, endSay | ~790 | **b** | learning content, kept as data |
| words.json (549), words.pt-BR.json (53) | 602 | **a/c** | ~480 labels derived from field names; ~70 real sentences kept in `labels` |
| owner.json | 563 | **b** | the owner's one document; untouched |
| brand.json, email-look.json, default-pictures.json, extract.json | 97 | **b** | look and import settings |
| idea-places, premises, laws, facts, concepts, definitions, english-words, taxonomy, question-*, qgen-*, marking, grade-scales, expected-papers, isced, subjects-register, sources, source-names, oldest-living, countries, dialling-codes, london-boroughs, content, views/uk, curriculum/** | ~137,000 | **b** | content (curriculum, questions); stays data, read by the schema's `from` |

Of the 51 kind settings (kinds.json: task 16, person 21, setting 6, answer 8):
**a** 38 (shape, fields, forms, see, audience, facets, card, cardFields, bodyAs,
verbs, with, is, find, list, order, ask, sheet, source, loader...), **b** 5 (items,
sample, groups, pages, facts: data the owner wrote), **c** 8 (the `setting` and
`answer` kinds themselves: a setting is an owner-only task, an answer is an entry).

### 5b. tools/checks (235)

**c: unnecessary once the schema is wired (about 95).** The schema makes the
fault impossible because the field exists once, with one type, or the kind is gone:

- one-of-a-thing (the schema has one): `one-action-roles one-activity one-body
  one-card one-detail-step one-door one-home one-look one-markable one-name
  one-place one-viewer done-one price-one refs-one share-one when-one repeat-one
  sources-one docket-one-engine docket-one-list eink-one-task`
- field shape (types enforce it): `at-field lasts lesson-end time-end
  repeat-rule repeat-until repeat-reader when-reader meet-link place-person
  place-say made-by made-by-all key-self computed-keys derived card-keys-read
  card-valued card-tags fields-all kind-props kind-ratchet task-schema
  task-standard type-rules price-formula lesson-money parts-total per-task
  per-part tick-counts`
- gone kinds/stores (nothing left to drift): `answers-gone answers-own
  answer-only marks-gone marks-beside rel-gone venues-gone saving-gone
  docket-cells-gone day-parts-gone old-gone deleted no-roles no-signup
  no-rotation rotation-walk food-notes outcomes task-answer
  task-book task-private task-sharing booking-task booking-readers
  book-items person-lessons signed-person sign-states sign-in-reads
  profile-seen profile-share owner-of owner-tap`
- labels/settings readers: `config-names settings-readers step-names
  text-words lost-glyphs ssot-ratchet schema-off-request extract-schema`

**a: become a schema rule (about 25)** checked by one new `tools/checks/schema.js`:
`finder-derived finder-keep finder-nest finder-steps finder-values
general-step path-steps no-empty-door door-folded dated-items past-stays
overdue-stays kept-child kept-forever pill-entries any-pill sign-pill
pictures-pill items-archive tabs-archive lib-tabs-archive
store-layer store-parts row-waits`.

**b: stay as they are (about 115)**: syntax, privacy, deploy and content
checks (`syntax sheet-id real-names apps-script-gate backend-*
deploy-tip ci-offline client-errors first-bytes instant no-loading`, the
`owner*` checks guarding his data, all marking/paper/curriculum/qgen checks
`mark-* paper-* papers-* medly-papers sats-booklets broken-sats exam-wave
science-budget variant-schemes unit-powers typeset-vec ...`, css/icons).

Exact lists are fixed when each step lands; the counts above are the target.

## 6. Migration in small safe steps

Each step is one PR, green `checks`, revertable alone. Before any step that
touches the Ledger, the backend job copies the affected tabs to a dated backup
tab (the existing `book()` archive pattern) and the PR says how to restore.

1. **Land the draft** (this PR). No code reads it.
2. **Read-only validator.** `tools/checks/schema.js` loads schema.json and the
   sample items from the built kinds; reports mismatches as warnings only.
3. **Generate kinds.js from schema.json** alongside kinds.json; a check proves
   both produce identical `KINDS`. Delete kinds.json/kinds.schema.json only
   when identical. Retire kind-props, kind-ratchet, task-schema.
   *Landed 13 Dec (first half):* `tools/kinds.js` draws schema.json into
   `TASK_KINDS.schema` (fields by the site's name, types, labels, can, sees);
   `tools/checks/schema.js` proves the copy and ratchets the library (441 -> 2
   violations: icon_type -> topic, icon tradition/century -> tradition/century,
   an icon's marks -> notes, feature_area -> category, feature_status dropped;
   declared topic, tradition, century, list, activity, picture, content, sum,
   deleted). One field<->column rule: js/shared-names.js `colName_`/`detailName_`
   (tools take it through tools/lib/names.js). A library item's title is derived
   from its content once (`libTitle_`). Left: audience and key (step 5),
   and reading KINDS from the schema in place of kinds.json.
   *Second half (step 3b):* every field fact kinds.json restated now comes from schema.json: a `list.fields` entry naming a declared
   field takes its form type from the schema's (tools/lib/schema.js `formOf`: a list is titles, money a number in GBP, minutes a number,
   a datetime a when, the rest text), so 19 `type`/`unit` restatements left kinds.json; `details.price.fields` lost the 10 money fields the
   schema declares (price and the costs keys; tools/kinds.js `pricesOf` adds them). Two entries keep a type of their own (task `list`,
   titles; `deleted`, text), an override ratchet in tools/checks/schema.js, which also fails any restatement. The built KINDS is the same.
4. **Labels.** One `label_(field)` function (name to words, then `labels`
   override). Delete words.json keys that equal the derived label (a script
   proves equality first). Retire text-words, step-names.
5. **Permissions to `sees`.** access reads made_by/shared_with/people only;
   permissions.json deleted. Retire no-roles, one-action-roles, task-sharing,
   task-private, owner-of.
   *Landed 13 Dec (first part):* the chess task is public by `sees` (shared_with [`$guest`]; js/access.js guestShared_ reads the token
   from schema.json `sees.guest`), the row-audience rule in kindWho_ deleted; its records moved from `chess:chess` to `task:chess` by job
   chess-key-13dec (backup first, proven live), then its `key` went. The library is at 0 schema violations.
   *Second part (13 Dec):* tools/checks/sees-matrix.js captured who sees what (142 rows x guest/self/parent/tutor/site holder, and all 31
   permissions rows) before any move and holds it byte for byte. Then, each fact once in schema.json: `sees.audience.kinds` (8 kinds and
   activities), `sees.audience.stored` (29 stored kinds' see.who), `sees.audience.details` (teaches, bestRate: detailRule_), `can.posts`
   (56 action/item/verb roles, behind can_/guestMay_). tools/lib/kinds-src.js lays them on as kinds.json is read (tools/lib/schema.js
   audienceInto, canInto); permissions.json and the backend gates came out byte-identical; tools/checks/schema.js fails any restatement.
   Left for later steps: the access code still reads kinds' audience words (self/parent/tutor) rather than made_by/shared_with/people alone.
6. **Ledger backup, then task standard pass.** Backup all task/person tabs;
   one job brings every row to the schema types (minutes, GBP, ISO, refs);
   leftovers go to a `~moved` column, not deleted. Retire the field-shape checks.
7. **Person as task.** Backup; move person rows into the task tab with an
   `account` block (ids kept). Retire the person kind and its checks.
8. **Settings to owner-only tasks** (class b values in settings.json), one
   group per PR (calendar, print, mail ...), each with a backup and the
   check that the site reads the task's notes. settings.json keeps only the
   values the build must copy into core.js/constants.gs.
9. **Sweep.** Delete the retired checks in one PR listing each with the
   schema rule that replaced it.

Rollback for any step: revert the PR; for Ledger steps also restore the
dated backup tab (the job records the tab name in its log).

## 7. Expected counts

| | before | after |
|---|---:|---|
| kinds | 4 (task, person, setting, answer) | 1 (task; person = task + account) |
| data/settings top-level entries | 40 | ~36 (−kinds, −kinds.schema, −permissions, −words.pt-BR merged; +schema) |
| settings.json values | 1,503 | ~250 |
| kind settings (kinds.json) | 51 | 0 (schema.json: ~30 fields, 6 can, 1 sees rule) |
| words.json labels | ~550 | ~70 |
| tools/checks | 235 | ~140 (−95, +1 schema.js) |
| content data values | ~137,000 | unchanged |
