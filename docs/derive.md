# Refactor and derive (owner, 6 Dec 2026)

The owner's standing instruction: **refactor and derive everything**.

- **Refactor** = one way to do each thing, each fact in one place (covers unifying and fewer sources of truth; see `docs/ssot.md`).
- **Derive** = nothing hand-picked that could be worked out from a root. A choice that is not a root is a bug.

## The roots (the only things allowed to be chosen)
1. **Outside-world facts**: government curricula (DfE, Ofqual register), exam boards' own papers and mark schemes, Wikidata, the calendar and council term dates, published texts.
2. **One premise per web**: the learning web's starting premise (sequences of numbers); everything in it derived.
3. **The owner's personal and business choices**: his Docket, his prices and rates, his places, his people, the few style roots (`--space`, `--ratio`, the hues).

Everything else is derived from these. Each derived thing names its root.

## The target (owner's decisions, 6 Dec)
Refactoring first is fine where it is the better order, as long as each step moves toward this:
- **Subjects are views of the learning web, with no special case.** "Subject from the web" (the concepts that reach one root premise group, labelled by that group's name and Wikidata sense) is one view; "subject as an exam board names it" is another view onto the same web, and choosing a board's subject keeps working. Until a subject has a web, the register's view is the only one it has.
- **Premise layers for every subject**, cut to the most fundamental presuppositions, with as few roots as possible, and reviewed by the owner before any is wired into the live site (`docs/premises-draft.md`).
- **The Finder goes general before specific, every step, by nesting**: facet A comes before facet B when every value of B falls inside one value of A (subject ⊃ board ⊃ tier ⊃ paper ⊃ question); facets that do not nest go by the learning web's build order. No step order is typed. (Entropy or even-split ordering was tried and rejected by the owner.)
- **Every menu is a Finder facet.**
- **The one card**: the title is unique to an item; pills are shared facets; the body is the content.
- **Tutoring is Places and Tutors. People includes oneself, and your own card is your settings.** (Approved #5; the UI agent has it.)
- **Words and labels from their sources** (approved #7): each label is its source's own word or Wikidata sense.
- **The bottom-row actions are one data list** (approved #8).
- **The Ledger move is deferred** (owner: not yet); sign-in speed waits on it.

## Defaults until the owner says otherwise
- **Main menu** (Learn · Docket · Tutoring): derived from the data's own `goal` values (knowing, again, teaching, own, business), so a new goal adds an entry and none is hand-placed. Long term the home page is simply the Finder's first choice.
- **Subjects**: views of the learning web (premise roots; boards' names), the register view standing alone where no web exists yet, maths first.
- **Order** (subjects, menu, Finder steps, pills): by rule, never by hand. The Finder goes general before specific by nesting; non-nesting facets by the learning web's build order.
- **Words and labels**: each word carries its Wikidata sense where one exists; a word without one is listed as a gap.
- **Sizes and colours**: from the style roots by rule (`tools/checks/derived.js`).
- **Card pills**: the facets the path did not fix, each once (the one card rule).

## One repeat format (refactor 3c, 7 Dec)
A task repeats by three fields on the item: `every` (N), `unit` and `on`.
- `unit: "cycle"`: every N parts of the person's day (the owner's day is three 8-hour cycles). This is what `every: N` alone and `FREQ=HOURLY` meant.
- `unit: "day"` / `"week"`: every N whole days or weeks, counted in parts (`every_`: N × parts a day; 7N × parts a day).
- `unit: "week"` with `on` (MO..SU) and `unit: "month"` with `on` (1..31): calendar rules with real dates (rent, bills). They are read as the RRULE they are (`rruleOf_`: `FREQ=WEEKLY;BYDAY=…`, `FREQ=MONTHLY;BYMONTHDAY=…`, `INTERVAL=N` when N > 1), so their occurrences fall on real dates.
- `start` stays the anchor and gives the time of day. `again` (no end) stays its own flag. How long a thing keeps running by itself is `runs` (to be named `lasts`), never part of the repeat.
- An item without `unit` reads exactly as before. An RRULE with UNTIL, COUNT, BYMONTH, rdate, exdate or moved stays an RRULE and is flagged, not converted.
- Code: js/shared-time.js `every_`, `rruleOf_`, `repeatCal_`. Kinds: kinds.json docket.list fields `unit`, `on`.
- The owner's items move by one backed-up job (backend/access-job-repeatOne7Dec.gs). An item is converted only when its next occurrences, its count at sample times and its repeat in parts are identical before and after; anything else is left as it is and named in the job's result. The proof is tools/checks/repeat-one.js (the anonymised fixture and a book()).

## One item store, attempts, the Docket view, and the step-4 merges (design, 7 Dec)

**The store.** Every item is one row of the things tab: `id, kind, words, goal, set, time, fields` (backend/store-things.gs, store-lessons.gs). `words` is the item's name or text, `set` the people it belongs to (person ids), `time` its one time model (`start`, `minutes`, `every`, `unit`, `on`, `end`, `at`: docs above), and `fields` everything else. A kind is a row of kinds.json saying which fields it has. Nothing gets a tab of its own.
- **Docket task:** kind `task` (rows `docket-<pid>-…`, store-docket.gs), set = its person, plus a `docket` header row per person.
- **Learn question:** stays in the library store (lib_questions, one codec) until the library moves. It has no date, so `time` is empty. The question's id is its card key, and that does not change.
- **Lesson:** kind `lesson`. set = tutor, learners, carers and the owner. `fields.placeId` names a `place` row. An optional `fields.meet` holds the video link. Money becomes the lesson's own `fields.money` (`perLessonPence`, `totalPence`, `tutorPayPence`, `payerId`, `paid`), and the payer may be a company (a `person` row with `role: company`). A child is never in money's set: `see` keeps `money` from them, exactly as the agreement does today.
- **Tutor and venue:** a tutor is a `person` (below); a venue is a `place`. Their availability repeats as `every: 1, unit: cycle` for now.

**Attempts (3h).** One `attempt` record per press: `{ id, kind: 'attempt', set: [person], fields: { item, key, typed, got, when } }`. `item` is the item's id, `key` is the card key (`habit:docket:<id>@<occ>`, a question's wire id), `typed` is what was entered, `got` is the verdict (true, false or null), and `when` is ms. Today's `submissions` rows (person_id, key, answer, verdict, submitted_at, event_id) map field for field: event_id → id, answer → typed, verdict → got, submitted_at → when. "Done" on the Docket is an attempt with `got: true` on the occurrence's key, so there is no separate done state. The move is one backed-up job. Writers go through one function (`attemptPut_`), and readers through `attemptsOf_(person)`, which yields the same map `LEARN.tried` holds now, so cards do not change.

**The Docket as a Finder view (3i).** The Docket is the Finder over kinds `task` and `lesson`, filtered to items whose `set` holds the viewer, ordered by the plan (tickSort_). Its facets are kinds.json `docket.facets` (dkPart … dkArea), **with names unchanged**. The four Siri actions stay one authenticated call each (`?docket=` list now/today, `do=add`, `do=done`, `do=read`), each going through the same functions the view uses.

**A facet that orders a list heads it (one Finder rule, owner 7 Dec).** A facet marked `heading` in kinds.json (the Docket's `dkDay`: today, then later; #1687's one boundary) is never a Finder step and never a card pill. Over the cards in view, in their order, each new value of it gets a heading, except the values its `heading.quiet` names (today's items come first, unheaded). It stays a value like any other, so it can be chosen in the Finder. The Docket uses it, but nothing in it is Docket-specific: any list kind (`list.order`) is shown whole, in its plan's order, under its heading facet. Code: `js/shell.js` `headBefore_`, and `js/view.js` `nextFacets` skips heading facets. Check: `tools/checks/docket.js`.

**The adapter until 3h lands (built 7 Dec).** `js/learn.js` `listRows_` is the one place that turns today's data (each person's Docket cell and the lessons in their set) into the Finder's rows: each lesson occurrence today, then its next, each its own row and key (`_t`, `_m`); an item finished before today is left out. When 3h moves tasks and lessons into records whose `set` holds the viewer, only `listRows_` changes.

**The step-4 merges**, each its own backed-up job that is proven on a book() and keeps facet names:
1. **person + tutor → person with `role`.** The tutor kind's fields (rate, teaches, minStudents, minHours, qualsParts) become the person kind's fields shown when `role` includes tutor. The tutor facets keep their names (role, rate, teaches, …); kinds.json maps them onto person.
2. **places stored twice → `place`.** Every venue row (items/venues) becomes, or joins, the `place` row with the same name and postcode. Its id stays as an alias in `fields.was`, so lessons pointing at either still resolve. The venue facets (focus, bestRate, …) read the place.
3. **items + things tabs → things.** Each kind still in the items tab (itemsMove_) moves by the existing things-<kind> job. A kind whose job cannot be proven is reported, never forced. The items tab is archived like the leftover tabs once empty.
4. **lesson + agreement → lesson.** The agreement's money moves into the lesson's `fields.money` and its set into `money.set`. The agreement row is cut after the lesson reads the same money in core-price.js (proof: every lesson's three amounts are identical before and after).
5. **family_link and qualification → facts on the person.** A family link becomes a `fact` row `{ kind: 'fact', set: [a, b], fields: { rel } }`, which reads both ways. A qualification becomes a fact `{ set: [person], fields: { subject, level, year, … } }` with the same columns. `qualsList_`, `teachesOf_` and the tutor card's `qualsParts` facet read the facts, and the facet names stay the same (agreed with the card agent: they read facets from kinds.json).

Order: 2 (places), 4 (lesson money), 1 (person/tutor), 5 (facts), 3 (items tab), then 3h, then 3i, then 3j (delete the legacy readers once every job is proven).

## One marker (design, 7 Dec)

**The rule.** All marking is mechanical: code, never AI, never a person. Every mark-scheme point is a rule of a known type, held as data (the question's `accept`, `rule: <type> …`), and one engine (`js/mark-rules.js`) scores any answer by summing the rule results up to the question's marks. No per-question code. A scheme the engine cannot read says "Can not be marked yet", never a made-up score.

**Mark by question type, not per question.** A question's type comes from its board, spec, paper and position, plus the generic level descriptors (AQA 8700 Paper 1 Q4 is the same task every series: evaluate a statement, AO4, the same levels). One rule set is written once per type, as data (`data/settings/marking.json` rows of kind `levels`, named `p1q2`, `p1q3`, `p1q4`, `p1q5`, `p2q2`…`p2q5`, and literature by component `l1shak`, `l1novel`, `l2modern`, `l2poetry`, `l2unseen`, `l2pair`), and marks every series' instance of that type. Only the source text (the insert) and the statement come from the paper. A specific mark scheme only refines it: its indicative content becomes extra points. Once one Q4 is markable, every Q4 is.

**The rule types** (each a pure function: answer, rule data, source text -> marks and the criteria met):
- **value / accept**: the key and each accept, units aside, numbers within tolerance (as now, `markAccepts_`).
- **expr / eqn**: equivalence by value at 5 points (as now, `markExprSame_`).
- **set / ordered**: the listed items, any order with nothing extra (`set a/b/c, spell h~heads`); in the key's order (`ordered`).
- **count**: "any N of …": N numbers, each meeting its tests (`over`, `under`, `eq`, `ne`, `prime`, `square`, `cube`, `distinct`, `at i`), and their `sum`.
- **points**: each listed point found by its required words, phrases or synonyms from a fixed word list in data (`points max N; a~b c / d; [2] e`): a point is met when every word of one of its alternatives is in the answer; `[n]` weights it.
- **lowest / mixed / standard / sum**: a fraction in lowest terms, a mixed number, standard form, coins from a given set making a total.
- **quote / evidence**: the answer quotes the source: quoted runs of two or more words found in the insert or set text.
- **length**: word-count bands.
- **technical accuracy**: spelling against the dictionary word list (`data/word-freq.json`), sentences opened with capitals and closed with punctuation, the range of punctuation used: counted.
- **levels**: a level is chosen by how many of that level's mechanical criteria are met (signals and their weights and cuts, per type, in data).
- **drawn**: the Draw pad's strokes, sent through the one answer save with the typed words: points within a tolerance of required coordinates, a line through given points, a shape's vertices or angle, a graph's plotted points; tolerances in data.

**Essay levels are an approximation.** Marking a long essay by level is a mechanical approximation of an examiner, not an examiner. It must be deterministic (the same answer always gets the same mark) and explainable: the card shows which criteria were met and which were not.

**Converting schemes is mechanical.** The importer turns the scheme text already held (accepts, points, M1/A1/B1 notes) into rule data by rule; nothing is hand-typed per question. A scheme that cannot be parsed yet is listed as a gap (`tools/mark-coverage.js`) and its question says "Can not be marked yet".

**A rule must score its own key (built 7 Dec).** A rule marks only where it gives the question's own key (or a plain accept) full marks (`markRuleSelf_`); where no rule does, the question says "Can not be marked yet", never a wrong score. `tools/mark-coverage.js` lists these gaps.

**One wood chipper: the importer and the marker are one pipeline (owner, 7 Dec).** A question paper goes in; out come the questions, each question's type, and the marking rules derived from that type, with no mark scheme required. A scheme fed in later only refines (indicative points, exact keys, M1/A1 splits); it is never a separate machine.
- **English and other essay types:** the rules already come from the type (marking.json). The importer assigns the type at import (`rule: levels <type>` from board, spec, paper and position), so a paper with no scheme is markable by type at once.
- **Maths:** for standard computable types (arithmetic, fractions, percentages, sequences, linear and quadratic equations, simultaneous equations, area and perimeter, unit conversion…) the key is computed from the question's own numbers, reusing the learning web's generators and solvers (data/settings/qgen.json, tools/concept-web.js) where they exist. A type that cannot be computed says "Can not be marked yet" until a scheme refines it.
- **Scheme against computed key:** where both exist and disagree, the scheme wins and the disagreement is a check failure to investigate.

**Checks.** `tools/checks/key-self.js`: every question's own model answer scores full marks through the engine; each rule type has a planted break. `tools/mark-coverage.js` reports how many library questions are fully markable.

## How work proceeds
- **Batch backend changes (7 Dec).** Apps Script keeps at most 200 versions and every merge that touches `backend/` deploys one (it stood at 180 while the owner pruned). Agents gather their backend changes into as few PRs (deploys) as possible and keep front-end-only steps separate.
- Inventory: list every hand-picked value, say which root it should derive from, or mark it a root (in `docs/ssot.md`).
- One PR per item: replace the choice with its derivation, prove behaviour unchanged where money, dates or what children see are involved, and add a check that fails if the choice comes back.
- Stop when every remaining value is a root.
- Papers (owner, 6 Dec): every source is one entry of data/settings/sources.json (boards, hosts, worksheet publishers, uploaded folders), never new code; every paper goes once through the one extractor (tools/lib/extract.js) to the full schema in data/settings/extract.json; paper-level facts (code, spec, tier, series, date, time, total, calculator rule, instructions, inserts, barcode) are stored once per paper, never on each question; the raw PDF stays where it was found, linked by its record. tools/checks/extract-schema.js holds this.
