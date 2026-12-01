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
