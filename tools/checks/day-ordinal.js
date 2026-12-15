/* @family. — tools/checks/day-ordinal.js THE DAY OF THE MONTH IS AN ORDINAL (owner, 13 Dec: "14th", "1st", "2nd", "3rd", "22nd", not "14"):
   js/learn.js dayOrd_, run on the site's English words (data/settings/words.json day-ord-*), says each day 1..31 as its ordinal; and the
   `when` type's day part (tickDetailMore_, cards and Finder alike) says its day through it. A rule of tools/ci.js. */
'use strict';
const vm = require('vm');
const WANT = { 1: '1st', 2: '2nd', 3: '3rd', 4: '4th', 11: '11th', 12: '12th', 13: '13th', 14: '14th', 21: '21st', 22: '22nd', 23: '23rd', 31: '31st' };
function run(text, tracked, plant) {
  const F = (plant && plant.files) || {}, rd = f => (f in F ? F[f] : text(f)), js = rd('js/learn.js'), words = JSON.parse(rd('data/settings/words.json')).words, out = [];
  const def = (require('../lib/date-tags.js').ORD.exec(js) || [''])[0];
  if (!def) return ['js/learn.js has no dayOrd_ (the day of the month as an ordinal)'];
  const c = { Intl, Map, locale_: () => 'en-GB', sayRaw_: o => String(words[o.w] || '').replace(/\{(\w+)\}/g, (m, k) => o.vars[k]) };
  try { vm.runInNewContext(def + '\nthis.f = dayOrd_;', c); } catch (e) { return ['dayOrd_ does not load: ' + e.message]; }
  Object.keys(WANT).forEach(n => { const got = c.f(+n); if (got !== WANT[n]) out.push('day ' + n + ' said ' + JSON.stringify(got) + ', not ' + WANT[n]); });
  { const t = require('../lib/date-tags.js').tags(js, words, Date.UTC(2027, 0, 7)); if (t instanceof Error || t[1] !== '7th') out.push('a date\'s day tag (js/learn.js dateTags_) is ' + JSON.stringify(t instanceof Error ? t.message : t[1]) + ', not its ordinal 7th'); }
  return out;
}
const R = require('../lib/words-file.js').reader(f => { try { return require('fs').readFileSync(require('path').join(__dirname, '..', '..', f), 'utf8'); } catch (e) { return ''; } });
const L = R('js/learn.js'), W = R('data/settings/words.json');
module.exports = { run, breaks: [
  { what: 'every day said "th"', files: { 'data/settings/words.json': W.replace('"day-ord-one": "{n}st"', '"day-ord-one": "{n}th"') } },
  { what: 'the day part said as a bare number', files: { 'js/learn.js': L.replace("dayOrd_(+fmtWhen_(m * 6e4, { day: 'numeric'", "String(+fmtWhen_(m * 6e4, { day: 'numeric'") } }],
  fail: 'the day of the month is not said as an ordinal (14th, 1st, 22nd)', pass: 'the day of the month said as an ordinal, on cards and in the Finder' };
