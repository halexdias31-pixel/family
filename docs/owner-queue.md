# The queue

Triaged 30 Nov against the code and git log. Tags: **OPEN** (Claude does it from the principles, ships, tells the owner after: CLAUDE.md, 29 Nov), **OWNER** (needs a new fact or taste: the question is on the line). Done items are struck through with a note; items a later owner decision replaced are gone (photo marking, e-ink, rulebook, "ask first", the term-payment design, the per-tutor availability grid, the Find "narrows most" rule, hand checks as gates).


## Owner asked (log)
One line per owner request, in his words, dated; ticked [x] only when live, with its PR.
- [ ] 2 Dec: unpack the brute facts' words like SI base and derived units: axioms.json gains `base` (undefined words) and `words` (each derived word defined once in base and earlier words); every fact uses only those (tools/base-words.js in CI); `because:` may cite word:<word> (tools/because.js).
- [ ] 2 Dec: "A person picks their own way through to what they want; the site never picks for them, it only shows what follows from what they chose." Added to `should`; Next no longer re-asks wrong answers on wrap-around (js/shell.js); a person's own past answers stay on their cards.
- [ ] 2 Dec: no "More ›" anywhere. Root `should` gains "Every choice the site offers is a choice about the things themselves."; derived (should+persons): no More or paging; a row or card list longer than `notice.few` is grouped into at most that many runs by its own order, labelled first – last, each tap narrowing (js/shell.js runsOf_); tools/css-rules.js fails on any More/paging control.
- [x] 2 Dec: least work said as a fact: `should` gains "The site has each fact in one place only, the place where it is first known, and derives (that is, makes by marks a person can see and follow, not by a person doing it again and again) all that follows from the facts."; 124 broad `because: should (least work / once / derived …)` tags re-pointed to `word:derive`.
- [ ] 2 Dec: no <select> drop-downs: a choice among several is a chip row (tappable words, the chosen one underlined with ×), labels proper names never ids, an action only where it applies to the record's state; `should` reads "a person chooses something, or a fact changes, and the site shows what follows" (css-rules reveals() fails on <select>).
- [x] 2 Dec: sign-in is part of the one pathway again and no screen limits how many pills show. The name typed is a pill on the path, each PIN digit a pill after it, then the first menu's pills (js/sign.js signRow_). Fact refined: `persons` "notice only a few things at once" now goes on "so a person notices more things a few at a time, one after another" (noticing takes time): the site never hides a choice to fit a count, it orders each row by what its values share, then by name, and shows all. Why: the old consequence (cap at `notice.few`, groups of runs) read the fact as a limit on what is shown, when it limits only what is noticed at one moment. Removed: Find's row/card cap and runs (js/shell.js), the question threshold (js/view.js), the tag cap (js/shared-tags.js); check c:no-cap replaces c:few.
- [x] 2 Dec: no one-question-at-a-time stepping and no list/one toggle: the path narrows by pills and nothing is listed until it is narrowed all the way; at its end every card there shows together (js/shell.js paint; Next and List gone). Fact sharpened: `persons` gains "and knows the one thing they want by choosing, one after another, what it has with others, then sees at once all the things that have what they chose." Why: "one at a time" had been derived from "notice only a few at once"; the fact now says how a person finds a thing (narrowing by shared properties) and what follows at the end (all at once), so screens follow without patches.
- [x] 2 Dec: each word in one sense, refined (from PR #1204): sign-in's W_('name') is the noun, so `persons` now reads "Those whom the law says by name (that is, the word persons say for a person), or whom those persons say by name, look after a child." (was "whom the law names (that is, says which person), or whom those persons name"); `name` pinned to the noun sense L1300-S1 (pt "nome"). "follow" kept only as "what follows from": `should` "derives (that is, makes by marks a person can see, not by …)" and `no-ai` "only by marks a person can read," (both dropped "and follow"), pinned L1354-S3; `no-ai` "checks (that is, makes known if a thing is as it should be)" (was "sees if", a second sense of see). Pinned too: checks, covers, derives, divides, given, offers, reads, shows, stops, uses. Unpinned (no Wikidata sense fits): different, end, fingertip, keeper, site, steps, term; "see" (L185-S1) has no Portuguese link yet.
- [ ] 2 Dec: no disclosure/drop-down parts (▸ details on cards, expand-in-place, pop-ups, toggles, hover reveals): dynamism must go. Root `should` gains "The site changes what it shows in one way only: a person chooses something, or a fact changes, and the site shows what follows from that choice." Tapping a card chooses it (a chip, ×); its fields and acts show as ordinary lines; tools/css-rules.js fails on anything that opens in place.
- [ ] 2 Dec: term dates are the mainstream, most typical ones for each country a person is in; for England the date most local authorities publish per term boundary (axiom `term-dates`; tools/term-dates.js reads every English council page GOV.UK lists for school term dates in the build and takes the most common date per boundary; tdYear_ reads it).
- [ ] 2 Dec: the owner's night starts at 21:00 and ends at his first day division, 06:00 (axiom `owner-night`, settings.json ownerNight.starts; backend/nightly.gs ownerNight_).
- [ ] 2 Dec: no tutor rate cap; a rate is any positive amount of money (axiom `no-rate-cap`; limits.rateMax removed).
- [ ] 2 Dec: the site never uses AI; all marking is mechanical code, including long essays (accuracy can be refined later). Axiom `no-ai`; CI `tools/no-ai.js` fails on any AI/LLM API call; long answers marked by their mark scheme's levels and indicative points (js/mark-levels.js).
- [ ] 1 Dec: root texts replaced (approved): should holds one-sense words, who may be shown what about a person, and the keeper (answers for the site); world "These change"; persons defines adult, "in return for something else"; primitives drop adult, keeper, hold→keep; proper-names now from should. Habits as answers: each repeating Docket item asks "Did you …?" in the question answer area, saved as the person's own fact.
- [ ] 1 Dec: root facts reworded (approved): good "as the keeper of the site holds it"; world "Some things are made of matter"; persons drop "can know numbers"; noticing-time derived (world+persons); "The site uses each word in one sense only"; adult chooses, child within what carers allow; a thing belongs with the end it was made for; child age by the law where they are; languages, read best in own; keeper answers for the site; what a person makes is theirs, carers know only what looking after needs (data/settings/axioms.json, CLAUDE.md).
- [ ] 1 Dec: root facts restated (approved): should (more able to know, do and be what is good), world, number ("Numbers exist"), persons (body; notice few things, noticing takes time; law sets child age and carers; site keeper may know only what keeping needs; a person can agree to do things for another in exchange for something agreed); least-noticing, not-choose, proper-names, true-now derived from them (data/settings/axioms.json, CLAUDE.md).
- [ ] 1 Dec: one root of brute facts: should (foster growth of the whole person), world, number, persons; primitives and definitions with it; learn, lawful, pays, without worry, least work and world:* derived with `from`; premises en.sign/sc.matter/pr.peano point at persons/world/number; tools/because.js checks every tag reaches the root (data/settings/axioms.json, CLAUDE.md).
- [x] 1 Dec: only two layers: ONE axiom, "each child taught learns as much as possible" (depth over breadth), and base facts (people's own; the world's, named sources). Lawful, pays, without worry and least work derive from it; style too (colours, layout, type size) from the axiom + cited world facts, taste only where evidence ties; may differ from today's black theme. (data/settings/axioms.json, CLAUDE.md; root-4)
- [ ] 1 Dec: tear the front end down and make it all derived; fix at the root, not the ends of branches (docs/root-plan.md; root-1..).
- [ ] 30 Nov: the tutor profile from first principles: only the facts a family books by (subject, level, place, time, price, safety), in the booking form's order, each derived (quals, first lesson, venues and travel, Docket gaps, price rules, DBS date and references) with a words.json summary; adjectives, headline and typed years dropped (job profile-fields-30nov, backup first); children see no price (PR 941).
- [ ] 30 Nov (MAIN, autopilot): Find pathways and titles derived, not hand-made; told when layout and pathways are all good (site-walk green on leaf paths).
- [ ] 30 Nov (MAIN): hand-made past papers gone; all papers from the machine.
- [ ] 30 Nov (MAIN): teach Maths, English and Science at GCSE and below with any learner, fully derived.
- [ ] 30 Nov (MAIN): the Docket more derived and simpler; an automated week, so the owner doesn't have to think.
- [x] 30 Nov: reading plans are his own facts, not code: generic plans (source, unit, pace) on each person's own private record; his moved there by job reading-plans-30nov; no faith content in the Docket's code (tools/docket-private.js in CI).
- [ ] 30 Nov (MAIN): Library good, including diagrams.
- [ ] 30 Nov (MAIN): share a tutor's profile (and others'), and book clients in, end to end.
- [ ] 30 Nov: a name lives in one place; the code must make copies impossible, found automatically, never by hand.
- [ ] 30 Nov: no check or site test is manual; all run by code automatically (CI on every change, site-walk after deploy and nightly).
- [ ] 30 Nov: past papers board-agnostic: once Pearson and AQA work, OCR and WJEC come with no new code.
- [ ] 30 Nov: split kinds.json/style.css per area and run more parallel jobs; do whatever makes Claude faster (running rule).
- [x] 30 Nov: Claude may look at the site: tools/site-walk.js walks it headless as each role after a deploy and reports failures (report-only).
- [x] 30 Nov: the circle top-right goes; settings are reached through your own account. (PR 862)
- [x] 30 Nov: "@family." goes; the logo sits above Find. (PR 862)
- [x] 30 Nov: the Docket lives inside your account. (PR 862)
- [x] 30 Nov: SONGS (PR 882; the seed by job songs-seed-30nov) (queued after T4, not before): his record of songs; base facts title, artist, his lists (many per song), downloaded tick; album, year, length, featured artists, cover from the iTunes Search API at view time by a track id stored on add; kind `song`, owner-only, in his account; add = type "title artist", pick the match, pick lists. Seed: Closer, The Chainsmokers ft. Halsey (white girl party songs).
- [x] 30 Nov: every Find chip is name + ×: tapping your @handle opens your account, its × signs you out. (PR 864)
- [x] 30 Nov: Claude may improve tools/site-walk.js (detectors, roles, paths, speed) whenever it helps a job, without asking; it stays report-only.
- [ ] 30 Nov: settings purge: a card stays only if it is a fact about you you can change, or a derived fact you act on.
- [ ] 30 Nov: Your roles shows the stored roles; client is derived.
- [ ] 30 Nov: the Reading aloud card goes.
- [x] 30 Nov: the availability grid and its column go (availability from Docket gaps). (PR 874; column backed up and removed by job people-availability-30nov)
- [ ] 30 Nov: New partner goes.
- [x] 30 Nov: one Notes card (library cards, notepad). (PR 871)
- [x] 30 Nov: Prayer is now Spirit (Ledger title; no code keys on the word).
- [x] 30 Nov: Docket lines static, everything shown, no folds (Docket: PR this; elsewhere as met).
- [x] 30 Nov: a glass of water in the meal group (Ledger).
- [x] 30 Nov: no "Name" field repeating a list row's title. (PR 874)
- [ ] 30 Nov: no duplicate cards.
- [ ] 30 Nov: no empty or Coming-soon cards.
- [ ] 30 Nov: Progress lines say their subject.
- [x] 30 Nov: PINs stored hashed. (PR 869)
- [x] 30 Nov: a lesson's venue and an online place's name are references worked out when shown; receipt lines name a person by id; an unmatched event name is noted, never guessed. (backend PR)
- [x] 30 Nov: one fact, one cell by design: kinds.json types reference fields (ledger.refs) and the one write path refuses a non-id there or a copy of a person's name anywhere but typed text. (backend PR; the backstop scan is the safety-and-CI job's)
- [x] 30 Nov: a person's name lives in one place: links, receipts, the events log and session rows keep the id; the name is worked out when read. (backend PR)
- [x] 30 Nov: the 30 Nov Monday lesson the tutor cancelled stays on the paid invoice, is not taught (no tutor pay), and the family's 2h40 credit is recorded on the lesson. (backend PR)
- [x] 30 Nov: nothing manual: the PIN backup drops itself at each person's sign-in; the reset PIN held hashed, fresh each time; one-off jobs run after each deploy and every 5 minutes, never waiting for an admin; a backup goes once its job finished and a re-run did nothing. (backend PR)
- [ ] 30 Nov: question ids immutable, generated words computed, a tenth kept check (check: PR 852).
- [ ] 30 Nov: a site-wide sweep of ids and facts stored twice.
- [x] 30 Nov: diagrams, pictures, timings and the pad derived from base facts (PRs 844, 845, 849).
- [ ] 30 Nov: country to papers, mechanical (L11); the hand-collected papers deleted once reproduced.
- [ ] 30 Nov: portions from my own hand (awaiting his yes).
- [ ] 30 Nov: exercise shows no sets.
- [ ] 30 Nov: one line style on the whole site (the solid thin rule); no dotted or dashed lines (maths figures keep theirs).
- [ ] 30 Nov: a question whose words are not in the Ledger is not listed (no "Coming soon" question).
- [ ] 30 Nov: the Ledger `option` rows (subjects, boroughs, grades, levels, exam boards, day/time slots) derived from their real sources, the typed rows deleted (backup first, every reader checked); venues stop hot-linking photos and derive what can be derived.
- [x] 30 Nov: Find never offers a chip that leads to nothing ("none has a page" was two functions with one name; PR 882); site-walk fails on it, on the live public payload.
- [ ] 30 Nov: past papers as machinery (country → specs → boards → paper and mark-scheme discovery → repeatable parser → questions with the existing ids); England is its test; no hand-typed or hand-fixed question content (L11).
- [ ] 30 Nov: kill everything hand-built, after L5 (L12): question→topic (question-ideas.json) from what each question tests; curriculum files from the DfE/Ofqual sources; mark keys from official mark schemes by machine; marker special cases as general rules; diagrams from the question where possible; concept-web premises derived; reading tracks ordered from the books' chapters.
- [x] 2 Dec: lessons bookable any hour of the day (24 hours; the 09:00-20:00 window goes). Done: AVAIL_HOURS is the day's 24 hours (backend/constants.gs).
- [ ] 2 Dec: no limits on photos, jobs, library cards, favourite links, submissions or answers per post, answer text; a bound only where the world forces one, cited (a Sheets cell's 50,000 characters, limits.cellMax). Done: library cards, favourite links, per-post counts, answer text (= cellMax). Photos and jobs done too: each is one cell (`photos`, `jobs`), no numbered columns left (checked 2 Dec). Open: qualifications, still numbered fields qual_1..20 (backend/constants.gs QUAL_MAX).
- [x] 2 Dec (refinement, each word in one sense only): fact words pinned to Wikidata senses whose gloss fits: site = website (L1127-S1), keeper = webmaster (L330377-S1). Reworded with pinned base words: base `end` became `goal` (L4097-S3, "desired result or outcome"; `should` and `persons` say "for a goal"); `persons` drops `fingertip` ("The part of the body a person touches with covers a certain area") and `different` ("not the same as what is around it"; "languages, not all the same one"); `should` drops `steps` ("makes only the things it needs, and has a person do only the things it needs"); `term-dates` drops `term` ("each part of a year in which children are taught"). Meaning unchanged. Open: `see` (L185-S1) has no Portuguese link on Wikidata, so it shows in English in pt until Wikidata gains one.

## OPEN, in order (children's experience first)
1. ~~Essays say "marked by your tutor"~~ DONE PR 828.
2. **OPEN** Drawing pad friction at phone size (line tool, magnifier hit area, snapping): find the real cause in the one pad engine.
3. ~~One history card~~ already done (4g: kinds.json `acct:progress`, one Progress card).
3a. **OPEN** "Lesson" is the one name everywhere (owner, 30 Nov): session/job/booking become lesson in words, code names and kinds; data moves with a backup and a no-op re-run; the four families' live lessons keep working. 30 Nov: user words done (PR 831); site payment removed (PR 833). The `booking` kind (jobs tab) still holds live waiting-list seats, so it is renamed or folded with the one time model (14, HELD), not before; `session` after the sessions→lessons job runs.
4. **PARKED** (30 Nov, until the owner sees a problem with them) One form engine: settings already draw through formOf_ (formGroupsOf_); left: the repeating shelves (qualifications, jobs, photos) in js/me-shelves.js.
5. ~~Find and people~~ done: Find greets by handle; booking asks no "Who is this for?" (word deleted 30 Nov); Staff with roles inside; Add a person is an Admin setting.
6. ~~Marker fixes~~ done earlier: a not stays in its clause ("No, because…", queue 4d), a real word is not a typo (4i), word order and standard form (21 Nov). New marking traps come from the owner.
7. ~~One loading / nothing here / something broke; one date format~~ 30 Nov: the Docket and its readings wait on the one loader (loading_), "Nothing yet" folded into "Nothing here yet"; dates already go through fmtDate_ only.
8. ~~One way to open~~ done: openStep_ (js/shell-click.js) is the one step for sheets, in-place edits and folds (foldStep_), one Back.
9. **OPEN** 29 Nov master queue 1: single back-end handler, one generic save/delete/read from schema + relationships.
10. ~~One renderer~~ DONE PRs 806–810.
11. ~~Validation from the schema at save time~~ DONE PRs 811–812.
12. **OPEN** Master queue 4 leftover: the SHARED block (settings + roles.js) written once, not into both js/core.js and backend/constants.gs. Depends on 13 (build on deploy).
13. ~~finder-tags hanging~~ DONE PR 817. Build on deploy is OWNER (below).
14. **HELD** (until the owner opens the site as admin) Master queue 7: one time model (Docket items, lessons, events, deadlines one kind); the .ics link for phone calendars; the "Add" kind question; the Docket's own fixed-time items as events.
15. ~~Kinds from data shape~~ folded into 21 (30 Nov): a kind is its declared fields; their JSON Schema is generated.
16. **OPEN** Master queue 9, remaining derivations outside learning content: Docket item place from kind; Docket groups from what items share; meal/exercise lines from the lists; food portions (L1d, held); places' opening hours; picture sizes from screen + finger scale; reading minutes from word count.
17. ~~Who-sees-what and the 29 Nov derivations~~ done 29 Nov: kinds.json `audience` (4ba6b97d), role defaults (9dd91467), school year from birth date (ea843b00), learner from family links (lessonShape_), money by currency and locale (9be75a04), siblings (c8e1b994), invoice from the payer (5e930f17), tutor subjects from qualifications (29ae62ba). Time zone stays one site setting until a second country.
18. ~~One notification kind; emails as the site card~~ done: every email and push goes through deliver_ (backend/people.gs: kind, prefs, quota, channel), emails drawn by emailOf_ (PR 698). An on-site channel would be a new feature: not added.
19. ~~Gemini guide~~ done: docs/gemini-docket.md.
20. ~~Reading tracks~~ done: data/tracks.json, read on the Prayer line (dkReading_); by chapters (owner, 30 Nov).
21. ~~One language; JSON Schema for kinds~~ done 30 Nov: Python tools removed (PR 838); data/settings/kinds.schema.json generated from kinds.json by tools/kinds-schema.js (kinds.json stays the one source; itemField_ checks saves against the same declarations).

Owner answered 30 Nov: bare boxes stay bare (no captions from field names); the Ledger config tab is the one place for the owner's facts; one name is "lesson"; the Bible plan stays by chapters; the signed-out booking request box goes (a guest signs in to book).

## OWNER (one question each)
- 11+ exam date (3 Dec): no single public date exists for the site's area (London): each borough or consortium sets its own (Bexley council: 2–10 Sep 2026; Sutton SET: 15 Sep 2026; London 11+ Consortium, independent: 27 Nov–3 Dec 2026). Which boroughs or schools should the site follow? Until then settings.json calendar.exams holds no 11+ date (no guessed one).
- Travel times: how many days ahead the travel-time lookup looks (now 15, an owner-chosen fortnight; backend/post-booking.gs)?
- Booking status words: are a place's four states Waiting, Agreed, Paying, Booked (backend/constants.gs OPTION_DEFAULTS.participant_status)?
- Booking action words: are the choices Request, Accept, Decline, Withdraw, Pay (OPTION_DEFAULTS.action)?
- Focus words: what a tutor teaches or a venue suits, now Academic, Sporty, Other (OPTION_DEFAULTS.focus)?
- Qualification emails read by Apps Script (Gmail + Drive OCR, owner approves): a new feature needing Gmail/Drive permissions; still wanted?
- Build on deploy: change the GitHub Pages setting to deploy from a workflow (generated files no longer committed)?
- Venues: do clients see only an area (not the town)?
- Every old tool back as admin-only cards: still wanted after the 29 Nov cuts?
- Drive tidy: the two denied moves, "family console saves", the old personal folder's trash, keep bible&theology shared? (structure proposed before any move)
- Private repo: still not for now?
- Owner-only facts: ICO number and insurer; business socials; essay page numbers (4 Dec).
- Docket signals (iPhone Shortcuts: alarm, charger, NFC, car) and Siri phrases: which first, and is the Shortcut set up on the phone?
- Ideas at the end of the old queue: things that cycle with meals (water, tidy zone, walk): which, if any, become Docket lines?
- ~~Tutor rate cap: the most an hour may be?~~ Answered 2 Dec: no cap; any positive amount (axiom `no-rate-cap`).
- ~~New site version: swap in unasked, or an Update button?~~ Rule applied (2 Dec): which version runs is the site's, not the person's choice, so it swaps itself in, never while an answer box has unsent input (index.html versionCheck_ `unsent`; root-plan cycle 2).
- Note length: how long a kept note or error may be (now 300 characters; settings.json limits.needs.noteMax)?
- ~~Booking hours (2 Dec): which hours may a lesson start (now 09:00-20:00; settings.json `hours`, no source)? And the per-person caps with no source: photos 8, jobs 6, library cards 5, favourite links 10, submissions per post 25, answer text 20000 characters: each your choice, or none?~~ Answered 2 Dec: any hour (24); no caps (photos and jobs still to move to one cell).
- Ledger: delete backup_docket_inbox / backup_sessions_lessons_29nov once their jobs end?

## FIRST (owner, 30 Nov, after PR 850 broke Maths)
S1. **OPEN** Generated-question ids from immutable facts only (template id + index within the template), never ranges, wording or position; every existing id reproduced before it ships.
S2. **DONE (PR 857)** A generated question's words computed from its template when shown, not stored in the library; stored words only for imported questions.
S3. **OPEN** Tenth kept check `answers-attached`: every saved answer still points at an existing question; run whenever questions change.
S4. **OPEN** Sweep: (a) every id/key (questions, library, answers, lessons, places, Docket items, people, files) and what it is derived from; one that depends on a mutable fact is re-derived from immutable ones, existing ids kept (old maps to same); (b) every fact stored twice, one source each (tools/derive.js's report first). Inventory first, then small PRs.
S5. **DONE (backend PR)** (owner, 30 Nov) An import never blocks the site: it runs in the background trigger in small chunks, releasing the write lock between rows; reads never wait on it.

## THEN (owner, 30 Nov, raised before)
T1. **DONE (PR 862)** Delete the top-right avatar circle; settings are reached through your own account in Find (the @handle answer), inside it. Check nothing else was only reachable through the circle.
T2. **DONE (PR 862)** Delete the "@family." wordmark top-left; the site's existing logo sits above Find, sized from the scale. The "Reconnecting…" pill keeps a place where nothing else is drawn.
T3. **DONE (PR 862, food/exercise lists not yet moved under the Docket)** (owner, 30 Nov) The Docket is the person's: it lives inside your own account (your @handle in Find), not a front door; Find is one door. Every viewer's account shows their own Docket (children and parents: their lessons). Food and exercise lists sit under the Docket, not as settings cards.
T4. **OPEN** (owner, 30 Nov) Settings purge by rule: a card stays only if it is a stored fact about the person they can change, or a derived fact about them they act on (empty, Coming-soon, duplicate, undecided and Docket-owned cards go; Y1-Y8 fold in). Report a before->after list; run the ten kept checks.
   T4 owner decisions (30 Nov): Your roles shows the stored roles (admin, tutor/staff, student); "client" derived from family links/payer, not stored; Reading aloud card deleted (default voice stays); the availability grid and the stored `availability` column deleted (availability is Docket gaps), migrated safely once nothing reads it; "New partner" found, reported, deleted; one Notes card in your account (library-card rows and Notepad items are its notes).

## NEXT (owner's admin You screen, 30 Nov), after S1-S4
Y1. **OPEN** A list-row card (foods, exercises) shows no field equal to its title (site-wide rule).
Y2. **OPEN** One card per idea on a screen: two Notifications, two Where you teach, Signed in + Signing in.
Y3. **OPEN** An empty card is not drawn; Your roles reads the person's role field (one source); Sessions is the lesson rename.
Y4. **OPEN** "Coming soon" placeholder cards (Roadmap, Work experience): remove or derive.
Y5. **OPEN** Progress: every "Not started N papers" line labelled from its data (subject).
Y6. **OPEN** The undecided "Rename every username" admin tool removed until decided.
Y7. **OPEN** "Picture: Your photo is your picture." cut.
Y8. **OPEN** "Your manager" options are the admin roster derived from roles, not a hand list (check).
Y9. **DONE (backend PR; migration pins-hashed-30nov runs itself; the plain backup drops itself per person at sign-in, the backup whole once empty)** SECURITY: sign-in PINs stored as a salted hash, not digits (booking.gs PIN compare); a migration hashes the existing ones (re-run a no-op, nobody locked out); PIN and kept checks run.

## OPEN, learning content (owner unpaused 30 Nov: "Unpause anything"), children first
What one student (practice questions) and the student (maths, English, sciences, past papers, library) meet this week comes first; the larger web/taxonomy work after.
L1. ~~Science library → questions walk~~ 30 Nov: the 22 required-practical chapters had no board/spec/spec_ref, so their cards led nowhere; now tagged to their AQA points (each opens 1–45 parts); "Infrared radiation" topic was "Electromagnetic Waves", a name no AQA section has: now "Waves". GCSE theory chapters already walk (298/311); KS2/KS3/A-level have no tagged questions yet (L7–L9).
L1a. **OPEN** (owner, 30 Nov) Drawing pad and question cards: no arbitrary numbers. Every constant in js/find-pad.js, js/find-loupe.js and the question-card code (snap radii, hold time, loupe size and offset, card sizes) derives from the base facts (--finger, --base, --ratio, --legible) or goes.
L1e. **OPEN** (owner approved, 30 Nov) Pictures, no arbitrary numbers: one upload shrink (now 5 places, 5 sets of numbers: working, submit-suggest, messages, receipt, me-fields) with one rule: long edge = the largest size the screen ever shows it (--pic-w x 2 device px), one quality; the on-screen sizes (--pic-s/-l/-h/-w) as few as the jobs need, each derived; --crop-y 22% derived or centred; one aspect, the picture's own (not 9/16 vs 4/5); venue photos not hot-linked from outside sites. 30 Nov: one shrink (picShrink_, 2 x --pic-w), crop centred, dead feed aspects gone, row picture = --tap, face = --pic-h; venue photos copied to Drive by the one-off job venue-photos-in-30nov (backup tab first).
L1f. **OPEN** (owner, 30 Nov) Diagrams: every diagram (imported and generated, at import/generation time, not by hand) to one coordinate unit, one stroke from the site's thin line, one text size from --legible, one emphasis weight; one diagram animation from the timing ladder. Now: 38 stroke widths, 54 SVG font sizes, 162 viewBoxes across data/. 30 Nov: tools/lib/fig-norm.js gives every figure, when it is generated (qgen-draw) or imported (content.js figures), one line (1px at --pic-w), one emphasis (2 lines), one text size (--legible at the narrowest pane), one bold; coordinates stay (drawn keys and saved answers are in them). The 5,167 stored figures normalised and sent as a library import (owner taps Import library updates).
L1g. ~~Generated number ranges from the level~~ 30 Nov: a question's numbers (words and key) stay within its level's `gen.largest` (KS1 100, KS2 10,000,000; KS3/GCSE unbounded), redrawn from the same seed; a question whose wording changes is a new question (id = template version + numbers): 113 KS1/KS2 questions retired with their words kept, 113 new ids; answers-attached clean.
L1h. ~~E-ink leftovers~~ 30 Nov: data/eink-fonts.json, data/eink-verses.json, tools/docket-screen/ and the Docket address's do=list (the screen's only reader) deleted.
L1b. ~~Delete racer roads, room layout tool, lecture summariser~~ 30 Nov: none of the three is left in js, backend, css or kinds (nothing to delete).
L1c. **OPEN** (owner, 30 Nov) Exercise lines show no sets or reps. 30 Nov: no code draws sets or reps (an exercise row is name, group, place, kit; the line shows the name alone); if a line shows them they are in the Ledger exercise tab's names, to be cut there.
L1d. **HELD** (owner to confirm) Meal portions from the owner's own hand as the unit (palm protein, fist carbs/veg, cupped hand fruit, thumb fats), not NHS figures.
L2. **OPEN** Outside worksheets' fidelity. 30 Nov: corner letters are mended at import (tools/lib/vertex-labels.js); of 5,167 figures, 10 still name a letter not drawn, 7 rightly (the child's point to find, or given by coordinates); a figure is withheld by rule, not by hand (tools/lib/vertex-labels.js `lacks`, read by tools/validate-questions.js): a corner letter its words name, not the child's to place and not placed by the words themselves ("M is the point on DA such that", "B has coordinates", the one undrawn corner of a named rectangle) — today 1MA1 1711-2H-12 S and AQA 7408 2406-2 Q6.2–6.4 PQ; the hand `active` edits undone. Figure-less questions by rule too: words pointing at a diagram, grid, graph, picture or table that no part of the question carries are withheld (none today).
L3. ~~Wrong topic tags~~ 30 Nov: W-1CM-parallel-lines was already retagged (Parallel & Perpendicular Lines → equation of a line); the 1CM/CBM sweep found 8 sheets with no idea and CBM parallel/perpendicular lines on "Angles": 233 parts now point at their idea (data/settings/question-ideas.json, the one table).
L4. **OPEN** Marking coverage: keys for the ~9,200 unkeyed parts; misaligned mark schemes; marks from steps; "this mark is wrong" answer bank; marking signals; essays distilled (more Q5 exemplars).
L5. **OPEN** Past papers: papers from the manifest (data-private/paper-sources.json); typed-in science text; examiner reports; Corbettmaths 5-a-day finish (5-a-day as worksheet); one question set / status set / mark result. English extracts with no source copy stay withheld (owner, 30 Nov).
L6. **OPEN** Questions content derived: reading level from words; question language from the child's; equipment from drawing; set length from concept; search words from content; grade boundaries from boards' data; exam season dates.
L7. **OPEN** Library: library principle (generated only); one topic-card template; one card per idea for KS2/KS3/A-Level, practicals and other subjects; reading books KS1–2; history topics like the Tudors; animations per concept card; Statistics library; Edexcel GCSE Statistics; QAA MSOR words upload.
L8. **OPEN** A-level maths, science, English (owner list 29 Nov).
L9. **OPEN** Taxonomy and level ladders: one level ladder, paper types; level names from age (ISCED views); one library shape by taxonomy; DfE spec trees → cards by board → generated questions; BNCC/ENEM/ACARA/VCE/NSW HSC topics.
L10. **OPEN** Concept web (docs/concept-web.md) and everything built on it: subject boundaries and names from its clusters; subject colours from the web; topic names; Find's tags generated from the sources; past-paper questions linked to concepts; any-language curriculum matching; any country's spec in → everything out (UK reader, ACARA, BNCC); THE ROOT (ISCED → governments → boards → worksheets as tags).
L12. **OPEN** (owner, 30 Nov, after L5) Nothing hand-built: question→topic mapping (question-ideas.json) derived from what each question tests; curriculum files fetched/derived from DfE/Ofqual sources, not typed; mark keys from official mark schemes by machine; marker special cases replaced by general rules; diagrams generated from the question where possible; concept-web starting premises derived; reading tracks ordered from the books' chapters.
L11. **OPEN** (owner, 30 Nov; stages 1–3 built 30 Nov: tools/country-papers.js from data/settings/countries.json → data/settings/curriculum/england/chain.json: 80 DfE subject documents by the gov.uk API, 374 Ofqual qualifications offered in England from 4 boards, AQA's papers and mark schemes from its own pages by file-name grammar: of the 1,237 hand-listed AQA files 1,233 found at the same address, 4 at a second upload of the same paper, 0 missing. OCR as data only (one shared listing grammar: named groups, a series heading), 4,549 files; all 166 OCR papers that have questions found on its own pages. Pearson: its listing is served only through its site-search service, which this machine may not call (refused 30 Nov), so Pearson waits on the owner allowing that or on another public page. WJEC/Eduqas: listing is script-built, not yet read. Then the parser.) Country → papers, mechanical: adding a country is the one base fact; everything else derives: its government's specs (England: DfE subject content / Ofqual), the boards whose accredited specs satisfy them (Ofqual register), each board's published past papers and mark schemes (found from the boards' own listing pages, not a hand-kept link list), and questions made from each paper by a repeatable parser, never hand-typed. data-private/paper-sources.json becomes that pipeline's output, not a source. L5 is built as L11's first case (England), not a one-off. When it runs, the hand-collected past-paper data is deleted (owner, 30 Nov), but only once (1) the pipeline reproduces every current paper and question (count and diff) and (2) every question keeps its current ID, derived by the same rule the current IDs follow, so saved answers keyed by question ID stay attached.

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
