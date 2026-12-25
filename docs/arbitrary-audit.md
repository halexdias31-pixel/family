# What is still arbitrary (audit, 25 Dec)

A read-only pass over `js/`, `backend/`, `tools/` and `data/settings/` against the owner's rule in `data/settings/owner.json` (nothing chosen by hand that a source can give). `tools/arbitrary-audit.js` reports **0** in every class, but only because it skips anything inside a one-line `const NAME_ = {…}` table. Moving a number or a word into such a table names it once. It does not derive it. Most of what is left below sits in those tables, in `settings.json`, or in `tools/`.

Ranked by how visible each one is to a person using the site. Each entry gives where it is, what is chosen by hand, and either what it could come from or a question for the owner.

## A. Seen on every visit (the Finder)

1. **The Finder's first step, the "ends"**: `data/settings/settings.json` `endSay` = Know / Do again and again / Teach / Make. These are typed English words, kept outside the words table, and invented as names. The comment in `tools/kinds.js:84` says they come from `data/settings/axioms.json`, but that file no longer exists, so the "derivation" is a copy with no source. The owner's latest answers (Read / Answer / Use as the kinds; Information / Questions / Tools) do not match these at all.
   **Owner question:** should the first step be the verb of what you do with an item (Read, Answer, Use, Play), with each kind's verb derived from its declared `verbs`/actions in `schema.json`, so `endSay` and the "ends" go away?
2. **How a kind gets its end**: `tools/kinds.js:94-96` and `:108-110` hold hand lists of field names (`['tutor']`, `['client','learners']`, `['repeat','due','rrule','minutes','meal']`, `['subject','topic','level','keystage','set','specTopic']`, `['person_id','personId','authorId']`) plus a fixed order of rules. Could come from `schema.json` field types (a `ref` to person → own; a time part → again; a ref to subject/level → knowing), so no field is named.
3. **"Does not matter"**: words key `doesnt-matter`, used at `js/shell.js:394` and `js/view.js:778`. The owner accepted "any" as long as it is derived, not typed. **Owner question:** should the word for "no filter" be the step's own word in the plural ("Any subject"), built from the step's name, so it is never a typed phrase?
4. **Kind labels**: `js/shell.js:258` `kindSay_` falls back to `capFirst_(x.kind)`, which puts a code identifier (`libcard`, `printPost`) on screen whenever a label is missing. The activity nouns in `schema.json` activities (`textbooks`, `texts`, `practicals`, `inserts`) are invented groupings, and "Info cards" still appears in comments and checks (`tools/checks/info-cards.js`, `finder-info.js`) after the owner dropped that name. Could come from the verb grouping in item 1. Remove the capFirst fallback and make a missing label fail the build.
5. **Answer types**: `schema.json:2560-2900` `qengine.types` has 17 hand-written English labels ("Single value", "Short words (1–2 marks)", "Essay"…). The "1–2" is a magic number inside a sentence, and the labels are outside the words table. Could come from each type's `checker`/`face` plus words keys. The mark band could come from the type's own mark limit.
6. **The tool row**: `qengine.row` = `read, measure, calc` is a fixed list in a fixed order ("owner, 8 Nov"). If that order is the owner's taste, it is a legitimate hand fact. Otherwise it could come from what each question's figure and paper allow. **Owner question:** is that order your taste, or should the row show only the tools a question actually needs?

## B. Seen on cards and in marking

7. **Chess and four-player chess speak typed English**: `js/chess.js:203` `CH_NAME` (pawn…king), `js/chess.js:243` `'white '`/`'black '`, `js/games.js:79` `sides: ['red','blue','yellow','green']`, `js/games.js:91` `'empty'`. Screen-reader labels bypass the words table and are never translated. They should be words keys (piece names are in Wikidata/CLDR, colours via words).
8. **Spoken maths**: `js/shared-typeset.js:279` `MML_OPSAY` ("equals", "divided by", "at most"…) is read aloud in English only. Could come from words keys per operator (MathML/MathSpeak names).
9. **English marking signals**: `js/mark-levels.js:10` `LEVELS_.signals = ['analysis','evaluate','compare','imagery']`, `rareRank: 3000`, `shortWords: 40`, `probe: 'An answer.'`; `js/mark-words.js:14-17` `MW_`/`MW_V`, about 30 hand weights (0.6, 0.35, 0.15…). Marks depend on these. Could come from the mark schemes' own level descriptors (`settings.json` `markRows`) and be calibrated against marked answers. **Owner question:** are hand-set weights acceptable until there are enough marked answers to fit them, or should English level marking stay off until then?
10. **Drawing tolerances**: `js/mark-draw.js:45` `MARK_DRAW_`, `:1022` `SKETCH_.tests` (8 named shape tests), `:1127` `PAD_TIDY_` (about 20 numbers). These are tuned by hand, not derived. The tolerances could come from the exam boards' stated accuracy (±1 mm/±1°, which already exists as `PEN_TOOLS.protractorDeg`, `fingerCm`).
11. **`TERMS_.legacyHome = 'At home'`** in `js/shared-terms.js:86,91` is a one-off special case for one old place name. It should be a one-off migration job that expires, after which the branch goes.
12. **`learnMathsAid_`** in `js/learn.js:549` is a subject named in a function. Its behaviour is already general (keypad from `asks.keypad`), so it is just a rename to something like `learnKeypad_`. **Done 25 Dec:** renamed `learnKeypad_` (tools/checks/derived-lists.js).

