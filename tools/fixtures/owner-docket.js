/* @family. — tools/fixtures/owner-docket.js THE OWNER'S DOCKET SHAPES, ANONYMISED (refactor 3b, 7 Dec): every form of item his real Docket holds,
   with made-up words: rotating lines (food, exercise, `of: "*"`), a reading with tracks and plans, a prayer with steps, repeats by parts, by
   days, weekly as 21 parts, an RRULE with real dates (rent), timed events out, prefixed one-offs ("Car:", "Tool:", "Money:", "Home:", "Site:"),
   a dated one-off, a `before`, a stay-and-runs item, a Shopping item with bought rows. No real name, place, link or id. `random(seed, n)`
   makes n more of every field the schema (kinds.json docket.list) holds, from a seeded generator, for the property test. */
'use strict';
const CELL = () => ({ v: 1, cycle: 'owner', plans: [{ id: 'plan-a', name: 'Plan A', parts: [['bible/web/01-genesis', 1, 50]], read: 2 }],
  lists: [{ name: 'Docket', items: [
    { title: 'Food', rotate: 'food', of: '*', every: 1, start: '2026-12-01T00:00' },
    { title: 'Exercise', rotate: 'exercise', of: '*', every: 3, start: '2026-12-01T00:00', minutes: 20 },
    { id: 'reading', title: 'Read 5 minutes', every: 3, tracks: ['1@00:00=plan-a'], minutes: 5, place: 'home' },
    { title: 'Morning prayers', every: 3, minutes: 5, steps: ['First prayer', 'Second prayer'] },
    { title: 'Throw trash away', every: 1, minutes: 5, place: 'home' },
    { title: 'Weekly service', every: 21, minutes: 120, place: 'out' },
    { title: 'Rent', start: '2026-12-01', rrule: 'FREQ=MONTHLY;BYMONTHDAY=1' },
    { title: 'Laundry', every: 6, minutes: 10, stay: true, runs: 90 },
    { title: 'Shopping', buys: 'food', bought: ['Rice'], every: 21, place: 'out', minutes: 60 },
    { title: 'Car: book the service' }, { title: 'Tool: sharpen the saw' }, { title: 'Money: send the invoice', date: '2026-12-09' },
    { title: 'Home: fix the shelf', before: ['one-offs'] }, { title: 'Site: check the menu' }, { title: 'Book dentist' },
    { title: 'Meeting', start: '2026-12-08T10:00', minutes: 60, place: 'out' }] }] });
const POOLS = { food: { spec: { list: 'food', by: 'group', share: 'styles', any: 'any', lead: 'Protein', first: 'breakfast', firstPart: 1, boughtFirst: true },
  rows: [['Eggs', 'Protein', 'breakfast,any', '1,2,3'], ['Chicken', 'Protein', 'any', '2,3'], ['Rice', 'Carbs', 'any', '2,3'], ['Oats', 'Carbs', 'breakfast', '1'], ['Broccoli', 'Veg', 'any', '2,3'], ['Apple', 'Fruit', 'any', '']]
    .map(([name, group, styles, cycles]) => ({ name, group, styles, cycles, place: 'home' })) },
  exercise: { spec: { list: 'exercise', by: 'group', balance: true }, rows: [['Push-ups', 'Push', 'chest'], ['Rows', 'Pull', 'back'], ['Squats', 'Legs', 'quads'], ['Plank', 'Core', 'abs']].map(([name, group, muscles]) => ({ name, group, muscles })) } };
/* a seeded generator (mulberry32), so a failure names its seed and repeats. */
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function random(seed, n) {
  const r = rng(seed), pick = a => a[Math.floor(r() * a.length)], out = [];
  const words = ['Wash', 'Call', 'Fix', 'Write', 'Plan', 'Tidy', 'Read', 'Walk', 'Car:', 'Home:', 'Money:'], things = ['the shelf', 'the bike', 'a note', 'the form', 'the list'];
  for (let i = 0; i < n; i++) {
    const it = { title: pick(words) + ' ' + pick(things) + ' ' + (i + 1) };
    if (r() < 0.4) it.every = pick([1, 3, 6, 21]);
    if (r() < 0.3) it.minutes = pick([5, 10, 30, 60]);
    if (r() < 0.2) it.place = pick(['home', 'out']);
    if (r() < 0.15) it.date = '2026-12-' + String(1 + Math.floor(r() * 28)).padStart(2, '0');
    if (r() < 0.1) it.start = '2026-12-0' + (1 + Math.floor(r() * 9)) + 'T' + pick(['09:00', '13:30', '18:00']);
    if (r() < 0.1) it.list = ['one', 'two', 'three'];
    if (r() < 0.05) it.steps = ['step a ' + (i + 1), 'step b ' + (i + 1)]; /* two tasks of one title are one key (learn.js learnHabit_ keys by id, else title): titles are kept unique here */
    out.push(it);
  }
  return out;
}
module.exports = { CELL, POOLS, random };
