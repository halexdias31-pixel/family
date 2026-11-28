# Editing the Docket with Google Gemini

Give this page to Gemini. It explains how Gemini can change the owner's Docket safely, by writing rows into a Google Sheet. Gemini does not touch the site itself.

## How it works

The Ledger spreadsheet has a tab called **`docket_inbox`**. Gemini adds rows to it. The next time the owner opens an admin page, the site:

1. saves a backup of the whole Docket first, in the tab `backup_docket_inbox` (the time, the old Docket, and what changed), and checks the backup saved;
2. applies each row in order (the rules are below);
3. checks that the Docket saved, then **deletes the rows it read**. The header row stays.

If anything fails, nothing is saved and the rows stay in the inbox, so they are tried again next time. An empty inbox does nothing. To undo a change, the old Docket is in the latest `backup_docket_inbox` row.

## The inbox columns

Row 1 holds the headers, in lower case: **`title`**, **`replaces`**, and optionally `note` and `list`. Only `title` and `replaces` are read. `note`, `list` and any other column are ignored, so you can use `note` for your own reminder, but it does not reach the Docket.

| What you want | `title` | `replaces` |
|---|---|---|
| **Add** an item | the new item's name | leave empty |
| **Replace** an item (or several) | the new item's name | the old name(s), separated by ` \| ` |
| **Delete** an item (or several) | leave empty | the name(s) to delete, separated by ` \| ` |

Rules:
- Upper and lower case don't matter when matching names ("floss" matches "Floss").
- A new item goes at the end of the Docket. A replacement takes the place of the first item it replaces.
- If an item with that title is already there, the row is skipped, so the same row is never added twice.
- A name in `replaces` that isn't in the Docket is ignored.
- A row with both columns empty is ignored.

## What the inbox can't do

An item added through the inbox is a plain one-off task with only a title: no date, no time, no repeat, no `before`, no minutes. The inbox has no columns for those, and anything typed into another column is ignored. **Don't** put a date, a repeat rule or "before X" into the title. It would just become part of the item's name.

To make an item repeat (the Docket's repeats follow the calendar standard, like an `.ics` rule such as "every Monday" or "every 8 hours"), to give it a date, or to make it come **before** another item (for example, Floss before Brush teeth), first add the item through the inbox. Then the owner sets the repeat or the `before` on the Docket page in the app, or asks Claude to do it. Gemini should tell the owner which items need this.

## The food and exercise rows (`docket_seed_28nov`)

The owner's own foods and exercises are in the private tab **`docket_seed_28nov`**. Its headers are, in lower case:

| column | what goes in it |
|---|---|
| `list` | which list the row belongs to: `food` or `exercise` |
| `name` | the food or exercise, e.g. `Porridge`, `Press-ups` |
| `group` | food: one of `Protein`, `Carbs`, `Veg`, `Fruit`, `Dairy`, `Fats`; exercise: `push`, `pull`, `legs` or `core` |
| `styles` | optional: ways it is made or done |
| `place` | optional: where (e.g. home, gym) |
| `kit` | optional: what's needed |

A row needs at least `list` and `name`. When it is read, a name that's new (case doesn't matter) is added to that list. For a name that's already there, only its empty fields are filled, and nothing is overwritten. This tab is read by a one-off job that backs up first. Rows added after the job has finished may not be picked up until the owner or Claude runs it again, so tell the owner when you add rows here.

## Don't touch

- **The `items` tab.** It's the site's own data. Never edit, sort or delete anything in it.
- **The packed Docket cell** (the owner's `todo` cell on the people tab: one long line of JSON). Never edit it by hand. One wrong character breaks the whole Docket. Always use `docket_inbox`.
- The `backup_…` tabs: they're the only way back. Leave them alone.
- Any other tab, and the header rows of `docket_inbox` and `docket_seed_28nov`.

Don't copy the spreadsheet's address, people's names, emails or anything private into a chat or a document.

## Example rows to copy

`docket_inbox` (columns: title, replaces, note):

| title | replaces | note |
|---|---|---|
| Book the car service | | add a task |
| Water the plants | | add a task (then ask the owner to set it to repeat every Sunday) |
| Stretch | | add a task (then ask the owner to set it before Shower) |
| | Old shopping list | delete one item |
| | Call the bank \| Post the parcel | delete two items |
| Pay the gas bill | Pay bills | replace one item, same place in the list |

`docket_seed_28nov` (columns: list, name, group, styles, place, kit):

| list | name | group | styles | place | kit |
|---|---|---|---|---|---|
| food | Porridge | Carbs | with honey | home | |
| exercise | Press-ups | push | slow | home | mat |
