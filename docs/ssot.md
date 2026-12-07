# Sources of truth (6 Dec)

Each place a value is stated, marked **root** (said here and nowhere else), **derived** (built from a root; never edited) or **duplicate** (a second statement of something a root already says, to be derived or removed). Duplicates are numbered in the order to remove them.

## data/settings/settings.json (the one settings file; copied into js/core.js and backend/constants.gs, both derived)

| Key | Mark | Note |
|---|---|---|
| tz, currency, units, days, limits, siteRules, signIn, requiredTabs, storeTrim, roomGroups, optionSeeds, safety, library, endSay, holds | root | |
| roles | root | data/settings/roles.js is the code that reads it, not a second source |
| ownerDay | root (`parts`); `bounds`/`night` derived by tools/owner-day.js | |
| dbsYears | root | kept for now (coordinator, 6 Dec) |
| schoolYear | root | |
| factWords, senses | root | senses are Wikidata sense ids; every facet label is a sensed word or listed in `labelGaps` (tools/checks/label-senses.js; 7 Dec: grade, question, calculator sensed, 25 gaps listed) |
| notifyKinds | root | words in words.json `notify-<kind>-*` |
| choices | root (ways); each `value` points to its home, never a copy | checked by tools/choices.js |
| sources | root | |
| calendar | root for names and kinds; its dates are term-dates.json's (D3 removed the typed `starts`) | |
| levels | root for tiers, other spellings and the levels off the school ladder; the school levels' rungs and stages are derived from isced.json (D4) | |
| configSeeds | root for the config tab's first rows; **duplicate (D2)**: `google_client_id` also in brand.json; the four `formula_*` rows are empty wording seeds (price-formula-5dec), the formula itself is js/core-price.js | |

## Other data/settings files

