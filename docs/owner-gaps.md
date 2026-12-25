# Owner-document gap audit (25 Dec)

How the live site and `main` (e603c5c65) measure against `data/settings/owner.json`: `model`, the site-facing parts of `how`, and every `decisions` section. Each rule is checked in code (grep, file:line) and, where it shows on screen, in headless Chromium at iPhone 13 on atfamily.co.uk, signed out.

**Statuses:** DONE · PARTIAL (what's missing) · NOT BUILT · CONFLICT (the code or a check enforces something the document has replaced) · IN PROGRESS (another job is on it now) · NOT CHECKABLE (backend-only, signed-in-only, or a direction with nothing to test yet).
**Owner-area** is the suggested home for a fix: importer · marking · Finder-UI · backend · learning web · workflow.
**Walk** means the live walk on 25 Dec. W1–W10 are the steps listed at the end.

## Summary

| Status | Count |
|---|---|
| DONE | 53 |
| PARTIAL | 49 |
| NOT BUILT | 13 |
| CONFLICT | 7 |
| IN PROGRESS | 7 |
| NOT CHECKABLE | 36 |
| **Rows audited** (Content 12–14 and the how-process rules share rows) | **165** |

### The 15 gaps the owner is most likely to hit (most likely first)

1. **The site reopens where you left off.** Loading `atfamily.co.uk/` after visiting `#type=Task&subject=Maths` lands on that same Maths step (W9). The rule is that the home screen always shows the first Finder step (Finder 2, 24 Dec). CONFLICT · Finder-UI.
2. **Mark scheme tag shows the question's stem, not the scheme.** Tapping Mark scheme on Edexcel 2017 P1 Q11d(i) opened the shared "It is decided that the model…" text again (W6). Questions 14 and 7. PARTIAL (broken) · marking/importer.
3. **The shared stem is repeated on every part.** The text under 11d is copied into the (i) and (ii) cards. There is no stem card of its own with no box and no marks (Questions 29). NOT BUILT · importer.
4. **There is still an "Info cards" step.** Task › Maths offers Info cards | Inserts | Practicals | Questions (W3). The rule says an idea's info card sits first among its own questions, with no separate step (Finder 6). `tools/checks/info-cards.js:7` and `tools/checks/finder-info.js` enforce the old step. CONFLICT · Finder-UI/learning web.
5. **Marking runs on the phone, not the server.** `js/mark-levels.js` and `js/shared-marking.js` mark on the client, and `js/learn.js:540` sends the finished verdict to the backend (Questions 9). NOT BUILT · marking/backend.
6. **Subject list is curriculum names, with duplicates.** Task's first step lists 60 register subjects, including both "Maths" and "Mathematics" and "English" beside "English Language" (W2). Subjects should emerge from the web, none hand-set and no duplicate source (Content 6, model m1). PARTIAL · learning web/importer.
7. **Qualifications are split into parts.** A tutor card shows "A-Level", "B", "Edexcel", "2026" as separate tags (W8). The rule is one tag per qualification ("Maths A-Level B"), with board and year shown on a tap (People 2, 24 Dec). CONFLICT · Finder-UI.
8. **Info cards are hand-written curriculum text.** Maths info cards read "Compound measure…", "Capacity…" (W10). The rule is web-derived cards with derived names and no curriculum words (Content 5, 8). PARTIAL · learning web.
9. **The site language can be chosen in settings.** `js/shared-country.js:4-6` reads a person's chosen `language` and a guest's pick before `navigator.languages`. The rule is the phone's setting only, with no choice for anyone (Languages 3, 25 Dec). CONFLICT · Finder-UI.
10. **Drawable shows on questions with no grid.** Q11d(i), plain algebra, has a Drawable tag (W5). Drawing belongs only where the question has a grid or diagram, which is then the answering space (Questions 8, Diagrams 3). PARTIAL · marking/Finder-UI.
11. **The question number is not on the card.** The card shows only "i". The "11", "d", "i" tags are missing (Cards 12, "not yet so in the code"). PARTIAL · Finder-UI.
12. **Follow-through, show-that steps and 2-dp rounding are not marked as the scheme says.** No `ft` handling was found in the marker (`grep ft js/mark-*.js` only hits unrelated code). Show-that is not marked step by step (Questions 20–22). NOT BUILT · marking.
13. **No stem card and no line quoting for English extracts** (Questions 30). NOT BUILT · importer.
14. **No ruler-protractor tool and no shape tidying.** `js/mark-draw.js` has a ruler measure but no protractor in degrees, and strokes are not tidied into lines, circles or waves (Diagrams 5, 6). NOT BUILT · marking/Finder-UI.
15. **Black and white only.** Cards draw on a dark-grey fill with grey edges, not pure black (W5 screenshot). Tag edges measure 1px, not 1.5px (W1 computed style; Cards 7, 10). PARTIAL · Finder-UI.

These jobs were already running while this audit was made, so their items are marked IN PROGRESS rather than counted as gaps above:
- the importer and diagram redraw
- missing paper words
- algebra marking
- signed-in UI: qualification tags, A–Z topic order, done items and repeats, the new-task card

Gap 7 overlaps the qualification-tags job.

---

## Model

| # | Rule (brief) | Status | Evidence / what's missing | Area |
|---|---|---|---|---|
| m0 | A web app for students and families, open to anyone | DONE | W1: opens on the Finder, no sign-in wall | — |
| m1 | No duplicated source, nothing hand-written; everything derived | PARTIAL | The "Maths" and "Mathematics" subjects are duplicates (W2). Info cards are hand-written (W10). The sign-in card has a hand-written instruction sentence (W8) | learning web |
| m2 | Everything is a task; any detail on any task | PARTIAL | Kinds still exist (Task / Person step, `tools/kind-props.js`). The fold is still under way | backend |
| m3 | The Finder is the only way in; one card; one save | DONE | W1–W5. `js/view.js` draws the card. `js/sign.js:23` newTask_ goes through the one save | — |
| m4 | Done is a mark, given by answering through the one pill | DONE | W5/W7: "0"/"1" · "of 1" after Enter | — |
| m5 | What anyone sees comes from sharing; no roles | PARTIAL | `tools/checks/per-task.js` exists, but `js/me-roles.js` still exists | backend |
| m6 | Two sources, one presenter, one marker | PARTIAL | One card, yes. The marker is split between client (`js/mark-*.js`) and backend. The web does not yet derive most content | learning web |
| m7 | Correctness first; ready means walked | PARTIAL | `site-walk.yml` exists, but gaps 1–3 were reached in a 5-minute walk | workflow |

## How (parts that affect the site)

| Rule | Status | Evidence | Area |
|---|---|---|---|
| Ready means walked: walk at phone width before calling done | PARTIAL | `.github/workflows/site-walk.yml` walks the site, but it missed gaps 1–4 | workflow |
| Hard rules (never a wrong score, data safety) | PARTIAL | A wrong score was not seen. The Mark scheme tag shows the wrong content (gap 2) | marking |
| Refactor always / clutter goes | NOT CHECKABLE | Process rule | workflow |
| Never stop, when to ask, agents and pace, capture | NOT CHECKABLE | Process rules | workflow |

## Model and tasks

| # | Rule | Status | Evidence / missing | Area |
|---|---|---|---|---|
| 0 | All tasks equal; behaviour follows details; no tasks in tasks | PARTIAL | The first step is still the kind (Task / Person) | backend |
| 1 | Kinds fold into one task shape | PARTIAL | `tools/kind-props.js` exists, `tools/kind-ratchet.json` counts down; not finished | backend |
| 2 | Learning kinds become tasks with `activity`; no Learn door | PARTIAL | Live: Task › subject › activity (W3). The lib_* tabs move is not verified | backend |
| 3 | Tutor and venue fold into person | PARTIAL | Live: tutors sit under Person (W8). The venue fold was not verified | backend |
| 4 | Any detail; core fields; Made by shown | PARTIAL | Made by shows on questions ("Edexcel" is a path step). Not checked on personal tasks | NOT CHECKABLE signed-out |
| 5 | One `when` plus `deadline`; device time zone | DONE | `js/shared-time.js`, `tools/checks/task-deadline.js` | — |
| 6 | Length blocks Docket time; overlap warning; place is a person card | NOT CHECKABLE | `tools/checks/task-book.js` exists; signed-in only | — |
| 7 | One repeat rule: start plus interval, `end` | DONE | `js/shared-time.js:77-109` (repeatAt_) | — |
| 8 | No parts of the day | DONE | `js/shared-time.js:118` counts meals by occurrence | — |
| 9 | Files and media in the owner's Drive | NOT CHECKABLE | Backend | — |
| 10 | Links are a detail and a tap-to-open tag | NOT CHECKABLE | Signed-in data | — |
| 11 | Titles never repeat a detail | NOT CHECKABLE | Needs signed-in film rows | — |
| 12 | Names as the source wrote them | DONE | W2 subjects are as written (the duplicates are a separate rule) | — |
| 13 | Kept forever; no Delete; deleted never shown | DONE | `tools/checks/past-stays.js`, `kept-forever.js`; no Delete tag seen | — |
| 14 | Settings are tasks; claude_notes into the store | PARTIAL | `data/settings/*.json` still hold prices and similar | backend |
| 15 | Repeats reset at midnight, person's time | IN PROGRESS | Done/repeats job. `js/shared-time.js` anchors at 00:00 | Finder-UI |

## Docket

| # | Rule | Status | Evidence / missing | Area |
|---|---|---|---|---|
| 0 | Docket is a name; Made by me / Shared with me | NOT CHECKABLE | Signed-in only | — |
| 1 | Flat list by due time; overdue first; undated last | DONE | `tools/checks/overdue-stays.js`, `birthday.js` | — |
| 2 | Done one-offs leave at day end; Done filter finds them | IN PROGRESS | Done/repeats job. `overdue-stays.js:3` still says "never dropped" (wording to update) | Finder-UI |
| 3 | No calendar, no Google Tasks/Keep, no AI assistant | DONE | Not found in js/ | — |
| 4 | Private Google Doc "My tasks" for Gemini | DONE (code) | `backend/docket-doc.gs` | — |
| 5 | Siri: one shortcut, per-person address | NOT CHECKABLE | Signed-in; `backend/post-account.gs` | — |

## Finder

| # | Rule | Status | Evidence / missing | Area |
|---|---|---|---|---|
| 0 | Finder only; no search, no saved paths | DONE | W1–W4: no search box | — |
| 1 | Steps derived, general to specific | PARTIAL | Kind → subject → activity → board → year → exam → set → topic → marks (W4). The order looks derived, but subject comes before activity, against "fewer groups first" | Finder-UI |
| 2 | Home screen is always the first step | **CONFLICT** | W9: `/` reopens the last path. "left off" logic is still in `js/shell.js` and `tools/checks/one-body.js` / `question-cards.js` | Finder-UI |
| 3 | Natural order; Does not matter first | DONE | W1, W2 (alphabetical, DNM first) | — |
| 4 | DNM on every step; one-choice skip; Any tag; marks step must be answered | DONE | W3 "Any subject" tag; W4 marks step required before cards | — |
| 5 | Topics nest as the web nests | PARTIAL | Live topics are curriculum topics ("Solving Quadratics"), not the web | learning web |
| 6 | Info card first among its idea's items; no info/questions step | **CONFLICT** | W3 offers an "Info cards" step. `tools/checks/info-cards.js:7`, `finder-info.js` enforce it | Finder-UI |
| 7 | Step names from field names; no hand labels | PARTIAL | The "of 1" marks step and "Info cards" are activity words. `tools/checks/step-names.js` exists | Finder-UI |
| 8 | No empty door | DONE | `tools/checks/no-empty-door.js`; none reached | — |
| 9 | Path shows only steps, never the handle | DONE | W1 path "@f." | — |
| 10 | Cards only at a finished branch; Sign in is an ordinary card | DONE | W8: Sign in card under Person | — |

## Cards and look

| # | Rule | Status | Evidence / missing | Area |
|---|---|---|---|---|
| 0 | Card is its details; tags per part; title unique | PARTIAL | Marks show as "0" and "of 1" (W5). The question number is missing (gap 11) | Finder-UI |
| 1 | One tag order | PARTIAL | The order on the card (part, words, marks, Write, Readable, Drawable, Speakable, Mark scheme, Shareable) was not checked against picture…share | Finder-UI |
| 2 | Never history, ids, headings, "Place:" | DONE | W5, W8 | — |
| 3 | A string is one value, never split at "and" | NOT CHECKABLE | No sample seen | — |
| 4 | Tags are the only controls; adjective action tags | DONE | W5: Readable, Drawable, Speakable, Mark scheme, Shareable | — |
| 5 | One Write… box; Enter marks; empties after | PARTIAL | Correct answer: the box empties and shows "1" (W7b). After a wrong answer ("2.3") the text stays shown in place of Write… (W6) | Finder-UI |
| 6 | Shared tasks show people; every card notes; pictures worn | NOT CHECKABLE | Signed-in | — |
| 7 | Dense tags: 1.5px edge, 14px, 1px 7px | PARTIAL | W1 computed: padding 1px 7px, 14px, **border 1px**, line-height 18.2 (1.3) | Finder-UI |
| 8 | One tag line, one ink | PARTIAL | The chosen pill in the path has a double ring (W5 "of 1") | Finder-UI |
| 9 | Every picture a pill radius | DONE | `css/020-base.css`, `tools/checks/pictures-pill.js` | — |
| 10 | Black and white; monospace | PARTIAL | Font is the monospace stack (W1). Card fill is dark grey with grey edges (W5) | Finder-UI |
| 11 | One layout on every screen | DONE | `tools/checks/layout-same.js` | — |
| 12 | Date four tags; question number as parts | PARTIAL | The number is not shown at all (W5) | Finder-UI |
| 13 | Words minimal, Wikidata senses | PARTIAL | The Sign in card has a long instruction sentence (W8) | Finder-UI |
| 14 | Files open in Drive, never framed | NOT CHECKABLE | — | — |
| 15 | Tools and games are tasks under Task › activity | DONE | W3: "Games", "Tools" activities | — |

## How the site moves

| # | Rule | Status | Evidence / missing | Area |
|---|---|---|---|---|
| 0 | One rule for every change | NOT CHECKABLE | Needs a frame-by-frame recording | — |
| 1 | Tap responds in the same frame; repaint only what changed | PARTIAL | A step took 2.6 s to load at networkidle (W9). Same-frame response was not measured | Finder-UI |
| 2 | A tap: only the tapped tag moves; old choices dim | NOT CHECKABLE | `tools/tap-still.js` exists | — |
| 3 | Pending value is a pulsing blank tag | DONE | `js/view.js:54` pending_ | — |
| 4 | No zoom | DONE | `css/020-base.css:8` touch-action: manipulation; inputs at 14px may still zoom on iOS (not verifiable headless) | — |
| 5 | Card tools open in place; filtered card leaves | NOT CHECKABLE | — | — |
| 6 | One failure look; offline tag | DONE (code) | `tools/checks/fail-look.js`. W1 logged 404s for assets in the console | — |

## Questions, answers and marking

| # | Rule | Status | Evidence / missing | Area |
|---|---|---|---|---|
| 0 | One shape; one card per part; paper order | PARTIAL | One card per part, yes (W5). The stem is duplicated (gap 3) | importer |
| 1 | Questions are items; attempts kept; can't delete; tutors don't set | DONE | Retry works (W6 → W7b) | — |
| 2 | Only own tags plus two marks tags | DONE | W5: "i", "0", "of 1" | — |
| 3 | Done is a mark; task 1 of 1 | DONE | — | — |
| 4 | One pill, one store; "done" completes | NOT CHECKABLE | Signed-in tasks | — |
| 5 | No attendance words | DONE | Not found | — |
| 6 | Several answers in one box; maths drawn as typed | PARTIAL | One box (W5). A live preview while typing was not seen | marking |
| 7 | Units beside the box; with or without scores the same | PARTIAL | "22.1 m" scored 1 (W7b). The unit is not shown beside the box | importer |
| 8 | Where you answer derived from the answer | PARTIAL | Drawable shows everywhere (gap 10) | marking |
| 9 | Marking on the server | NOT BUILT | Client marks (`js/mark-levels.js`, `js/learn.js:540`) | marking/backend |
| 10 | Marked exactly by type; algebra equality | IN PROGRESS | Algebra marking job | marking |
| 11 | Never a wrong score; can't-mark-yet | DONE (code) | `js/shared-marking.js`, `js/mark-levels.js` "Can't mark" | — |
| 12 | Essays and sketches marked by code | PARTIAL | `markWordsOr_` at `js/mark-levels.js:466` checks key terms; sketch features not found | marking |
| 13 | Marks are steps | NOT BUILT | No step split of schemes found | marking |
| 14 | Mark scheme read through a tag on the card | PARTIAL | The tag exists but shows the stem (gap 2) | importer |
| 15 | Only the mark after answering | DONE | W7b | — |
| 16 | Your mark detail (Unanswered…All) as a Finder detail | NOT CHECKABLE | Signed-in only | — |
| 17 | Maths drawn as maths | PARTIAL | Typeset (W5, 0.002d²), but in a serif font that differs from the site font | importer |
| 18 | Stronger handwriting reader on a gold set | NOT CHECKABLE | `tools/hand-read.py` exists | — |
| 19 | Multiple choice typed | DONE | No choice buttons seen | — |
| 20 | Rounding per scheme | NOT BUILT | No dp/accuracy-mark split found (`decimal places` only in text tables) | marking |
| 21 | Show that: steps checked | NOT BUILT | — | marking |
| 22 | Follow-through | NOT BUILT | No ft found | marking |
| 23 | Spelling ignored unless marked | PARTIAL | `js/mark-levels.js` mentions spelling; SPaG exception not verified | marking |
| 24 | No calculator on questions | DONE | No calculator tag on cards (W5) | — |
| 25 | Labelled answers in any order | NOT CHECKABLE | Needs a matching question | marking |
| 26 | Equivalent answers always count | NOT CHECKABLE | Needs a matching question; 1/2 = 0.5 = 50% not tested | marking |
| 27 | No scheme: site solves it | NOT BUILT | — | marking |
| 28 | Latest attempt shown, all kept | DONE | W7b shows the latest (1 after 0) | — |
| 29 | Shared start is its own card, no box or marks | NOT BUILT | Gap 3 | importer |
| 30 | Extract card first; line references quoted | NOT BUILT | Not found | importer |
| 31 | Essays in the same box; Enter submits | DONE | One textarea (`ans-box`) | — |

## Diagrams and drawing

| # | Rule | Status | Evidence / missing | Area |
|---|---|---|---|---|
| 0 | Diagrams fitted to one rule on entry | IN PROGRESS | Importer/redraw job | importer |
| 1 | Web diagrams generated from definitions | PARTIAL | `tools/web-defs.js`; few web diagrams live | learning web |
| 2 | Past-paper diagrams redrawn; check against the PDF | IN PROGRESS | `tools/paper-redraw.js`, `tools/pdf_redraw.py`. No check comparing every question with its PDF yet (`tools/checks/pdf-text.js` only) | importer |
| 3 | Draw on the paper's own grid; snap | PARTIAL | `.ans-pad` is a separate 4:3 pad (`css/020-base.css:55`), not the paper's grid | marking |
| 4 | Drawings marked by geometry | PARTIAL | `js/mark-draw.js` | marking |
| 5 | Ruler-protractor tool | NOT BUILT | Ruler measure only (`js/mark-draw.js`) | Finder-UI |
| 6 | Stroke tidying | NOT BUILT | — | Finder-UI |
| 7 | Mark scheme drawn on the diagram | NOT BUILT | — | importer |

## Content and the learning web

| # | Rule | Status | Evidence / missing | Area |
|---|---|---|---|---|
| 0 | Two things, information and questions; no limit | PARTIAL | `tools/concept-web.js` | learning web |
| 1 | Everything from first principles | PARTIAL | Most live content is imported | learning web |
| 2 | Premise layers; maths has one premise | NOT CHECKABLE | `tools/concept-web.js`; live wiring not seen | learning web |
| 3 | Three kinds of content | NOT CHECKABLE | — | — |
| 4 | Levels from web depth | PARTIAL | Live levels are curriculum ("A-Level") | learning web |
| 5 | Derived names only | CONFLICT | Topics and info cards use curriculum words (W4, W10) | learning web |
| 6 | Subjects emerge; none hand-set | PARTIAL | Gap 6 | learning web |
| 7 | A set is a ladder by derivation steps | NOT BUILT (live) | Not seen | learning web |
| 8 | Info cards generated, one per idea | PARTIAL | Read-only, yes. Hand-made curriculum text (W10) | learning web |
| 9 | A practical is information | DONE | Practicals offered as an activity (W3) | — |
| 10 | Reading texts generated and levelled | NOT CHECKABLE | — | learning web |
| 11 | Words: language webs over shared meanings | PARTIAL | `tools/words-lang.js` | learning web |
| 12–14 | Facts, texts, theology as observations | NOT CHECKABLE | — | learning web |
| 15 | Records only where a topic needs them | PARTIAL | "Icons", "Set texts" are activities of their own (W3) | learning web |
| 16 | Tools, games and films only if needed | PARTIAL | Games and Tools are live; whether each passes the rule was not checked | learning web |
| 17 | Order of growth measured | NOT CHECKABLE | — | — |

## Sources and records

| # | Rule | Status | Evidence / missing | Area |
|---|---|---|---|---|
| 0 | One machine; no code names a source | DONE (ratchet) | `tools/checks/source-ratchet.js`, `tools/source-ratchet.json` | — |
| 1 | Chains of authority to ISCED | NOT CHECKABLE | — | importer |
| 2 | Scope: AQA English, Edexcel maths | CONFLICT | W4 also lists AQA, OCR, STA and @family under Maths › Questions | importer |
| 3 | Answers worked out by the site; no transcribed keys | NOT BUILT | Answers come from imported schemes (`tools/answers-attached.js`) | marking |
| 4 | Company worksheets inactive now | NOT CHECKABLE | Not seen in the Maths boards list | importer |
| 5 | Borrowed info cards and textbook pages retire | PARTIAL | Info cards are not derived (W10) | learning web |
| 6 | Year groups from people data | NOT CHECKABLE | — | — |

## Languages and countries

| # | Rule | Status | Evidence / missing | Area |
|---|---|---|---|---|
| 0 | Content stored once; languages as views | PARTIAL | `js/shell.js:496-504` curriculum views | learning web |
| 1 | Portuguese means Brazilian | NOT CHECKABLE | `tools/portuguese-records.js` | — |
| 2 | Universal; ISCED | NOT CHECKABLE | — | — |
| 3 | Phone's language only | **CONFLICT** | `js/shared-country.js:4-6` reads a saved or chosen language first | Finder-UI |

## People, sharing and privacy

| # | Rule | Status | Evidence / missing | Area |
|---|---|---|---|---|
| 0 | Only sharing decides; no roles | PARTIAL | `js/me-roles.js` still exists; `tools/checks/per-task.js` | backend |
| 1 | A person is a task with an account | PARTIAL | Kind fold not finished | backend |
| 2 | One tag per qualification; under-18s by first name | CONFLICT / IN PROGRESS | Qualifications split (W8, qualification-tags job). The under-18 first-name rule was not found in `js/shared-names.js:31` (it gives first names for everyone) | Finder-UI |
| 3 | Open to anyone; dataKeep_ cleared on sign-out | DONE | W1; `js/store.js` dataKeep_ | — |
| 4 | Anyone signs up; parent confirms; no Daive | DONE (code) | W8 sign-in text offers "new"; `tools/checks/sign-up.js`; no Daive in code | — |
| 5 | Parent link = automatic sharing | NOT CHECKABLE | Backend | backend |
| 6 | One Sign in card; says Signing in… | DONE | W8; `tools/checks/sign-pill.js` | — |
| 7 | Forgotten PIN reset by parent or owner | NOT CHECKABLE | — | backend |
| 8 | Sharing is full access | NOT CHECKABLE | — | — |
| 9 | One Share on every card | DONE | "Shareable" on every card (W5, W8) | — |
| 10 | Everything typed is private | DONE (code) | `tools/checks/answers-own.js` | — |
| 11 | Age rating hides rated records | DONE (code) | `js/shared-age.js`, `tools/checks/age-rating.js` | — |
| 12 | No messaging | CONFLICT | `js/messages.js`, `js/me-messages.js` still exist (not reached live) | Finder-UI |
| 13 | Email behind one switch, off | DONE | `backend/people.gs` mailSend_, `tools/checks/mail-door.js` | — |
| 14 | Shared task ticked per person | IN PROGRESS | Done/repeats job | backend |

## Lessons, new tasks and reminders

| # | Rule | Status | Evidence / missing | Area |
|---|---|---|---|---|
| 0 | New-task card: type, tap Add | IN PROGRESS | New-task card job. `js/sign.js:23`, `backend/post-account.gs:561` still headed "20 Dec" | Finder-UI |
| 1 | Booking is a task | NOT CHECKABLE | — | — |
| 2 | Who sees whom from the task | DONE (code) | `backend/booking.gs:40` participantsOf; `tools/checks/signin-reads.js` | — |
| 3 | Lessons through the Finder | DONE | No lesson-specific screens | — |
| 4 | Money is a detail; seen by everyone on the task | NOT CHECKABLE | — | — |
| 5 | One price formula | DONE | `js/core-price.js` | — |
| 6 | Push reminders, opt-in; SMS off | DONE (code) | `js/learn.js:773-788` push subscribe | — |
| 7 | Money owed not on the site | NOT CHECKABLE | Signed-in | — |

## Owner's own routines

| # | Rule | Status | Evidence | Area |
|---|---|---|---|---|
| 0 | Food and exercise as notes | DONE (code) | `tools/checks/no-rotation.js` | — |
| 1 | Reading and prayer as notes | DONE (code) | Engine removed per the rule's own list | — |
| 2 | Spirit | NOT CHECKABLE | Owner data | — |
| 3 | Owner's ideas as seedlings | DONE (code) | `tools/checks/owner.js` | — |

## Site and backend

| # | Rule | Status | Evidence / missing | Area |
|---|---|---|---|---|
| 0 | Speed budgets on deploy | PARTIAL | `tools/signed-in-cost.mjs`; a step took 2.6 s to networkidle (W9) | workflow |
| 1 | Data safety | NOT CHECKABLE | — | backend |
| 2 | PIN waits; sign-up cap | DONE | `tools/checks/sign-up-cap.js`, `backend/constants.gs` | — |
| 3 | Removed XP, avatars, AI settings | DONE | None found in js/ | — |
| 4 | Clutter goes | PARTIAL | `js/me-roles.js`, `js/messages.js`, `js/overworld.js` remain | workflow |

---

## Live walk (25 Dec, headless Chromium, iPhone 13, signed out)

- **W1** `/`: "@f. · Does not matter · Task · Person". Black body, monospace stack. Pill 1px 7px, 14px, 1px edge. Console logged repeated 404s for some resource.
- **W2** Task: 60 subjects, including "Maths" and "Mathematics".
- **W3** Task › Any subject: Games, Icons, Info cards, Inserts, Practicals, Questions, Set texts, Tools. Task › Maths: Info cards, Inserts, Practicals, Questions.
- **W4** Maths › Questions: @family, AQA, Edexcel, OCR, STA. Edexcel › 2017 › A-Level › Paper 1 › Solving Quadratics › the marks step "of 1 / of 3" (required).
- **W5** Q11d(i)/(ii) cards: "i", stem plus part, "0", "of 1", Write…, Readable, Drawable, Speakable, Mark scheme, Shareable. Stem repeated on (ii).
- **W6** Typed "2.3" and pressed Enter: "0", and "2.3" stays in the box. Mark scheme showed the stem text.
- **W7b** Typed "22.1 m" and pressed Enter: "1 of 1".
- **W8** Person: tutor card qualifications as separate tags, Sign in card with an instruction sentence.
- **W9** Visit `#type=Task&subject=Maths`, then load `/`: lands on Task › Maths. A step loaded in 2.6 s.
- **W10** Task › Maths › Info cards: hand-written curriculum text.

Screenshots were taken during the walk, but they are not committed with this audit.
