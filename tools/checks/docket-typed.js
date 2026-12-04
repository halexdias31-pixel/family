/* @family. — tools/checks/docket-typed.js ONE TASK KIND (owner, 3 Dec), on a neutral fixture through js/shared-time.js: every typed field
   (dkTypedOf_) is a field of docket.json and shows on the pill when filled; a field holds only its type (dkTypeBad_); the old form moves into
   the typed fields (dkTyped_) with what does not parse kept as words and named; one repeat rule (every N parts; 8h, daily, weekly read as
   1, 3, 21); one list rule (the next item each time it comes back); one order (fixed times at their time, the rest as stored); no done flag
   (done is the person's tap records). Run in-process by tools/check.js, which first plants each break and fails unless caught. because: should.once+persons */
'use strict';
const fs = require('fs'), path = require('path');
let V;
const NOW = '2026-12-03 13:00';
const FULL = { title: 'Essay', date: '2026-12-04', time: '23:59', minutes: 30, every: 3, people: ['P1', 'P2'], placeId: 'pl1', list: ['one', 'two'], link: 'https://example.org/a', subject: 'maths', level: 'gcse', start: '2026-12-01T06:00' };
function judge(f) {
  const out = [], K = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/settings/kinds/docket.json'), 'utf8')), have = K.list.fields.map(x => x.f);
  f.dkTypedOf_().forEach(([n, fld]) => { if (have.indexOf(fld) < 0) out.push('typed field ' + n + ' is not a docket field'); });
  if (f.dkTypedOf_().length !== 11) out.push('not eleven typed fields');
  if (have.indexOf('done') >= 0) out.push('a done flag is stored');
  f.dkCycleSet_({ cycle: ['06:00', '12:00', '18:00'] });
  const pill = f.dkPillText_(FULL, NOW, { pl1: 'Hall' });
  ['Essay', '2026-12-04', '23:59', '30', 'every day', 'P1', 'Hall', 'https://example.org/a', 'maths', 'gcse'].forEach(w => { if (pill.indexOf(w) < 0) out.push('the pill lacks ' + w); });
  if (!/one|two/.test(pill)) out.push('the pill lacks the list item');
  if (f.dkTypeBad_(FULL).length) out.push('a good task is called bad: ' + f.dkTypeBad_(FULL).join(', '));
  const bad = f.dkTypeBad_({ title: 'x', time: 'noon', minutes: 'ten', link: 'not a url', people: ['Ann Smith'], every: 0.5 });
  ['time', 'minutes', 'link', 'people', 'repeat'].forEach(n => { if (bad.indexOf(n) < 0) out.push('a ' + n + ' of the wrong type passes'); });
  const r = f.dkTyped_({ title: 'Read', repeat: '8h', note: 'see https://example.org/b soon', date: '2026-12-04T23:59', options: ['a', 'b'], until: 'Friday', before: ['meal'], course: 'Portfolio' });
  const T = r.task;
  if (T.every !== 1 || T.repeat || T.date !== '2026-12-04' || T.time !== '23:59' || T.link !== 'https://example.org/b' || JSON.stringify(T.list) !== '["a","b"]') out.push('the old form did not move into the typed fields: ' + JSON.stringify(T));
  ['note', 'until', 'before', 'course', 'options'].forEach(k => { if (k in T) out.push('old field ' + k + ' kept'); });
  ['soon', 'Friday', 'Portfolio'].forEach(w => { if (T.title.indexOf(w) < 0) out.push('"' + w + '" lost, not kept as words'); });
  if (T.title.indexOf('meal') >= 0) out.push('an ordering key kept as words');
  if (r.left.length !== 3) out.push('the unparsed values are not all named: ' + r.left.join(' | '));
  if (f.dkTypeBad_(T).length) out.push('a migrated task holds a wrong type');
  if (f.dkEvery_({ repeat: 'daily' }) !== 3 || f.dkEvery_({ repeat: 'weekly' }) !== 21 || f.dkEvery_({ again: true }) !== 1 || f.dkEvery_({ rrule: 'FREQ=DAILY;INTERVAL=2' }) !== 6) out.push('the repeat rule is not every N parts');
  const L = { title: 'L', every: 1, list: ['a', 'b', 'c'], start: '2026-12-03T06:00' };
  if (f.dkOption_(L, '2026-12-03 07:00') !== 'a' || f.dkOption_(L, '2026-12-03 13:00') !== 'b' || f.dkOption_(L, '2026-12-03 19:00') !== 'c' || f.dkOption_(L, '2026-12-04 07:00') !== 'a') out.push('the list does not show the next item each time it comes back');
  const it = [{ title: 'b' }, { title: 'late', time: '20:00', date: '2026-12-03' }, { title: 'a' }, { title: 'early', time: '09:00', date: '2026-12-03' }];
  if (f.dkOrder_(it, [0, 1, 2, 3], NOW).map(i => it[i].title).join() !== 'early,b,a,late') out.push('not one order: ' + f.dkOrder_(it, [0, 1, 2, 3], NOW).map(i => it[i].title).join());
  /* ONE PILL, UNIFORM (owner, 4 Dec): title in sentence case, then its text with its own lines, then the fields; no internal key, no raw value. */
  const P = f.dkPillText_({ title: 'MORNING ROUTINE\nStretch first.\nSection two\nThen walk.', every: 1, minutes: 5 }, NOW, {});
  if (P.split('\n')[0] !== 'Morning routine') out.push('the title is not its first line in sentence case: ' + P.split('\n')[0]);
  if (P.split('\n').indexOf('Section two') < 0) out.push('the text lost its own lines');
  if (!/\nEvery part · 5 min$/.test(P)) out.push('the fields are not one line of values: ' + JSON.stringify(P.split('\n').pop()));
  if (/ — |every 1\b/.test(P)) out.push('a raw key or the old separator shows');
  const U = f.dkUnparent_([{ title: 'Group — before *', every: 1, doneOn: 'x', marks: ['m'] }, { title: 'A\nfirst', every: 1, doneOn: 'x', marks: ['m'] }, { title: 'B\nsecond', every: 1, doneOn: 'x', marks: ['m'], tracks: ['2@06:00=p'] }, { title: 'Tidy — before one-offs', every: 1 }]);
  if (U.map(x => x.title).join('|') !== 'A\nfirst|B\nsecond|Tidy') out.push('a leftover parent or an ordering key stays: ' + U.map(x => x.title).join('|'));
  if (U.some(x => 'doneOn' in x || 'marks' in x) || U[0].every !== 1 || !U[1].tracks) out.push('a step keeps a copied field or lost its own');
  const Fl = f.dkFlat_([{ title: 'G', every: 1, doneOn: 'x', steps: ['a', 'b'] }]);
  if (Fl.length !== 2 || Fl.some(x => 'doneOn' in x) || Fl[0].every !== 1) out.push('the flatten keeps a parent or copies its own fields: ' + JSON.stringify(Fl));
  return out;
}
const NAMES = ['dkUnparent_', 'dkFlat_', 'dkTypedOf_', 'dkCycleSet_', 'dkPillText_', 'dkTypeBad_', 'dkTyped_', 'dkEvery_', 'dkOption_', 'dkOrder_'];
module.exports = {
  run: (text, tracked, plant) => {
    if (!V) { const vm = require('../lib/backend-vm.js').load(); V = {}; NAMES.forEach(n => { V[n] = vm.$(n); }); }
    return judge(plant ? plant.plant(V) : V);
  },
  breaks: [
    { what: 'a field missing from the pill', fn: f => Object.assign({}, f, { dkPillText_: (it, now, n) => f.dkPillText_(Object.assign({}, it, { link: '' }), now, n) }) },
    { what: 'a typed field dropped', fn: f => Object.assign({}, f, { dkTypedOf_: () => f.dkTypedOf_().slice(1) }) },
    { what: 'any type passes', fn: f => Object.assign({}, f, { dkTypeBad_: () => [] }) },
    { what: 'a note dropped', fn: f => Object.assign({}, f, { dkTyped_: x => { const y = Object.assign({}, x); delete y.note; return f.dkTyped_(y); } }) },
    { what: 'daily as every part', fn: f => Object.assign({}, f, { dkEvery_: x => (x && x.repeat === 'daily' ? 1 : f.dkEvery_(x)) }) },
    { what: 'the list stands still', fn: f => Object.assign({}, f, { dkOption_: x => (x.list || [])[0] || '' }) },
    { what: 'raw every and the dash', fn: f => Object.assign({}, f, { dkPillText_: (it, now, n) => f.dkPillText_(it, now, n).replace('every part', 'every 1').replace(/\n(?=[^\n]*$)/, ' — ') }) },
    { what: 'title in capitals', fn: f => Object.assign({}, f, { dkPillText_: (it, now, n) => String(it.title || '').split('\n')[0] + '\n' + f.dkPillText_(it, now, n).split('\n').slice(1).join('\n') }) },
    { what: 'lines run together', fn: f => Object.assign({}, f, { dkPillText_: (it, now, n) => f.dkPillText_(it, now, n).replace(/\n/g, ' ') }) },
    { what: 'the parent kept', fn: f => Object.assign({}, f, { dkUnparent_: x => x }) },
    { what: 'the flatten keeps its parent', fn: f => Object.assign({}, f, { dkFlat_: x => [{ title: 'G' }].concat(f.dkFlat_(x)) }) },
    { what: 'order by stored place only', fn: f => Object.assign({}, f, { dkOrder_: (it, s) => s.slice() }) }].map(b => ({ what: b.what, plant: b.fn })),
  fail: 'the Docket task is not one kind with typed fields, one repeat, one list and one order',
  pass: 'the Docket task is one kind with typed fields, one repeat, one list and one order'
};
