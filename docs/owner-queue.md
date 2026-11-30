# The queue

Triaged 30 Nov against the code and git log. Tags: **OPEN** (Claude does it from the principles, ships, tells the owner after: CLAUDE.md, 29 Nov), **OWNER** (needs a new fact or taste: the question is on the line), **PAUSED** (learning content, concept web, library, questions, taxonomy: owner paused it). Done items are struck through with a note; items a later owner decision replaced are gone (photo marking, e-ink, rulebook, "ask first", the term-payment design, the per-tutor availability grid, the Find "narrows most" rule, hand checks as gates).

## OPEN, in order (children's experience first)
1. **OPEN** Essays and long answers say "marked by your tutor" (js/qtools-row.js, js/find-cells.js): an essay is marked mechanically; the label goes.
2. **OPEN** Drawing pad friction at phone size (line tool, magnifier hit area, snapping): find the real cause in the one pad engine.
3. **OPEN** One history card on a student's profile: History, Recent activity, stats, Work on next, per-source progress and Grade estimate as one card (progress by source, the day view inside).
4. **OPEN** One form engine: the profile editor's own boxes join the form maker.
5. **OPEN** Find and people: the name at the top of Find is the login handle; booking asks no questions ("Who is this for?" is a Find step); Staff (Tutor / Coach / Head of Boxing inside) not Tutor; "Add a person" placed where it belongs.
6. **OPEN** Marker fixes at the one marker, each a marker case: order-aware named values and ordered phrases; "No, because X" negates only its clause; the 21 Nov traps (up/down words, one word one point, comma lists, typo rule passing different words, [2] mid-point, spaced ~ lists); standard form required.
7. **OPEN** One loading / nothing here / something broke; one date and time format (UNIFY AFTER 8, 9).
8. **OPEN** One way to open: every tap that opens something pushes one step, same back gesture, look and code.
9. **OPEN** 29 Nov master queue 1: single back-end handler, one generic save/delete/read from schema + relationships.
10. **OPEN** Master queue 2: one renderer; delete every other HTML-drawing path; hand-placed buttons become actions.
11. **OPEN** Master queue 3: validation from the schema at save time.
12. **OPEN** Master queue 4 leftover: the SHARED block (settings + roles.js) written once, not into both js/core.js and backend/constants.gs.
13. **OPEN** Master queue 5: build on deploy (generated files not committed); then finder-tags hanging in work areas.
14. **OPEN** Master queue 7: one time model (Docket items, lessons, events, deadlines one kind); the .ics link for phone calendars; the "Add" kind question; the Docket's own fixed-time items as events.
15. **OPEN** Master queue 8 leftovers: kinds from data shape.
16. **OPEN** Master queue 9, remaining derivations not under PAUSED: Docket item place from kind; Docket groups from what items share; meal/exercise lines from the lists; food portions from daily targets; exercise progression from the last set; places' opening hours; picture sizes from screen + finger scale; reading minutes from word count.
17. **OPEN** 29 Nov first-principles leftovers: who-sees-what from relationships (parent, child, tutor), not a hand table; every setting's default from the role; school year from date of birth + the country's cut-off; "Make it a lesson" learner and payer from family links; dates/times/money in the person's country's format; siblings from shared parents; invoice name/address from the parent's record; tutor subjects from qualifications; currency/timezone/language per place and person.
18. **OPEN** One notification kind (email, phone, on-site) sent where the person chose; every email the site sends is the site card.
19. **OPEN** Gemini guide: one page on editing the Docket through the docket_inbox tab.
20. **OPEN** Reading tracks (steps of Prayer): morning Bible in a year, midday "Wisdom" (looping), evening Church and Desert Fathers, one chapter a reading.
21. **OPEN** Meta: one language (JavaScript only; Python tools rewritten or removed); standard formats (JSON Schema for kinds).
22. **OPEN** A tutor emails qualifications → Apps Script reads and OCRs them, matches against fixed lists, fills the profile; owner approves.
23. **OPEN** Racer roads: one map source and one road massager, any location.

