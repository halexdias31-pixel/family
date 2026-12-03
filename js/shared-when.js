/* @family. — js/shared-when.js THE ONE TIME MODEL (owner, 3 Dec; fact `site`: a thing's time is a day and a part of that day as each person in
   its set has it): a moment, as its local ISO minute, read as { day, part } against a person's day-part bounds (sorted 'HH:MM' starts). A
   moment before the first bound is the last part of the day before, so a day runs from its first part to the next first part. The keeper's
   bounds are SHARED_SETTINGS.keeperDay.bounds (derived by tools/keeper-day.js); no other clock or window is kept (tools/checks/one-clock.js).
   A piece of the code both sides run (backend/files.json takes js/shared*.js by the glob). Pure. because: site+keeper+persons */
/* because: site (a time is a day and a part of that day as the person has it) */
function whenOf_(iso, bounds) {
  const s = String(iso || ''), day = s.slice(0, 10), hm = s.slice(11, 16) || '00:00', b = (Array.isArray(bounds) && bounds.length ? bounds : ['00:00']).map(String).sort();
  const n = b.filter(x => x <= hm).length;
  if (n) return { day: day, part: n };
  const t = Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) - 864e5;
  return { day: new Date(t).toISOString().slice(0, 10), part: b.length };
}
/* THE KEEPER'S DAY AND PART for a local ISO minute. because: keeper (his day three equal parts from 05:00, derived) */
const keeperWhen_ = iso => whenOf_(iso, SHARED_SETTINGS.keeperDay.bounds);
/* THE SAME DAY AND PART: two moments one person has as one time. because: site */
const samePart_ = (a, b) => a.day === b.day && a.part === b.part;
