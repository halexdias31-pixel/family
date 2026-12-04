/* @family. — tools/checks/docket-flat.js A TASK HAS NO PARTS (owner, 3 Dec: "each prayer its own item"): js/shared-time.js dkFlat_, which the
   Docket reads through and backend/access-job-docketFlat3Dec.gs writes the owner's cell with, is lossless on a neutral fixture: no item keeps
   steps; no parent is a task (owner, 4 Dec); the texts come in the plan's order (each item's steps); every step's track lands once, on its step's task;
   each step task carries its item's repeat and when and nothing else of the item's; a flat list is left as it is. Run in-process by tools/check.js,
   which first plants each break and fails unless caught. because: site.holds+persons */
'use strict';
let F;
const FIX = () => [
  { id: 'a1', title: 'Water plants' },
  { id: 'a2', title: 'Morning block', repeat: '8h', start: '2026-01-01T06:00', note: 'kept', steps: ['Stretch', 'Read', 'Walk\nslowly'], tracks: ['2@06:00=pa', '2@18:00=pb', '9@12:00=pc'] },
  { title: 'Evening block', again: true, steps: ['Rest'] },
  { id: 'a4', title: 'Post letter', date: '2026-12-03T23:59', tracks: ['1@06:00=pa'] }];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function judge(flat) {
  const out = [], src = FIX(), got = flat(FIX());
  if (!Array.isArray(got)) return ['no list back'];
  if (got.some(x => x && x.steps)) out.push('a task still holds steps');
  const want = [].concat(...src.map(x => (x.steps ? x.steps : [x.title])));
  if (!same(got.map(x => x.title), want)) out.push('texts or order changed: ' + got.map(x => x.title).join(' | '));
  const tr = [].concat(...got.map(x => x.tracks || [])).sort(), tw = [].concat(...src.map(x => (x.tracks || []).filter(t => !x.steps || +t.split('@')[0] <= x.steps.length))).sort();
  if (!same(tr, tw)) out.push('a track lost or doubled');
  const read = got.find(x => x.title === 'Read');
  if (!read || !same(read.tracks, ['2@06:00=pa', '2@18:00=pb'])) out.push('a reading not on its step\'s task');
  ['Stretch', 'Read', 'Walk\nslowly'].forEach(t => { const y = got.find(x => x.title === t);
    if (!y || y.repeat !== '8h' || y.start !== '2026-01-01T06:00') out.push('"' + t.split('\n')[0] + '" lost its repeat'); });
  const rest = got.find(x => x.title === 'Rest'); if (!rest || rest.again !== true) out.push('a no-end step lost its no end');
  if (got.some(x => x.title === 'Morning block' || x.note)) out.push('the parent, or a field of its own, is on a task');
  const ids = got.map(x => x.id).filter(Boolean); if (new Set(ids).size !== ids.length) out.push('two tasks share an id');
  if (!same(flat(got), got)) out.push('a flat list was changed');
  return out;
}
module.exports = {
  run: (text, tracked, plant) => {
    F = F || require('../lib/backend-vm.js').load().$('dkFlat_');
    return judge(plant ? plant.flat(F) : F);
  },
  breaks: [
    { what: 'steps kept', flat: f => L => L.map(x => Object.assign({}, x)) },
    { what: 'a track dropped', flat: f => L => f(L).map(x => (x.title === 'Read' ? Object.assign({}, x, { tracks: x.tracks.slice(1) }) : x)) },
    { what: 'the repeat dropped', flat: f => L => f(L).map(x => (x.title === 'Stretch' ? Object.assign({}, x, { repeat: undefined }) : x)) },
    { what: 'order changed', flat: f => L => f(L).reverse() },
    { what: 'the parent kept', flat: f => L => [{ title: 'Morning block' }].concat(f(L)) },
    { what: 'a field copied', flat: f => L => f(L).map(x => Object.assign({}, x, { note: 'kept' })) }],
  fail: 'the Docket flatten loses or changes a fact',
  pass: 'the Docket flatten makes each step its own task, with no parent'
};
