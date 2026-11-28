# Editing the Docket with Google Gemini

Give this page to Gemini. It explains how Gemini can change the owner's Docket safely, by writing rows into a Google Sheet. Gemini does not touch the site itself.

## How it works

The Ledger spreadsheet has a tab called **`docket_inbox`**. Gemini adds rows to it. The next time the owner opens an admin page, the site:

1. checks every row. A row with a bad value (a word that isn't one of the allowed options, a number out of range, a date in the wrong shape, text that's too long) is **refused**. It's left in the tab for the owner, and the reason is reported. The other rows still go through;
2. saves a backup of the whole Docket in the tab `backup_docket_inbox` (the time, the old Docket, and what changed), and checks the backup saved;
3. applies the good rows in order (the rules are below);
4. checks that the Docket saved, then **deletes the rows it applied**. The header row and any refused rows stay.

If saving fails, nothing is saved and the rows stay, so they're tried again next time. An empty inbox does nothing. To undo a change, the old Docket is in the latest `backup_docket_inbox` row.

## The inbox columns

Row 1 holds the headers, in lower case. You only need the columns you use, and they can be in any order. Columns the site doesn't know (such as `note`) are ignored, so `note` is fine for your own reminders.

**Control columns**

| column | what it does |
|---|---|
| `title` | the item's name. Matching ignores upper and lower case ("floss" matches "Floss"). |
| `replaces` | the names of items to remove, separated by ` \| `. The new item takes the first one's place. |
| `delete` | `yes` deletes the item named in `title`. |

**Field columns.** There is one column for every field a Docket item has. The site reads the list from its own settings, so a new field automatically becomes a new column. The main ones:

| column | type | what goes in it |
|---|---|---|
| `date` | date | a day, `2026-12-05` |
| `repeat` | choice | `8h`: back every cycle (06:00, 12:00 and 18:00) |
| `start` | moment | an event's first time, `2026-12-01T09:00` (London time), or just a day for all day |
| `rrule` | text | how an event repeats, as in a calendar (`.ics`): `FREQ=DAILY`, `FREQ=WEEKLY;BYDAY=MO,WE`, `FREQ=WEEKLY;INTERVAL=2;BYDAY=SA`, with `UNTIL=20270331` or `COUNT=10` to stop. Needs a `start`. |
| `rdate` | list | extra occurrences, each a moment, separated by ` \| ` |
| `exdate` | list | cancelled occurrences, each its start, separated by ` \| ` |
| `before` | list | goes before these items: their titles, a group name (`meal`), `*` for every other item, or `one-offs`. Separated by ` \| `. |
| `group` | text | a group name that `before` can point at, such as `meal` |
| `minutes` | number | hands-on minutes, 0–1440 |
| `runs` | number | minutes it runs by itself once started (a washing machine) |
| `place` | choice | `home`, `out`, `desk`, `phone` or `anywhere` |
| `from` / `until` | time | starts at or after / finishes by, `07:30` |
| `days` | text | which days, e.g. `mon-fri` |
| `steps` | list | the item's steps in order, separated by ` \| ` |
| `standing` | yes/no | a standing line, shown at the top and never ticked |
| `options` | list | a slot's choices, separated by ` \| ` |

Other fields (`course`, `weight`, `mark`, `noAI`, `done`, …) work the same way. Yes/no columns take `yes` or `no`. Lists are separated by ` \| `.

**What a row does**
- **The title is new:** the item is added at the end of the Docket, with the fields you filled in (or in the replaced item's place, if `replaces` is set).
- **The title is already there:** that item is **updated**. Only the cells you filled in change. An empty cell leaves that field as it was. A row with only a title that's already there does nothing.
- **`delete` is `yes`:** the titled item is removed.
- **No title, but `replaces` set:** those items are removed and nothing is added.
- A name in `replaces` that isn't in the Docket is ignored. A row with nothing filled in is ignored.

Don't put dates, repeats or "before X" into the title. Use their columns.

## The food and exercise rows (`docket_seed_28nov`)

The owner's own foods and exercises are in the private tab **`docket_seed_28nov`**. Its headers are, in lower case:

| column | what goes in it |
|---|---|
| `list` | which list the row belongs to: `food` or `exercise` |
| `name` | the food or exercise, e.g. `Porridge`, `Press-ups` |
| `group` | food: one of `Protein`, `Carbs`, `Veg`, `Fruit`, `Dairy`, `Fats`; exercise: `push`, `pull`, `legs` or `core` |
| `styles` | food only, optional: the meal styles it goes in, comma-separated (`breakfast`, `bowl`, `pasta`, `potato`, `wrap`; `any` fits all) |
| `place` | exercise only, optional: `home` or `out` |
| `kit` | exercise only, optional: what's needed |

A row needs at least `list` and `name`. When it is read, a name that's new (case doesn't matter) is added to that list. For a name that's already there, only its empty fields are filled, and nothing is overwritten. This tab is read by a one-off job that backs up first. Rows added after the job has finished may not be picked up until the owner or Claude runs it again, so tell the owner when you add rows here.

## Don't touch

- **The `items` tab.** It's the site's own data. Never edit, sort or delete anything in it.
- **The packed Docket cell** (the owner's `todo` cell on the people tab: one long line of JSON). Never edit it by hand. One wrong character breaks the whole Docket. Always use `docket_inbox`.
- The `backup_…` tabs: they're the only way back. Leave them alone.
- Any other tab, and the header rows of `docket_inbox` and `docket_seed_28nov`.

Don't copy the spreadsheet's address, people's names, emails or anything private into a chat or a document.

## Example rows to copy

`docket_inbox` (columns: title, replaces, delete, start, rrule, before, minutes, place, note):

| title | replaces | delete | start | rrule | before | minutes | place | note |
|---|---|---|---|---|---|---|---|---|
| Book the car service | | | | | | 10 | phone | add a task |
| Swimming | | | 2026-12-02T18:00 | FREQ=WEEKLY;BYDAY=WE | | 60 | out | an event every Wednesday at 6pm |
| Bins out | | | 2026-12-07 | FREQ=WEEKLY;INTERVAL=2;BYDAY=MO | | 5 | home | every other Monday, all day |
| Stretch | | | | | Shower | | | set Stretch to go before Shower (added if new, updated if there) |
| Floss | | | | | | 3 | | update one field: other fields stay |
| Old shopping list | | yes | | | | | | delete one item |
| | Call the bank \| Post the parcel | | | | | | | delete two items |
| Pay the gas bill | Pay bills | | | | | | | replace an item, same place in the list |

`docket_seed_28nov` (columns: list, name, group, styles, place, kit):

| list | name | group | styles | place | kit |
|---|---|---|---|---|---|
| food | Porridge | Carbs | breakfast | | |
| exercise | Press-ups | push | | home | mat |
