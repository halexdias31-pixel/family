# The concept web: the library's one source (design, 28 Nov)

The owner decided this on 28 Nov: **philosophy first, then international unions, then national governments, then exam boards.** This note says what that means for the library, in plain words. It changes no code. It builds on THE ROOT (26 Nov) in `docs/owner-queue.md`, and it replaces the 24–25 Nov rule that said "the single source is the government spec".

**The idea in one line.** Knowledge has a shape of its own: to learn *ratio* you need *fractions* and *multiplication* first. That shape is the "philosophy". Only one thing gets stored: a web of concepts and what each one needs. Levels come from UNESCO. A country's curriculum and a board's specification are lists that point into the web. Nothing else gets its own tree.

## Glossary

| Word | Meaning |
|---|---|
| **Concept** | One idea a learner can know or not know, e.g. "equivalent fractions". It has a permanent id, a one-line statement and its facts. One concept is one library card (the 17 Nov "one card per idea" rule). |
| **Need** | A link "A needs B": you cannot learn A without B. It always carries a reason. |
| **Web** | All the concepts and their needs. It is the only structure stored. |
| **Level** | A UNESCO ISCED level (0–8), with a stage inside it where needed. |
| **Statement** | One line of a government document, as printed (e.g. GCSE maths "N4", or a KS2 bullet). |
| **View** | A list of (statement → concepts, level). A **Country view** is one government's curriculum. |
| **Specification** | An exam board's view, e.g. AQA 8300. It is a narrower list over a country view. |
| **Pattern** | A question template (`qgen.json`, `qgen-derived.json`) that makes questions for a concept. |
| **Gap counter** | A number that may only fall. It counts the work left (see 1). |

## 1. The concept web (the one source)

A concept has: an id, a name, its facts (fact ids, as the 20 Nov queue item says), and `needs: [{concept, reason}]`. It has no parent, no subject folder and no key stage. Those are choices made by views. "Needs" are the only part that is a fact about knowledge.

**First draft, made mechanically from what exists:**
- **Concepts.** Each `idea_id` group of maths cards becomes one concept (the cards that `tools/lib/ideas.js` groups, recorded in taxonomy.json `Maths.ideas`). Then every UK government statement that no idea covers becomes a concept of its own. This uses the 447 maths and 836 science statement nodes that `tools/spec-read.js` / `tools/spec-tree.js` read from the stored gov.uk PDFs. Where two statements are the same idea (e.g. GCSE Combined and GCSE Separate, or one heading repeated each year), they become one concept. The tree already joins these as cross-document nodes, using the same matching rule.
- **Needs, drafted from evidence already present.** (a) *Level order inside a strand*: a KS2 statement and a KS3 statement under the same government heading give "KS3 concept needs KS2 concept". (b) *Pattern inputs*: if a pattern for X uses the skill of a pattern for Y (e.g. `factorise` uses `hcf`, as in the `templates` map), then X needs Y. (c) *The document's own words*: "using …", "including …", "extend to …" name an earlier concept. Each drafted need records which rule made it. That rule is its reason, until a person replaces it with a better one.

**What justifies a need.** A need stays only if it has a reason of one of these kinds: a government document puts B before A or says "using B"; A's worked answer cannot be written without B (the pattern test); or a written note from the owner or a tutor. A need with no reason is counted, never trusted.

**Refining over time.** Three gap counters, printed by the build. Each may only fall, like today's `budget`:
1. concepts with no question;
2. government statements mapped to no concept;
3. needs with no reason.

Later counters can follow the same rule, e.g. "needs that form a loop" (this must be 0 from day one).

**Down to first principles (owner, 28 Nov).** The web is meant to be complete, for every subject, from the most fundamental premises upward; government and board views are windows that show only their part. For maths the deepest layer is the foundational premises (counting, "every number has a next one" — the successor idea — and basic logic), with early concepts (counting objects, more/less, shape, measure) above them. English will follow the same pattern (sounds of speech, letters, the sound–letter link, words carrying meaning). Nothing is a hand-picked root: a root is simply a concept that needs nothing. So a concept no view shows (below KS1, or beyond A-level) is allowed and never an error: `tools/one-web.js` counts it ("in no country view") but does not fail on it. The premises layer is not in the documents or the idea groups, so it is not drafted mechanically.