## C. Lists and facts in data/settings

13. **Ages**: `schema.json` `lists.age` = "4"…"18","Adults". This is a typed range plus an invented word. Could come from `schoolYear`/`iscedLevels` (the youngest and oldest school ages) plus adulthood from `laws`. **Done 25 Dec:** `lists.age` is `derived:age` (tools/lib/derived-lists.js: majority − school years … majority, then Adults).
14. **`lists.sessionHours` = 1…6**: a typed range with no source. **Owner question:** what sets the longest lesson: a room's opening hours, a tutor's limit, or your choice of 6?
15. **Currency twice**: `settings.json` `currency` = "GBP" and `schema.json` `lists.currency` = ["GBP"]. The same fact is stored twice. Keep one and have the other reference it. **Done 25 Dec:** `lists.currency` is `derived:currency`; `types.money` has no currency; print-post reads SHARED_SETTINGS.currency.
16. **Days and units**: `settings.json` `days` and `units` type English names ("Monday", "kilometer"). These come from `Intl.DateTimeFormat`/`Intl.NumberFormat` with only the ISO ids kept. `lists.unit` (hour…year) duplicates part of `units`. **Done 25 Dec:** days come from Intl (ids = shortest unique prefix); settings.json `days` gone. Units kept: the values are CLDR unit ids, not display names, and a suffix like `Gb` is ambiguous (gigabit/gigabyte), so it cannot be derived from Intl.
17. **Room groups**: `settings.json` `roomGroups` uses invented headings ("Room", "Rates", "Capacity") shown in admin. Could come from the field names' shared prefix or each field's schema `part`.
18. **`tools/lib/kinds-src.js:10` `ACT_ONLY_`**: a hand list of 17 property names that do not carry from an activity to a kind. This should be a flag per property in `schema.json` (`activityOnly: true`).

## D. Numbers in module tables (not seen, but chosen by hand)

These are counted as zero by the ratchet only because they sit in a table: `js/shell.js:72` `SHELL_` (whySaid 200, stackSent 600, warmMs 250, lastMax 750000), `js/learn.js:11` `LEARN_` (papersKept 40, shareMax 80, missMs 2000, shotW 480/shotH 320), `js/sign.js:4` `waitMs 30000`, `js/shared-time.js:9` `TICK_` (aheadDays 400, stepsMax 20000, busyDays 120), `js/core-price.js:3` `never: 999`, `js/shared-names.js:3` `titleCut 80, last 999`, `js/shared-print.js:7` `nameMax 120`, `js/games.js` `FB_`/`RACE_` (game physics, which is legitimate design taste). Limits that both sides keep belong in `settings.json` `limits` with a `because`. "Never" sentinels (999, 9e15) should be `Infinity`. Timing values could come from measured load times (site-walk) rather than guesses.
**Suggestion:** make `tools/arbitrary-audit.js` count table values that have no `because`, so the ratchet can see these.

## Owner questions (only you can answer)

1. First Finder step: the verb of what you do (Read / Answer / Use / Play), derived from each kind's actions, replacing Know / Do again and again / Teach / Make?
2. "No filter" choice: built from the step's own name ("Any subject"), with no typed phrase?
3. Tool row order (read, measure, calc): your taste, or only the tools a question needs?
4. English level marking: keep hand weights until marked answers can fit them, or switch it off until then?
5. Longest lesson (1–6 hours): what sets the 6?
