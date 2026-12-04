/* @family. — tools/checks/one-format.js ONE SHAPE FOR A DAY, A TIME, A LENGTH OF TIME AND A RUN OF DAYS (owner, 4 Dec; settings.json
   choices.format): the shared formatter (js/shared-country.js) says each in one way, "Wed 9 Dec", "18:00", "120 min", "Wed 9 Dec – Fri 11 Dec",
   a count's word by the count; no other file formats a day or time itself (Intl.DateTimeFormat, toLocale*String) or picks a plural by hand.
   Run in the backend as it runs (tools/lib/backend-vm.js, its fixed day in 2026); each break is planted and must be caught.
   because: site.form (every thing the site shows, said in one shape) */
'use strict';
let B;
const SAYS = [['fmtDmy_("2026-12-09")', 'Wed 9 Dec'], ['fmtDmy_("2027-01-01")', 'Fri 1 Jan 2027'], ['fmtDmy_("09/12/2026")', 'Wed 9 Dec'],
  ['fmtDate("2026-12-09")', 'Wed 9 Dec'], ['fmtTime_("6pm")', '18:00'], ['fmtTime_("9")', '09:00'], ['fmtMins_(120)', '120 min'],
  ['fmtRange_("2026-12-09", "2026-12-11")', 'Wed 9 Dec – Fri 11 Dec'], ['plural_(1, "lesson")', 'lesson'], ['plural_(2, "lesson")', 'lessons']];
const HAND = [/\bIntl\.DateTimeFormat\b|\.toLocale(?:Date|Time)?String\(/, /=== 1 \? ['"][ a-z]+['"] : ['"][ a-z]+s['"]/];
const OWN = /^(js\/shared-country\.js|js\/core\.js|backend\/constants\.gs)$/;
function faults(text, tracked, plant) {
  B = B || require('../lib/backend-vm.js').load();
  const out = [], over = (plant && plant.fn) || '';
  SAYS.forEach(([e, want]) => { const got = B.$('(() => { ' + over + ' return ' + e + '; })()'); if (got !== want) out.push(e + ' says ' + JSON.stringify(got) + ', not ' + JSON.stringify(want)); });
  const files = tracked.filter(f => /^(js|backend)\/[^/]+\.(js|gs)$/.test(f) && !OWN.test(f) && !/^backend\/access-job-/.test(f)).map(f => [f, text(f)]);
  if (plant && plant.file) files.push(plant.file);
  files.forEach(([f, s]) => String(s).split('\n').forEach((l, i) => { const c = l.replace(/\/\/.*|\/\*.*?\*\//g, '');
    if (HAND.some(r => r.test(c))) out.push(f + ':' + (i + 1) + ' formats by hand: ' + l.trim().slice(0, 100)); }));
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(text, tracked, plant),
  breaks: [
    { what: 'a day as 09/12/26', fn: 'const fmtDmy_ = d => "09/12/26";' },
    { what: 'a 12-hour time', fn: 'const fmtTime_ = t => "6:00 pm";' },
    { what: 'a length as mins', fn: 'const fmtMins_ = n => n + " mins";' },
    { what: 'a hand date format', file: ['js/x.js', "const d = new Date().toLocaleDateString('en-GB');"] },
    { what: 'a hand plural', file: ['backend/x.gs', "const w = n + (n === 1 ? ' hour' : ' hours');"] }],
  fail: 'say each day, time, length of time and count through js/shared-country.js',
  pass: 'every day, time, length of time and count said in one shape'
};
