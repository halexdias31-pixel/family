/* @family. — tools/checks/docket-flat.js A TASK HAS NO PARTS (owner, 3 Dec: "each prayer its own item"): js/shared-time.js dkFlat_, which the
   Docket reads through and backend/access-job-docketFlat3Dec.gs writes the owner's cell with, is lossless on a neutral fixture: no item keeps
   steps; the texts come in the plan's order (each item, then its steps); every track lands once, on its step's task (else the item's); each step
   task carries its item's repeat and when; every other field stays on its item; a flat list is left as it is. Run in-process by tools/check.js,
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
  const want = [].concat(...src.map(x => [x.title].concat(x.steps || [])));
  if (!same(got.map(x => x.title), want)) out.push('texts or order changed: ' + got.map(x => x.title).join(' | '));
  const tr = [].concat(...got.map(x => x.tracks || [])).sort(), tw = [].concat(...src.map(x => x.tracks || [])).sort();
  if (!same(tr, tw)) out.push('a track lost or doubled');
  const read = got.find(x => x.title === 'Read');
  if (!read || !same(read.tracks, ['2@06:00=pa', '2@18:00=pb'])) out.push('a reading not on its step\'s task');
  ['Stretch', 'Read', 'Walk\nslowly'].forEach(t => { const y = got.find(x => x.title === t);
    if (!y || y.repeat !== '8h' || y.start !== '2026-01-01T06:00') out.push('"' + t.split('\n')[0] + '" lost its repeat'); });
  const rest = got.find(x => x.title === 'Rest'); if (!rest || rest.again !== true) out.push('a no-end step lost its no end');
  const head = got.find(x => x.title === 'Morning block');
  if (!head || head.note !== 'kept' || head.id !== 'a2' || !same(head.tracks, ['9@12:00=pc'])) out.push('the item lost a field of its own');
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
    { what: 'a field of the item lost', flat: f => L => f(L).map(x => { const y = Object.assign({}, x); delete y.note; return y; }) }],
  fail: 'the Docket flatten loses or changes a fact',
  pass: 'the Docket flatten is lossless on its fixture'
};
