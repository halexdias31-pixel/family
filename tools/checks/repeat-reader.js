/* @family. — tools/checks/repeat-reader.js ONE REPEAT (owner, 9 Dec: "Repeat is ONE detail any task can have, the same everywhere"; "every 5 hours
   from 09:00 gives 09:00, 14:00, 19:00, 00:00, 05:00…; with no start time chosen, it's anchored at 00:00 at the start of the day (00:00, 05:00,
   10:00, 15:00, 20:00)"). Two parts. THE ONE READER: no file of js/ or backend/ reads a task's repeat fields (`every`, `unit`, `rrule`,
   `repeat`) or parses an RRULE's FREQ except js/shared-time.js repeatRead_/repeatWrite_ (and the places named below with why). THE ANCHOR, run
   as the shared code runs (tools/lib/backend-vm.js): repeatAt_ and tickOccur_ give the owner's own examples, a chosen start anchors there, no
   start anchors at 00:00, and every 8 hours (no start) is 00:00, 08:00, 16:00. Planted: a second repeat parser; the anchor at
   1970 instead of 00:00 of the day; a chosen start ignored. because: should.once+word:time */
'use strict';
const FIELD = /(?:\.|\[['"])(every|unit|rrule|repeat)\b(?!\s*\()|FREQ=\(/g;
/* WHERE ELSE A REPEAT FIELD IS NAMED, AND WHY (each a substring of its line). */
const OK_ = {
  'js/shared-time.js': [['repeatCal_ = ', 'the calendar test repeatRead_ asks'], ['const n = repeatSrc_(x).unit ? null : repeatRead_(x)', 'tickTyped_: the old form into the typed fields, by the one reader and writer'], ['const rk = (T.repeat', 'taskStd_: the old repeat fields into the one `repeat` (owner, 11 Dec)'], ['if (rk.length) { const r = {}', 'taskStd_: the old repeat fields into the one `repeat`'], ["else if (had('repeat')", 'taskStd_: an empty old repeat word dropped'], ['taskHas_(it.repeat) && !repeatObj_(it.repeat)', 'taskStdFaults_: a repeat not in its one form'], ['else if (typeof x.repeat === \'string\')', 'taskStd_: an old repeat word through the one reader and writer'], ['(T.repeat || []).forEach(gone)', 'taskStd_: the old repeat fields gone once in `repeat`'], ['else if (x.repeat) left.push', 'tickTyped_: an unread old word kept as words']],
  'backend/post-booking-shape.gs': [['it.rrule', 'a booking request\'s rule checked and kept (lessons)']],
  'backend/post-booking.gs': [['rrule', 'a booking request\'s rule (lessons)']],
  'backend/store-lessons.gs': [['o.rrule', 'a lesson row\'s rule moved to and from its stored `hours` (lessonEveryPure_ reads it by repeatRead_)'], ['ls.rrule', 'a lesson row\'s rule on its storage names']] };
function text(read, tracked, plant) {
  const out = [], files = tracked.filter(f => f.split('/').length === 2 && ((f.startsWith('js/') && f.endsWith('.js') && f !== 'js/kinds.js' && f !== 'js/core.js') || (f.startsWith('backend/') && f.endsWith('.gs') && !f.startsWith('backend/access-job-') && f !== 'backend/cards-gen.gs' && f !== 'backend/constants.gs')));
  if (!files.includes('js/shared-time.js')) return ['js/shared-time.js is not tracked'];
  files.forEach(f => {
    let src = read(f); if (plant && plant.file === f) src += '\n' + plant.add;
    const L = src.split('\n'), a = f === 'js/shared-time.js' ? L.findIndex(l => /^function repeatRead_\(/.test(l)) : -1, b = a >= 0 ? L.findIndex((l, i) => i > a && /^function repeatAt_\(/.test(l)) : -1;
    if (f === 'js/shared-time.js' && (a < 0 || b < 0)) out.push('js/shared-time.js has no repeatRead_ ... repeatAt_ block');
    L.forEach((line, i) => {
      if (a >= 0 && i >= a && i < b) return;
      const code = line.replace(/\/\*.*?\*\//g, '').replace(/\/\*.*$/, '').replace(/^\s*\*.*$/, '').replace(/\/\/.*$/, '').replace(/'(?:\\.|[^'\\])*'(?!\])/g, "''")
        .replace(/\b(ITEM_KINDS|v)\.(every|unit)\b/g, '').replace(/\)\.unit\b/g, ')'); FIELD.lastIndex = 0; /* the kinds' own lists and a field's unit are not a repeat */
      if (!FIELD.test(code) || (OK_[f] || []).some(([h]) => line.indexOf(h) >= 0)) return;
      out.push(f + ':' + (i + 1) + ' reads a repeat field outside the one reader (js/shared-time.js repeatRead_): ' + line.trim().slice(0, 120)); });
  });
  return out;
}
function anchor(plant) {
  const B = require('../lib/backend-vm.js').load({ at: true }), $ = c => B.$('(() => {' + c + '})()'), out = [];
  if (plant && plant.code) $(plant.code);
  const at = (x, cyc, nows) => JSON.parse($('const x = ' + JSON.stringify(x) + '; return JSON.stringify(' + JSON.stringify(nows) + '.map(n => { const a = repeatAt_(x, n); return a == null ? null : tickIso_(a).slice(11); }));'));
  const occ = (x, cyc, from, to) => JSON.parse($('return JSON.stringify(tickOccur_(' + JSON.stringify(x) + ', tickMin_(' + JSON.stringify(from) + '), tickMin_(' + JSON.stringify(to) + ')).map(m => tickIso_(m).slice(11)));'));
  const eq = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) out.push(what + ': ' + JSON.stringify(got) + ', not ' + JSON.stringify(want)); };
  const fromNine = { every: 5, unit: 'hour', when: '2026-12-01T09:00' }, noStart = { every: 5, unit: 'hour' };
  eq('every 5 hours from 09:00', at(fromNine, [], ['2026-12-01 09:10', '2026-12-01 14:10', '2026-12-01 19:10', '2026-12-02 00:10', '2026-12-02 05:10']), ['09:00', '14:00', '19:00', '00:00', '05:00']);
  eq('every 5 hours from 09:00 (its occurrences)', occ(fromNine, [], '2026-12-01T09:00', '2026-12-02T05:00'), ['09:00', '14:00', '19:00', '00:00', '05:00']);
  eq('every 5 hours, no start', at(noStart, [], ['2026-12-02 00:10', '2026-12-02 05:10', '2026-12-02 10:10', '2026-12-02 15:10', '2026-12-02 20:10', '2026-12-02 23:59', '2026-12-03 00:10']), ['00:00', '05:00', '10:00', '15:00', '20:00', '20:00', '00:00']);
  eq('every 8 hours, no start: from 00:00 (no parts of the day)', at({ every: 8, unit: 'hour' }, [], ['2026-12-02 01:00', '2026-12-02 09:00', '2026-12-02 17:00']), ['00:00', '08:00', '16:00']);
  eq('every 8 hours from 09:00', at({ every: 8, when: '2026-12-01T09:00' }, [], ['2026-12-02 08:59', '2026-12-02 09:00', '2026-12-02 17:30']), ['01:00', '09:00', '17:00']);
  eq('daily from 07:30', at({ every: 1, unit: 'day', when: '2026-12-01T07:30' }, [], ['2026-12-02 07:00', '2026-12-02 08:00']), ['07:30', '07:30']);
  /* one writer: what repeatWrite_ writes, repeatRead_ reads back the same */
  const rt = $('return JSON.stringify([{ every: 8 }, { every: 1, unit: "day" }, { every: 1, unit: "week" }, { every: 16 }, { every: 5, unit: "hour" }, { rrule: "FREQ=MONTHLY;BYMONTHDAY=25" }, { every: 2, unit: "week", on: ["MO"] }, { repeat: "daily" }].map(x => { const r = repeatRead_(x), y = repeatWrite_({}, r), b = repeatRead_(y); return JSON.stringify(r) === JSON.stringify(b) ? "" : JSON.stringify([x, y, r, b]); }).filter(Boolean));');
  if (rt !== '[]') out.push('a repeat does not round-trip through repeatWrite_: ' + rt);
  return out;
}
module.exports = { fail: 'a repeat is read a second way, or not anchored at its chosen start (else 00:00)', pass: 'one repeat reader (repeatRead_), anchored at the chosen start, else at 00:00 of the day',
  run: (read, tracked, p) => text(read, tracked, p).concat(anchor(p)),
  breaks: [{ what: 'a second repeat parser', file: 'js/learn.js', add: 'const everyTwo_ = x => Math.floor(+x.every) * 2;' },
    { what: 'no start anchored at 1970, not 00:00 of the day', code: 'const was = repeatAt_; repeatAt_ = (x, n) => { const r = repeatRead_(x), t = tickMin_(n); return whenRead_(x).start ? was(x, n) : Math.floor(t / r.min) * r.min; };' },
    { what: 'a chosen start ignored', code: 'const was = repeatAt_; repeatAt_ = (x, n) => was(Object.assign({}, x, { when: null }), n);' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const tracked = require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(f => f && fs.existsSync(path.join(ROOT, f)));
  const f = module.exports.run(read, tracked); f.forEach(x => console.error('repeat-reader: ' + x));
  module.exports.breaks.forEach(b => { if (!module.exports.run(read, tracked, b).length) { f.push(b.what); console.error('repeat-reader: planted break not caught: ' + b.what); } });
  console.log('repeat-reader: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
