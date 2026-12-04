/* @family. — js/shared-when.js THE ONE TIME MODEL (owner, 3 Dec; fact `site`: a thing's time is a day and a part of that day as each person in
   its set has it): a moment, as its local ISO minute, read as { day, part } against a person's day-part bounds (sorted 'HH:MM' starts). A
   moment before the first bound is the last part of the day before, so a day runs from its first part to the next first part. The keeper's
   bounds are SHARED_SETTINGS.keeperDay.bounds (derived by tools/keeper-day.js); no other clock or window is kept (tools/checks/one-clock.js).
   A piece of the code both sides run (backend/files.json takes js/shared*.js by the glob). Pure: each person reads the same. because: site.holds+keeper+persons */
/* because: site.holds (a time is a day and a part of that day as the person has it) */
function whenOf_(iso, bounds) {
  const s = String(iso || ''), day = s.slice(0, ISO_DAY_LEN), hm = s.slice(ISO_DAY_LEN + 1, ISO_MIN_LEN) || '00:00', b = (Array.isArray(bounds) && bounds.length ? bounds : ['00:00']).map(String).sort();
  const n = b.filter(x => x <= hm).length;
  if (n) return { day: day, part: n };
  const t = Date.parse(day + 'T00:00Z') - 864e5; // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
  return { day: new Date(t).toISOString().slice(0, ISO_DAY_LEN), part: b.length }; // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
}
/* THE KEEPER'S DAY AND PART for a local ISO minute. because: keeper (the day equal parts from 00:00, every person's start, derived) */
const keeperWhen_ = iso => whenOf_(iso, SHARED_SETTINGS.keeperDay.bounds);
/* THE SAME DAY AND PART: two moments one person has as one time. because: site.holds */
const samePart_ = (a, b) => a.day === b.day && a.part === b.part;
