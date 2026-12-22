/* @family. — js/shared-age.js CHILDREN SEE LESS ONLY BY AGE RATING (owner, 22 Dec, owner.json "People, sharing and privacy"): a record whose
   `age_rating` (data/settings/schema.json kinds.task.details) is a number of years is hidden from a person under that age, counted from their
   birthday; a person whose age is not known is not shown to be old enough, so it is hidden from them too (a guest included). Nothing else
   about being a child hides anything. Both sides run it (backend/files.json js/shared*.js): backend/items.gs taskMaySee_ sends no such row,
   js/access.js sees_ draws none. tools/checks/age-rating.js. because: owner */
const AGE_RATING_F = 'age_rating';
/* PURE: a person's whole years on `now` from their birthday's year, month and day (numbers or text); null when any is missing. */
function ageFromParts_(y, m, d, now) {
  const b = new Date(+y, +m - 1, +d); if (!(+y > 0) || isNaN(b.getTime()) || b.getDate() !== +d) return null; /* a real day of a real month */
  const n = now || new Date(), a = n.getFullYear() - b.getFullYear();
  return n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate()) ? a - 1 : a;
}
/* PURE: is this record hidden from a person of this age (whole years, or null when not known)? */
function ageRatedOut_(x, age) {
  const r = +((x || {})[AGE_RATING_F]);
  return r > 0 && !(age != null && age >= r);
}