**The premises layer (29 Nov).** `data/settings/premises.json` is the one hand-written part of the web. It holds 13 maths premises (`pr.*`): basic logic, a collection, equality, the successor, counting, order, addition (counting on), subtraction (the missing part), multiplication (repeated addition), division (equal sharing), place value, measure (how many units fit) and space (Euclid's premises). Each has a plain `statement`, needs among the premises with a reason (rule `premise`), and `patterns`: the templates that ask exactly it. Each also has `uses`: what a question template's working shows of it (`expr` over the template's `let` and answer expressions: +, −, ×, ÷, comparisons, place-value helpers, geometry helpers; `text` for units and equations; `drawn` for a figure). A lowest concept (one level order gives no need) needs the premises its own templates use (rule `derived`, 29 Nov: the link follows the maths it really does, not its name); a concept with needs reaches its premises through them, and a lowest concept with no template reaches none (counted). Within a generated set, the templates standing on fewer premises come first (`tools/lib/premise-uses.js` depth). `tools/concept-web.js` writes the premises into the web as concepts (`from: premise`). `tools/one-web.js` adds a fourth counter, **concepts that reach no premise**, which must fall to 0. It also fails if a premise needs a concept that is not a premise.


**English, wired in (21 Dec).** `data/settings/curriculum/web/english.json` is the English web in the one node format: nine headings, each on one of the six English premises of docs/premises-draft.md (`premise`), and 38 topics, each needing only what comes before it — sounds (counting sounds, rhyme, syllables), letters (alphabet order, vowels), phonics (first, last and middle sounds, digraphs, long vowels, other spellings), spelling simple words (CVC, blends, digraphs, long vowels; the word heard through Read aloud, never shown), spelling rules and tricky words (ff/ll/ss/ck, plurals, endings, common exception words, days, homophones), word meanings (opposites, odd one out, synonyms, word families), sentences (word order, capitals, end marks, who did what, verbs), short passages (retrieval, words in context, inference) and texts and their purpose (fact or opinion, why a text was written, longer texts). Its templates (`data/settings/english-web.json`, written as data) go through the one generator into ordinary @family question sets (KS1, KS2); each topic's `views` names the UK statements it teaches. `tools/checks/english-web.js` holds the order, and puts every question's key and planted wrong answer through the one marker.

## 2. Levels: UNESCO ISCED 2011

There is one international scale. Every view says its levels in ISCED terms.

| ISCED 2011 | Name | England (this site) |
|---|---|---|
| 0 | Early childhood education | Nursery, Reception (EYFS) |
| 1 | Primary education | KS1, KS2 (Years 1–6) |
| 2 | Lower secondary education | KS3 (Years 7–9) |
| 3 | Upper secondary education | GCSE (Years 10–11), A-level (Years 12–13) |
| 4 | Post-secondary non-tertiary | (some access courses) |
| 5 | Short-cycle tertiary | HNC/HND, foundation degrees |
| 6 | Bachelor's or equivalent | Degree, e.g. the QAA MSOR benchmark cards |
| 7 | Master's or equivalent | — |
| 8 | Doctoral or equivalent | — |

ISCED is coarse. Level 3 covers both GCSE and A-level, and it does not split Foundation from Higher. So a level is stored as **ISCED level + stage** (e.g. `3:GCSE-Higher`, `3:A-level`). The ISCED number is what all countries share. The stage is the country's own word, kept in its view. (The UK files today use "KS1 … GCSE Higher / Combined / Separate". Those become stages.)

## 3. Country views

**Adding a country = adding its view file (owner, 29 Nov).** The countries and curricula the site offers are derived, never listed by hand: they are the views that exist (`data/settings/views/<country>.json`, built from `data/settings/curriculum/<country>/`) plus ISCED. Everything else follows from the view: its levels, tiers and spellings in `settings.json` `levels.list`, its spec cards in `data/specs.json`, its boards. A country with no view and no content appears nowhere. So `levels.list` holds only levels a view or library content uses; the BNCC (Brazil), ENEM and Australian Curriculum entries were removed with their spec cards (source files kept in `attic/spec/`) until those countries have views.

A national curriculum is a list of rows: **statement (as printed, with its source and reference) → one or more concepts, at a level.** The headings are kept as printed, because Find shows them. But they are labels on the list. They are not a stored tree. Adding a country is still one data file (the 25 Nov rule). Its statements are read by code, and each one is mapped to existing concepts or adds new ones. Australia (ACARA codes) and Brazil (BNCC codes), already in `data/spec/`, are next.

## 4. Exam-board views

A specification (AQA, Edexcel, OCR …) is a list over its country view. Each row is the board's point and the statements (and so the concepts) it covers, with its tier. A board can only narrow its country view, never add to it. If a board point matches no statement, that is counted, the same way as gap counter 2. Worksheets (Corbettmaths and others) stay as tags and after-checks, never a source.

## 5. Questions, patterns, Find

- A question or pattern points at **concepts**, and through them at their facts (the 20 Nov "tests: [fact ids]" design). It never points at a tree node, a board or a key stage. Which boards a question "belongs to" is worked out by following the views back.
- **Find** can browse by any layer: by country headings, by board specification, by ISCED level, or along the web ("what does this need?" / "what comes next?"). Every route ends at the same concepts and the same questions.
- **Nothing is stored twice.** A level lives in a view row. A need lives in the web. A heading lives in the country view. A question lives once.

## 6. What is reused and what is replaced

**Reused as they are:**
- The PDF readers and stored sources: `tools/spec-read.js`, `sources/*.tsv`, `manifest.json` (its `layouts`) (with hash checks), `headings.json`.
- The statement matcher and gaps report: `curriculum/rules.json` and `docs/curriculum-gaps.md`.
- The pattern generators: `qgen.json`, `qgen-derived.json`, `tools/lib/qgen.js`, `tools/gen-questions.js`.
- The marker and its cases (`tools/marker-cases.js`).
- Past papers and their checks (`tools/one-paper.js`, `one-paper-fact.js`, `paper-cards.js`).
- The board specs in `data/spec/`.
- The idea grouping (`tools/lib/ideas.js`).
- The check style of rule 1.75 (`--prove`, budgets that only fall).

**Reused with a new target:** `tools/one-curriculum.js` and `tools/one-idea.js` keep their checks (every statement is cited, ids are unique, each card has one idea). But they check *view → concept* rows instead of tree nodes. The `templates` map moves from "node → skills" to "concept → patterns".

**Replaced:** the country tree *as structure*. That means the `parent` links of `uk/maths.json` and `uk/science.json`, the generated `tree-*.json` used as the thing questions hang on, and `taxonomy.json <Subject>.dfe` as a stored copy. Each of these becomes something worked out from a view, or nothing at all. The heading order Find shows is kept, worked out from the view.

**Migration. Each step ships with its own checks (`node tools/build.js --fast <checks>`):**
1. **Concepts file, drafted.** Write `data/settings/concepts.json` from the idea groups plus the unmapped statements. Check: ids are unique, every current tree leaf maps to exactly one concept, and the counters are printed. Nothing a child sees changes.
2. **UK country view.** Write the (statement → concept, level) rows mechanically from the current tree. Check: Find shows the same topics and the same question counts as before. This is the same "switch only if nothing falls" test that `spec-tree.js` uses.
3. **ISCED levels.** Add `isced` beside every stage. Check: every level in every view has an ISCED number.
4. **Questions to concepts.** Rewrite each question's `dfe` tag as a `concept`, and each `templates` row as concept → patterns. Check: tagged and generated questions do not fall.
5. **Board views.** Turn the `data/spec/` points into rows over the UK view. Check: every point is mapped or counted.
6. **Needs, drafted.** Use rules (a)–(c) from section 1. Check: no loops, and every need has its rule as a reason. Then the counter "needs with no reason" starts falling as people review them.
7. **Retire the tree.** Remove `parent` from the country files and stop storing `taxonomy.dfe`. Check: Find is unchanged and nothing reads a parent.
8. **Next country** (ACARA). This is one view file and no new structure. Check: the same set, using the `xx` fixture idea.

## 7. Open questions for the owner

1. **Is "philosophy" just the web of needs, or should there also be a few top-level roots?** For example, logic, number, quantity, matter, life as the first concepts that everything comes from. Roots would be a choice, not a fact, so I suggest none.
2. **Is PISA part of the "international unions" layer?** THE ROOT names OECD PISA frameworks as shared content. Should PISA be a view (a list over the web, like a country), or skipped?
3. **Where do GCSE years sit in ISCED?** UNESCO's mapping for the UK starts upper secondary (3) at age 14, which I followed above. Some sources count Years 10–11 as level 2. This needs one decision, written down.
4. **Who may add or change a need's reason?** Owner only, tutors, or rules only?
5. **Science first or maths first?** Maths has `idea_id` already. Science has the 836 statements but no idea groups yet.
