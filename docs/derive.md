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

## How work proceeds
- Inventory: list every hand-picked value, say which root it should derive from, or mark it a root (in `docs/ssot.md`).
- One PR per item: replace the choice with its derivation, prove behaviour unchanged where money, dates or what children see are involved, and add a check that fails if the choice comes back.
- Stop when every remaining value is a root.
- Papers (owner, 6 Dec): every source is a layout (data/settings/countries.json `boards`, `drive`), never new code; every paper goes once through the one extractor (tools/lib/extract.js) to the full schema in data/settings/extract.json; paper-level facts (code, spec, tier, series, date, time, total, calculator rule, instructions, inserts, barcode) are stored once per paper, never on each question; the raw PDF stays where it was found, linked by its record. tools/checks/extract-schema.js holds this.
