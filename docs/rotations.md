# Rotations: one mechanism

A rotation is **a task that picks from a list**. The task says which list it picks from and how many items it picks. The list holds the items, and each item carries its constraints as data. Nothing about food, exercise or reading is written in code.

## Today (7 Dec): three mechanisms, all driven by time

| Form | Where | Position |
|---|---|---|
| `rotate` + `of` (pools: food, exercise rows from the backend, `TICK_POOLS`) | js/shared-time.js `tickRot_`, `tickRotAll_` | occurrences since the task's start (`tickCount_`) mod the group's length; `bought` rows first; `lead`/`share` styles |
| `list` / `options` on a task | `tickOption_` | `tickCount_ / every` mod the list's length |
| `select: reading?plan=<id>&by=n&from=<read>&ticked` over rows of kind `reading` (since reading-rows-9dec; once `tracks` + `plans`) | `tickSelect_`, `tickReading_` | `from` plus the task's ticks, never time |

**Current behaviour, confirmed:** no tick moves anything ("POSITION BY TIME", `tickCount_`). A reading that is not ticked does **not** repeat: the next block or day shows the next chapter anyway. The owner wants the opposite, so this is the first thing to change. On 7 Dec his three plans were set by hand to Genesis 3, Job 2 and Didache 10 (owner-reading-7dec) because time had moved them past what he had read.

Live faults that come from this split:
- The reading task draws one card per track entry ("9@00:00=bible-year" ×9), so the owner sees nine numbered, empty cards ("· 4", "· 5", …). The hand-typed `parts` ([file, 1, chapters]) can disagree with the files.
- Food and exercise exist twice, as pool rows in a tab and as a task's typed `picks`.

**Shipped first (7 Dec, reading-ticks):** a reading plan's place is `read` (the chapters read before, set once by owner-reading-ticks-7dec) plus its card's ticks since (js/shared-time.js `tickPlanN_`). The reading task is one card per plan, with the passage in full. tools/checks/reading-ticks.js checks that an unticked chapter repeats tomorrow and that one tick moves it on by one.

## The one mechanism

```
task:  { title, repeat, picks: { from: <list id>, n: <how many>, per: "cycle" } }
list:  { id, items: [ { name, ...constraints } ], order?: "published" }
```

- **The position is the attempt record.** A list's next item is the first item after the last one *ticked* (attempt records, item 5h). An item shown but not ticked is shown again. Time only decides *when* the task is due, never *which* item it shows.
- **Each pick is its own card**, with its item's full body. The card is named for the list and the item ("Bible: Genesis 3"), never "· N". A pick with no body is an error that the checks catch, not an empty card.

### Reading
- The lists `bible-year`, `wisdom` and `fathers` are **derived** from the repository's texts in published order (data/texts/index.json, tools/lib/texts.js). Each item is one chapter: `{ name: "Genesis 3", text: "bible/web/01-genesis", ch: 3 }`. There are no hand-typed chapter counts.
- The reading task picks one item from each of the three lists per owner cycle: three cards (Bible, Wisdom, Fathers), each showing its passage in full.
- The migration turns the cell's `plans` and `tracks` into `picks`, and each plan's position into an attempt record for its last-read chapter. It starts from the positions the owner gave on 7 Dec.

### Food
One list, `food`. Each item says:
- `cycles`: the owner's day parts it suits (1 breakfast, 2 lunch, 3 dinner). Breakfast has no beef and no fish.
- `goes`: the groups it combines with (protein, carb, veg, fruit, fat).
- `buy`: `bulk` or `perishable`.

A meal picks one item per group that suits this cycle and goes together. Items bought or ticked recently score first (perishables before bulk), so food that was bought is used up. The data is the owner's current picks (Chicken, Beef mince, Rice, Pasta, Greek yoghurt, Milk, Broccoli, Peppers, Banana, Apple, Olive oil, Mixed nuts) with their constraints filled in once.

### Exercise
One list, `exercise`. Each item has `muscles` (push, pull, legs, core). A session picks one item per muscle group. Within a group it takes the item ticked least recently, so the groups stay balanced and the exercises vary. The data is the owner's current picks (Push-ups, Overhead press, Pull-ups, Helms row, Squats, Lunges, Sit-ups, Plank).

## The rule in code
One pure function, `pickNext_(task, list, attempts, cycle)`, shared by the site and the backend (js/shared-*.js), takes:
1. the items whose constraints fit (`cycles` holds this cycle; `goes` shares a group with the picks already made);
2. a score: recently bought or ticked first where the list says so; otherwise the least recently ticked;
3. a tie, broken by list order, which gives the published order for reading.

`tickRot_`, `tickOption_` and `tickReadings_` become callers of it, then are removed with the legacy shapes (item 5j).

## Checks (each with a planted break)
- **reading-ticks**: an unticked chapter repeats on the next cycle; a ticked one advances by exactly one. Break: position read from time.
- **reading-derived**: each plan's items equal the texts' chapters in published order. Break: a hand-typed count.
- **reading-cards**: the reading task draws exactly three cards per cycle, each with a non-empty passage and no "· N". Break: one card per track entry.
- **food-fit**: no beef or fish in cycle 1; each meal's picks share a group; a bought perishable comes first. Break: constraints ignored.
- **exercise-balance**: over 12 sessions each muscle group is picked the same number of times, give or take one, and no exercise repeats back to back within its group. Break: always the first item.
