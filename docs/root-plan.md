# Root plan (owner, 1 Dec: "tear this thing down and make it all derived")

The front end becomes three things over the base facts. Everything else hand-made in `js/` is deleted, not patched.
Measure: `tools/arbitrary-scan.js` (511 at start), `tools/one-fact.js`, `tools/because.js`. Shipped as `claude/root-N` PRs.

## 1. Base facts (data/settings/kinds*, one fact once)
Per kind, only what is true of the kind:
- `fields`: name, type, and for a link the kind it points to (an id, never a copy).
- `see`: who may see the record (`audience`: self, parent, tutor, anyone) and which fields are kept from whom (`hide.prices`).
- `verbs`: which role may read/save/delete (the backend's own gate; unchanged).
Removed from the schema: `find.group`, `find.label`, `find.facets` orders, `doors`/`doorsSay`, `cardFields.cls`, per-screen `actions` labels,
`findSay`/`listSay` copies. Labels come from `say` words keyed by field/kind id.

## 2. One view rule (js/view.js, replaces find-doors, find-facets' hand menus, me-* screens, cards-people)
- `next(records)`: the facet (a field of the kinds left) that best splits what is left (largest entropy); its answers ordered by share.
- `name(id)`: the word for a kind/field id from `say`, else the id itself.
- `card(record, viewer)`: every field the viewer may see, in schema order; a link field drawn as the linked record's name.
Find, Docket and account are the same tree: the root is all records the viewer may see.

## 3. One access rule (js/access.js, from `may_`/`can_`)
`sees(viewer, record, field?)`: viewer's role from their own person record (tiers/roles table); a child's data only to self, their parents,
their tutors and admins; `prices` fields never to a child; nothing to `anyone` but kinds open to `anyone`. The backend's gate is the real
guard and is not touched; this function only decides what is drawn.

## Files to delete (in order, each its own PR)
1. Dead code: functions in `js/` no file calls.
2. `js/find-doors.js` (front doors: Profiles, Settings, Videos as hand items) -> view rule.
3. `js/me-settings.js`, `js/me-shelves.js`, `js/me-roles.js`, `js/me-card.js`, `js/me-people.js`, `js/me-fields.js` -> card rule.
4. `js/cards-people.js`, hand parts of `js/cards-parts.js` -> card rule.
5. Hand menus in `js/find-facets.js`, `js/shell-pages.js` -> `next()`.
6. Schema keys listed in section 1.

## Checks
Kept for their intent (security, privacy, one fact): sign-walk, guest-all (no price, no save, nobody's data for a guest), one-action-roles,
one-role, one-price, docket-private, pin-hash, one-fact, ids-kept, version-one. `profile-roles` reads `settingDoorItems_` (a hand door): it
is rewritten to hold `access.sees` against permissions.json when step 3 lands, not before.

## Structure from the things themselves (owner, 1 Dec)
Menu order, grouping, membership, names and the concept web are derived by code from the records' own properties (kinds group by the
fields and links they share; a group is named by what its members share; order and splits by information gain over what is left). Only
style comes from world evidence, with sources cited. To be replaced (they draw structure from Wikidata/Wikipedia): data/settings/wikidata*.json,
concepts*.json, tools/concept-web.js, tools/concept-web-subjects.js, tools/wikidata-link.js, tools/fetch-science.js (their grouping and naming
use; plain facts such as dates may stay as cited world facts).

## The web from premises (owner, 1 Dec: derived by code from hand-written premises, never from world sources)
- Maths: the one premise is counting as Peano put it (`pr.peano`: there is a first number; every number has a next). The only per-concept
  input is `data/settings/definitions-maths.json`: each concept defined by its parts (ids). `tools/web-defs.js` (fast step, lib
  `tools/lib/defs.js`) derives needs (the parts), order (after every part), groups (concepts sharing their deepest part) and group names
  (that part's name) into `data/web-maths.json`, and fails the build on a part that is no concept, a circular definition, or a concept the
  premise does not reach. Defined: the 13 old premises (now derived from `pr.peano`) and all 144 maths ideas. `tools/concept-web.js` gives a
  defined concept exactly its parts as needs (rule `defined`), names it by its own name, and reads no Wikidata for maths
  (data/settings/wikidata.json is gone). Next: the 328 UK statement
  concepts (`st.*`, counter `concepts_with_no_definition`) get definitions too.
- Science (owner, 1 Dec: "there is matter, and it changes", `sc.matter`) and English ("sounds stand for meaning, and marks stand for
  sounds", `en.sign`): `data/settings/definitions-science.json` and `-english.json` define the core concepts by their parts, derived the
  same way into `data/web-<subject>.json`. `tools/concept-web-subjects.js` adds them to the drafts and links each UK statement to the core
  concepts its words name (rule `names`). Wikidata is gone from both (tools/wikidata-link.js and wikidata-*.json deleted). Counter
  `concepts_reaching_no_premise` (science 177, English 107 at start) lists the statements whose words name no core concept: more
  definitions bring it down. tools/fetch-science.js stays: its tables are cited world facts (animals and their classes), not the web's structure.

## Following from the sharpened root (1 Dec)
- *Grouping by end* (`persons`: what serves the same end belongs together): kinds.json states no end a kind serves, so view/shell keep grouping by kind until each kind carries that fact (one field per kind, from the owner).
- *Topic order from the webs* (`learn`): question topics (data/topics.json labels) are not linked to web concept ids (data/web-<subject>.json), so the topic facet cannot yet take web order; needs a mechanical topic → concept link (as tools/concept-web-subjects.js links UK statements).
- *Typed answers to the person's record* (`should`: what they do again and again; `persons`): not yet built; guests' answers stay in the page.
- *Level from paper facts* (`should`: fewest steps): questions with no `level` to take it from their exam via isced.json school.uk; not yet built.