| File | Mark |
|---|---|
| kinds.json | root (kinds, cells, ledger, site, formSpecs…); js/kinds.js, backend/cards-gen.gs, permissions.json, kinds.schema.json derived |
| words.json | root; WORDS_FILE in js/core.js derived; words.pt-BR.json derived (Wikidata) |
| term-dates.json | derived (councils' published dates, tools/gen.js), copied into SHARED_SETTINGS.termDates |
| brand.json | root for the name, slogan, site, phone, logos and the print palette (`ink`, `accent`, `ground`: a flyer's colours, read by no code, not the site's); `google_client_id` removed (D2) |
| email-look.json | root for the mail palette (D1 checked: a design of its own, mail cannot read var(); only its page black equals --dark, and its greys, gold, green and red have no site token) |
| facts.json, premises.json, definitions.json, laws.json, countries.json, london-boroughs.json, dialling-codes.json, marking.json, content.json, expected-papers.json, idea-places.json, question-aliases.json, question-ideas.json, gallery-approved.json, default-pictures.json, curriculum/rules.json | root |
| isced.json | root (UNESCO); see D4 |
| concepts.json, views/uk.json, english-words.json, qgen-derived.json, qgen-english.json, qgen-facts.json, qgen-ranges.json, subjects-register.json, oldest-living.json, taxonomy.json | derived (each says GENERATED, by its tool) |
| qgen.json | root (templates) |

## CSS

| Place | Mark |
|---|---|
| css/010-tokens.css :root | root for colour, space, type, radius |
| `--hue-1` (the owner's hue) | root; `--fill-dark`/`--fill-light` are derived from it by tools/bundle.js (the generated:scale block), so the equal literal is a derivation, not a duplicate (D1 checked) |

## The Ledger

The Ledger (spreadsheets) is the root for records; config-tab rows seeded from configSeeds are root once seeded (the owner edits them there).

## Order of removal

1. **D1 colours: checked, no duplicate.** `--fill-dark` is generated from `--hue-1`; brand.json's palette is the print one, read by no code; email-look.json is the mail design. Nothing to remove.
2. **D2 google_client_id: done.** One place, the Ledger's config row (what the backend reads, seeded blank by configSeeds); brand.json's unread copy removed; tools/checks/one-client-id.js holds it.
3. **D3 break dates: done.** calendar keeps names and kinds; the typed usual start dates (read by no code) are gone; the dates are term-dates.json's. Proven byte-identical: lesson-dates, term-end, dated-items.
4. **D4 levels: done.** The rung and key stages of each level the school years name (SATs, KS3, GCSE, A-Level) are derived from isced.json school.uk at build (tools/cards-gen.js); settings.json levels keeps what is its own (tiers, other spellings, the levels off the school ladder). Byte-identical (tools/checks/levels-derived.js, tools/fixtures/levels.sha256).

## The deeper pass (6 Dec): kinds.json section by section, and the curriculum files

### kinds.json

| Section | Mark | Note |
|---|---|---|
| say, hooks, shape | root | |
| kinds | root (each kind once: source, sheet, facets, card, list, see) | |
| stored | root for the kinds that live in their own tab (33); no kind is in both `stored` and `kinds` with a sheet (checked) | |
| ledger | root for every tab's columns; every `stored` tab is listed in `ledger.columns` (checked) | |
| cells, site, tagSet, qengine, posts, cardFields | root, each read by its tool (cards-gen.js, kinds.js, permissions.js) | |
| tiers | removed (D5: 275 file names of the old front end's tiers, 2 of which still existed, read by no code) | |
| formSpecs | removed (D6: copied only by `formsInto`, which nothing called, into js/form.js, which was gone; the dead copier went with it) | |

### The curriculum files

| File | Mark |
|---|---|
| curriculum/uk/maths.json, science.json, english.json, headings.json | derived (tools/spec-tree.js, tools/spec-read.js from the stored government documents in curriculum/uk/sources) |
| curriculum/england/chain.json | derived (tools/country-papers.js from countries.json and the regulator) |
| curriculum/rules.json | root (statement → generator rules) |
| isced.json `stages.uk` | root (D7 checked, not a duplicate): the one ordered list of the UK stage words with each one's ISCED level; the country files name subsets of it (maths none, science 5, english 6, English's KS4 and GCSE Language/Literature not among them), so nothing restates its order or ISCED numbers |
| expected-papers.json | root (D8 compared, not a duplicate): its 42 lines are which sittings the library expects (series, years, skips, papers per sitting), which no regulator file says; chain.json holds 374 qualifications and 8,894 paper files, but none for Edexcel, OCR or GCSE/A-level Maths matched by board, subject and level, so the board/subject/level of most lines cannot be derived from it |

### Removal order, next
5. **D5, D6: done.** The two dead kinds.json sections (tiers, formSpecs) and formSpecs' dead copier removed.
6. **D7: checked, no duplicate** (the stage order and ISCED numbers are said once).
7. **D8: compared, no duplicate to remove.** For the AQA lines, board, subject and level agree with chain.json; deriving only those would leave two sources for one file. If the regulator chain later covers Edexcel and OCR, the three fields can come from it.

## The derive inventory (6 Dec: "refactor and derive everything"; docs/derive.md)

The roots are the outside world's facts, the learning web's premise, and the owner's own personal and business choices. Every other
hand-picked value below is to be derived from its root, one per PR, each with a check that fails if the hand-picked value comes back.

| Hand-picked value | Where | Root it should come from | Status |
|---|---|---|---|
| The day's parts (3; 00:00, 08:00, 16:00) | settings.json ownerDay | the owner's cycle length, cycleHours (8) | done (#1634); 7 h cycles next |
| The main menu (Learn, Docket, Tutoring…) | kinds.json kinds' `find` labels | the data's `goal` values | done (#1665: tools/kinds.js endsOf; check menu-goals) |
| The subject list and its order | js/shared.js SUBJECTS, facets | views of the learning web: premise-root view and board-name view, no special case | register view done (check subjects-derived); premise view next, maths first |
| Premise layers per subject | docs/premises-draft.md | the owner's review (a root) | drafted, awaiting review |
| The Finder's step order | kinds.json site.facets `sort_order` (typed numbers) | nesting, then fewer distinct values, then written order | done (#1689, #1698; check finder-nest) |
| Every menu | kinds.json `find` labels, menu rows | Finder facets | to do |
| A card's parts | card templates | title unique to the item, pills the shared facets, body the content | to do |
| Tutoring and People | kinds.json doors | Tutoring = Places + Tutors; People includes self, own card = settings | to do |
| The Ledger move | backend store | the owner (deferred) | deferred |
| Words and labels | words.json, kinds.json labels | each source's own word or Wikidata sense (#7) | to do |
| Bottom-row actions | the card's action row | one data list (#8) | to do |
| Grade options | typed option lists | each scale's source: GCSE 1–9 (Ofqual), BTEC Pass/Merit/Distinction (Pearson), A-level A–E, a publisher's own scale read by its importer (1st Class Maths about 1–8) | done (data/settings/grade-scales.json; publishers' from their rows; check grades-derived) |
| resource_type | typed per item | the item's provenance: what the importer read it as (question paper, mark scheme, exercise) | no such field in the repo (Ledger-only; waits on the Ledger move) |
| company | typed per item | the source's own published name (site title or organisation), never a URL | done (data/settings/source-names.json from each site's title; check source-names) |
| link_category | typed per link | the link's own content type | no such field in the repo (removed in 30bff809; Ledger-only if anywhere) |
| exam_wave | typed per item | the exam calendar | done (series from the month, js/shared-levels.js seriesOf_; check exam-wave) |
| The 7-day lesson window | js/learn.js tickListPart_ | the Docket's one boundary (today, then the rest) | done (today's each, then the next; check docket-lessons) |
| Business limits (max students…) | settings.json | the owner (a root for now; he will revisit) | kept |
| Required tabs | settings.json requiredTabs | kinds.json ledger (the tabs the payload reads) | to do |
| A paper's tier | the Ledger's typed tier | the paper's code (1H, 2F) | done (#1625) |
| School levels' rungs and stages | settings.json levels | isced.json school years | done (D4) |
| Break dates | settings.json calendar | term-dates.json (the councils) | done (D3) |
| DBS renewal (3 years) | settings.json dbsYears | the owner's choice (a root) | kept |
| Notify kinds, config seeds, store trim, safety | settings.json | the owner's choices (roots) | kept |
| Limits, units, days, time zone, currency | settings.json | the outside world (each cites its source) | kept |
