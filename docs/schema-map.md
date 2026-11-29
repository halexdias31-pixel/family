# Schema map: what each `data/settings` file describes and who reads it

ONE SCHEMA (unification #1, owner 29 Nov). The goal is that each kind declares everything about itself in `kinds.json`, and that facts about the site and no one kind live in `kinds.json` `site`. This map is the list of what is still spread out. It was written 29 Nov from a grep of the readers. "Browser" means the page fetches the file while it runs (`js/settings.js` `SETTINGS_TABS`, or a direct fetch). Moving a browser file means changing its loader too, not only the tools.

## Already merged into kinds.json

| was | now | readers rewired |
|---|---|---|
| `facets.json`: 104 Find facets | 68 sit in their kind's `facets` (the one kind whose `find.facets` lists them, else the kind their `read.by` names). The other 36 read across kinds and are in `site.facets`. | `SD.facets()` (tools/lib/site-data.js) reassembles them in sort_order for js/kinds.js `ITEM_KINDS.facets` and backend cards-gen.gs `DIGEST_TAG_FIELDS`. The checks one-opening, one-status and facet-readers read the same function. The backend no longer fetches the file; the generated list it fell back on is the same list. |
| `actions.json` `card` objects (18 tiles) | each kind's `actions` (question, person, docket; the docket-line tiles are on docket with `kinds: ["docket-line"]`) | `SD.actionCards()` builds js/kinds.js `ACTION_CARDS`. The posting row (name, handler, roles) stays in actions.json. |

## Per-kind parts still outside kinds.json (next moves)

| file | describes | readers | how to move it |
|---|---|---|---|
| `actions.json` `items` and `actions` | every posted action and item door: handler, roles, `run` | tools/permissions.js (generates permissions.json and the PERMISSIONS / RUNNABLE blocks in backend access.gs, booking.gs, dopost.gs, get-start.gs); the checks one-request, one-action-roles, docket-assignments, archive-move | `items` are keyed `kind:verb`, so each could sit on its kind as `doors`. Site-wide actions (`run` jobs, login) would go to `site.actions`. Children's data: rerun guest-all, one-action-roles and profile-roles. |
| `tags.json` `kinds` | which tag kinds a card wears, and the max | tools/kinds.js, cards-gen.js (CARD_TAGS in the browser and the backend), one-tag-set | Moves to `site.tags`. It is one set for every card, so it is not per kind. |
| `card-fields.json` (browser) | per-kind compact-card rows (cls, pic, tiles) | js/settings-read.js (runtime), bundle/first.js | Onto each kind's `card`. Needs the runtime fetch replaced by js/kinds.js. |
| `forms.json` | the form maker's `kinds`, `rules` and `cards` (FORM_SPECS), plus leftovers budgets | tools/one-form.js, cards-gen.js | `cards` and `kinds` go to each kind's `forms`. `rules` go to `site.forms`. |
| `qengine.json` | the question kind's engine: row, buttons, cut | one-sheet, three-faces, one-canvas, cards-gen, all-buttons | Moves to `kinds.question.engine`. |
| `labels.json` (browser) | value words by group (`hist-link`, `facet-show:<field>`, `row-label`, `staff-group`) | js/settings-read.js labelOf_ (runtime), hist-db | The `facet-show:<field>` rows could sit on their facet in kinds.json. `hist-*` rows could sit on the hist kinds. Needs the runtime fetch replaced. |
| `tiers.json` | per screen, widget and kind load tier | tools/tiers.js, archive-move | The `kinds` map could move onto each kind. |
| `foods.json` (browser) | the food kind's slots and meals | js/chemistry.js (runtime) | Content more than schema. Leave it. |
| `venues.json` | venue rows | lesson-money | This is data, not schema. |

## Site-wide (future `site` section, or keep as a file)

| file | describes | readers |
|---|---|---|
| `settings.json` | tz, currency, days, hours, roles, limits, siteRules | cards-gen (SHARED_SETTINGS into js/core.js and constants.gs), permissions, many checks |
| `words.json` | the phrasebook: every user-facing word | tools/words.js (copied into core.js), lesson-book, one-status |
| `brand.json`, `laws.json`, `facts.json`, `spotlight.json`, `screens-moved.json`, `default-pictures.json`, `confusables.json`, `marking.json`, `card-fields.json`, `labels.json`, `permissions.json` | all in the browser's SETTINGS_TABS, fetched on every load | js/settings.js and settings-read.js; backend people.gs reads brand |
| `roles.js` | the rank-to-tier map | the browser and the backend |
| `rules.json` | the rulebook (docs/rules.md) | rules.js, policies-gen, finder-tags, derive |
| `static-page.json` | the allow-list of motion | static-page.js |
| `one-place.json`, `unify.json`, `unify-kept.json` | report and ratchet counts | health, one-shape-ratchet |

## Generated (not hand facts)

- `permissions.json`: its action and item rows come from actions.json (tools/permissions.js); its `see` and `ui` rows are hand-written.
- `qgen-derived.json`, `concepts.json` (it carries `generated`), `unify.json`.

## Content, not schema

`taxonomy.json`, `curriculum/`, `views/`, `isced.json`, `qgen.json`, `premises.json`, `question-ideas.json`, `question-aliases.json`, `idea-places.json`, `content.json`, `expected-papers.json`, `gallery-approved.json`, `shop.json`, `splashes.json`, `newspaper.json`, `foods.json`, `venues.json`. These are lists of things, not definitions of kinds.

## Words that are field labels (step c, not done)

A kind's field `label` and a facet's `label` are words.json keys on purpose (UNIFY AFTER 1, 23 Nov; tools/one-word.js enforces it). The site reads all its words through `text_()` from one phrasebook. Moving the words themselves onto the fields would undo that rule and leave the words in two places. The owner needs to choose:

- (i) keep the labels as keys, which is today's rule, or
- (ii) move each field-only word into kinds.json and drop its words.json key. `labelled()` and the words.js copy would then read the words from kinds.json.
