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
| factWords, senses | root | senses are Wikidata sense ids |
| notifyKinds | root | words in words.json `notify-<kind>-*` |
| choices | root (ways); each `value` points to its home, never a copy | checked by tools/choices.js |
| sources | root | |
| calendar | root for names/kinds; **duplicate (D3)**: each break's usual `starts` date restates what term-dates.json derives from the councils | |
| levels | **duplicate (D4)** with data/settings/isced.json: two level/stage tables (the library's ladder and ISCED stage words) | |
| configSeeds | root for the config tab's first rows; **duplicate (D2)**: `google_client_id` also in brand.json; the four `formula_*` rows are empty wording seeds (price-formula-5dec), the formula itself is js/core-price.js | |

## Other data/settings files

| File | Mark |
|---|---|
| kinds.json | root (kinds, cells, ledger, site, formSpecs…); js/kinds.js, backend/cards-gen.gs, permissions.json, kinds.schema.json derived |
| words.json | root; WORDS_FILE in js/core.js derived; words.pt-BR.json derived (Wikidata) |
| term-dates.json | derived (councils' published dates, tools/gen.js), copied into SHARED_SETTINGS.termDates |
| brand.json | root for name, slogan, site, phone, logos; **duplicate (D1)**: `ink`, `accent`, `ground` colours restate the css tokens; **duplicate (D2)**: `google_client_id` |
| email-look.json | **duplicate (D1)**: a third colour and size table (mail cannot read var()); should be derived from css/010-tokens.css |
| facts.json, premises.json, definitions.json, laws.json, countries.json, london-boroughs.json, dialling-codes.json, marking.json, content.json, expected-papers.json, idea-places.json, question-aliases.json, question-ideas.json, gallery-approved.json, default-pictures.json, curriculum/rules.json | root |
| isced.json | root (UNESCO); see D4 |
| concepts.json, views/uk.json, english-words.json, qgen-derived.json, qgen-english.json, qgen-facts.json, qgen-ranges.json, subjects-register.json, oldest-living.json, taxonomy.json | derived (each says GENERATED, by its tool) |
| qgen.json | root (templates) |

## CSS

| Place | Mark |
|---|---|
| css/010-tokens.css :root | root for colour, space, type, radius |
| `--hue-1: #6cb6ff` beside `--fill-dark: #6cb6ff` | **duplicate (D1)**: one literal twice |

## The Ledger

The Ledger (spreadsheets) is the root for records; config-tab rows seeded from configSeeds are root once seeded (the owner edits them there).

## Order of removal

1. **D1 colours**: one colour source, css/010-tokens.css; brand.json `ink/accent/ground` and email-look.json `ink` derived from it at build; `--hue-1` a var(). Not money or dates.
2. **D2 google_client_id**: one place (brand.json, public by design); configSeeds stops seeding it.
3. **D3 break dates**: calendar keeps names and kinds; the usual start dates come from term-dates.json. Dates: proven byte-identical (lesson-dates, term-end, dated-items).
4. **D4 levels**: one level table; the other derived from it. Proven by the Learn path walk and the library checks.
