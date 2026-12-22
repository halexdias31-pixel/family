/* @family. — js/shared-age.js CHILDREN SEE LESS ONLY BY AGE RATING (owner, 22 Dec, owner.json "People, sharing and privacy"): a record whose
   `age_rating` (data/settings/schema.json kinds.task.details) is a number of years is hidden from a person under that age, counted from their
   birthday; a person whose age is not known is not shown to be old enough, so it is hidden from them too (a guest included). Nothing else
   about being a child hides anything. Both sides run it (backend/files.json js/shared*.js): backend/items.gs taskMaySee_ sends no such row,
   js/access.js sees_ draws none. tools/checks/age-rating.js. because: owner */
const AGE_RATING_F = 'age_rating';
/* PURE: a person's whole years on `now` from their birthday's year, month and day (numbers or text); null when any is missing. */
function ageFromParts_(y, m, d, now) {
  const Y = +y, M = +m, D = +d; if (!(Y > 0 && M >= 1 && M <= 12 && D >= 1 && D <= 31)) return null;
  const n = now || new Date(), a = n.getFullYear() - Y;
  return n.getMonth() + 1 < M || (n.getMonth() + 1 === M && n.getDate() < D) ? a - 1 : a;
}
/* PURE: is this record hidden from a person of this age (whole years, or null when not known)? */
function ageRatedOut_(x, age) {
  const r = +((x || {})[AGE_RATING_F]);
  return r > 0 && !(age != null && age >= r);
}
