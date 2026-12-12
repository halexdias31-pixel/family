# Glossary: one word per idea

The owner's model (data/settings/owner.json): everything is a task or a person; tasks differ only by their details; the Finder finds by steps; what anyone types in the pill is an entry on the task; who sees what comes only from sharing. Code, comments and words.json say these words. `tools/checks/glossary.js` counts the banned words (tools/glossary-ratchet.json) and fails when one grows.

| Idea | Say | Do not say |
|---|---|---|
| The one unit of content (a question, lesson, booking, list line...) | **task** | item, thing, record |
| A human, or an account (a place is an account no one signs into) | **person** | user, member, profile (as a separate idea) |
| A named value a task carries (kind, subject, time, rate...) | **detail** | field, facet, property, attribute |
| What kind of task it is | **kind** (one detail among others) | type, category |
| One choice the Finder offers, derived from details | **step** | facet, door, shelf, menu, filter |
| The drawn line for a task in a list | **row** (UI) | item, entry |
| The opened view of one task | **card** | page, detail view |
| What a person types or presses in the pill, kept per person and occurrence | **entry** | submission, reply, response, attempt (for the stored thing) |
| The correct answer a question holds (its key) | **answer** | solution |
| Who made a task, recorded automatically | **made_by** ("made by") | author, creator, owner (of a task) |
| Who else a task is shared with | **shared_with** ("shared with") | audience, visible_to, set (as a word for people) |
| Giving others a task | **share** / **sharing** | allow, grant, assign |
| The site's owner (one person) | **owner** | keeper, admin |

## Later (data migrations, not renames)

These Ledger names keep the old words until a backed-up owner job moves them: the tabs `things`, `items`, `lib_*`, `submissions`; columns and stored keys `item`, `item_id`, `fields`, `set`; the backend action `item` and its `door` modes; CSS class `.item`; pill actions `item-push`, `item-set`, `item-link`, `item-image`; widely shared function names (`itemWrite_`, `itemAct_`, `stuffItemsBuild_`...) wait for the files they live in to be quiet.