## OWNER (one question each)
- Bible plan: by reading time, or chapters as now?
- One name per idea: session, lesson, job, booking — which one word?
- Form-field labels from field names would add captions where none show today: look and say yes or no?
- The owner's facts place: is the Ledger config tab the one private place you type facts?
- Venues: do clients see only an area (not the town)?
- Lecture transcript summariser: who uses it, where are transcripts kept, and is AI allowed for it?
- Room layout tool and 3D view (very low priority): still wanted?
- Every old tool back as admin-only cards: still wanted after the 29 Nov cuts?
- Drive tidy: the two denied moves, "family console saves", the old personal folder's trash, keep bible&theology shared? (structure proposed before any move)
- Private repo: still not for now?
- Owner-only facts: ICO number and insurer; business socials; a regular lesson's subject (for pricing); essay page numbers (4 Dec).
- English extracts withheld for copyright (Nov 2023 P1 Byatt, Nov 2022 P1 Hemingway): a printed copy available?
- Docket signals (iPhone Shortcuts: alarm, charger, NFC, car) and Siri phrases: which first, and is the Shortcut set up on the phone?
- Ideas at the end of the old queue: things that cycle with meals (water, tidy zone, walk): which, if any, become Docket lines?
- Ledger: delete backup_docket_inbox / backup_sessions_lessons_29nov once their jobs end?

## PAUSED (owner: learning content, library, questions, taxonomy)
- Concept web (docs/concept-web.md) and everything built on it: subject boundaries and names from its clusters; subject colours from the web; topic names; Find's tags generated from the sources; past-paper questions linked to concepts; any-language curriculum matching; any country's spec in → everything out (UK reader, ACARA, BNCC); THE ROOT (ISCED → governments → boards → worksheets as tags).
- @family library and generated questions: DfE spec trees → cards by board → generated questions; reading books KS1–2; library principle (generated only); science library → questions walk; one card per idea for KS2/KS3/A-Level, practicals and other subjects; one topic-card template; animations per concept card; history topics like the Tudors; QAA MSOR words upload; BNCC/ENEM/ACARA/VCE/NSW HSC topics; Statistics library; Edexcel GCSE Statistics.
- Questions content: marks from steps; reading level from words; question language from the child's; equipment from drawing; set length from concept; search words from content; grade boundaries from boards' data; level names from age (ISCED views); exam season dates.
- Papers and keys: papers from the manifest (data-private/paper-sources.json); typed-in science text; examiner reports; Corbettmaths 5-a-day finish; outside worksheets' corner letters; the 85 figure-less questions; keys for the ~9,200 unkeyed parts; misaligned mark schemes; essays distilled (more Q5 exemplars); marking signals; "this mark is wrong" answer bank; one question set / status set / mark result; wrong topic W-1CM-parallel-lines; one level ladder, paper types, 5-a-day as worksheet; one library shape by taxonomy.
- A-level maths, science, English (owner list 29 Nov).

## Done (struck through)
- ~~Pen button, no Flag~~ PR 726. ~~Question buttons 21 → 7, the one pen~~ 2021ef57. ~~Pen/finger rule~~ (hold = magnifier, move = ink).
- ~~Find general before specific; one fixed path; Find's pathway generated by four rules; two doors~~ 32346a78, 39628242.
- ~~Help button: no red, only stays pressed and sounds~~ js/help.js. ~~History shows only what was typed, or "(no answer)"~~ js/work-file.js.
- ~~Student profile shows staff forms~~ 74680ea7 (a child sees only child cards, by role).
- ~~One card, the tutor card and Daive leftovers~~ (`.tcard`, `.daive` gone). ~~The master decides what a card shows~~ kinds.json `cardFields`.
- ~~One answer sheet / one answer box; one keyboard; one attachment kind; Find kinds as one question; one answer format; one tag set; email cards; phrasebook~~ 22–24 Nov.
- ~~Policies generated from the rules~~ 3b771782; ~~booking without payments; policy wording approved~~ dd066fa9.
- ~~Tutor availability from Docket gaps; lesson lengths from the blocks~~ 8e663036. ~~Bank holidays by formula~~. ~~Per-tutor subject/level multipliers; travel fee £5 flat~~.
- ~~All colours from one rule~~ 6496820a. ~~Every label from its field's name (facets)~~; ~~sheet columns from the schema~~; ~~file map~~; ~~version from the code~~ b2af0fc8.
- ~~Docket: whole-day plan, Now/Next, private plain-text address, food/exercise rotation, Docket data changes, one time list base, assignments onto the Docket, Timetable tool deleted~~ 21–28 Nov.
- ~~Guest = everything, nothing saved~~. ~~Business profile as an account~~ 01bc9e2a.
- ~~Unifications: one schema; one codebase front+back (bar the SHARED block, item 12); build derives its own order~~ 30 Nov. ~~Ledger backup tabs~~ 69494337. ~~Old Ledger tabs; dead kinds~~ PR 680.
- ~~Drastic cuts 29 Nov: unused checks, finished jobs, history/notes, rulebook, e-ink, Videos~~ 7d593a91.
- ~~Backend deploy route (clasp)~~; ~~faster build~~ (superseded: no full build, `--fast`).
