/* @family. — tools/lib/derived-lists.js A SCHEMA LIST WORKED OUT FROM ITS SOURCES, NEVER TYPED (owner, 25 Dec: nothing arbitrary where it can
   be derived; docs/arbitrary-audit.md item 13). schema.json `lists.<name>` = { "source": "derived:<name>" } is filled here:
     age   every whole age from the youngest in school to the age of majority, then the adult token. The age of majority is settings.json
           laws.majority.age (world:legislation); the school years, first to last, are settings.json iscedLevels school.<country>.years plus
           Reception (schoolYear.isced's first upTo, year 0), so the youngest age is majority − the number of school years (18 − 14 = 4 in
           England). The adult token is the stored value ageRank_ reads as Infinity (js/shared-country.js). */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const ADULT = 'Adults'; /* a stored value (people sheets hold it), read by ageRank_; its words on screen come from ageOut_ */
function age(settings) {
  const V = k => (settings[k] || {}).value, maj = V('laws').majority.age, SY = V('schoolYear'), country = SY.country.toLowerCase();
  const years = V('iscedLevels').school[country === 'gb' ? 'uk' : country].years.map(y => y.year), first = Math.min(SY.isced[0].upTo, ...years), last = Math.max(...years);
  const youngest = maj - (last - first + 1);
  if (!(youngest > 0)) throw new Error('derived-lists: no youngest school age from laws.majority and the school years');
  return Array.from({ length: maj - youngest + 1 }, (_, i) => String(youngest + i)).concat(ADULT);
}
/* currency: the one settings.json currency (ISO 4217), never a second list */
const currency = settings => [settings.currency.value];
/* THE DAYS OF THE WEEK (ISO 8601: Monday first) as [id, name]: each name Intl's English long weekday (CLDR), the stored form; each id its
   shortest lowercase prefix no other day shares (m, tu, w, th, f, sa, su). Nothing typed. */
function days() {
  const DAY_MS = 864e5, mon = (() => { let t = 0; while (new Date(t).getUTCDay() !== 1) t += DAY_MS; return t; })(); /* ECMAScript: getUTCDay 1 is Monday */
  const names = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat('en', { weekday: 'long', timeZone: 'UTC' }).format(new Date(mon + i * DAY_MS)));
  return names.map(n => { const l = n.toLowerCase(); let k = 1; while (names.some(o => o !== n && o.toLowerCase().startsWith(l.slice(0, k)))) k++; return [l.slice(0, k), n]; });
}
const MAKE = { age, currency };
/* the schema's lists with every derived one filled; read(f) reads a repo file (default: from disk) */
function lists(S, read) {
  read = read || (f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
  let settings = null; const out = {};
  for (const [k, L] of Object.entries(S.lists || {})) {
    const m = L && typeof L.source === 'string' && /^derived:(\w+)$/.exec(L.source);
    if (m && MAKE[m[1]]) { settings = settings || JSON.parse(read('data/settings/settings.json')); out[k] = MAKE[m[1]](settings); } else out[k] = L;
  }
  return out;
}
module.exports = { lists, age, currency, days, ADULT };
