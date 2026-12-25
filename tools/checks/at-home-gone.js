/* @family. — tools/checks/at-home-gone.js NO OLD "AT HOME" VENUE WORD (25 Dec): js/shared-terms.js spaceFor once read a saved "At home" answer as
   the venue row marked takes_all_seats. No stored value can hold it: a task's place is a card id or one of the schema's own words
   (data/settings/schema.json place, ref with `also`), so the validator refuses the free word; and no code in js/ or backend/ types it again.
   Planted: the schema taking free text for a place; the word typed back into the code. A rule of tools/ci.js. */
'use strict';
const V = require('../lib/schema.js'), WORD = ['At', 'home'].join(' ');
function run(read, tracked, plant) {
  const out = [], S = JSON.parse(read('data/settings/schema.json'));
  if (plant && plant.p === 'free') S.kinds.task.details.place = { type: 'text' };
  const bad = V.validate(V.load(S), { id: 'T-0001', title: 'x', place: WORD }, 'task');
  if (!bad.some(x => x.detail === 'place')) out.push('the schema lets a task\'s place hold the free word "' + WORD + '": a stored place must be a card id');
  const files = (tracked || []).filter(f => /^(js|backend)\/[^/]+\.(js|gs)$/.test(f)), F = (plant && plant.files) || {};
  files.concat(Object.keys(F)).forEach(f => { const t = f in F ? F[f] : read(f); if (t.indexOf(WORD) !== -1) out.push(f + ' types "' + WORD + '" again: say the place by its card'); });
  return out;
}
module.exports = { run,
  breaks: [{ what: 'a place as free text', p: 'free' }, { what: 'the word typed back', files: { 'js/planted.js': "const T = { legacyHome: 'At " + "home' };" } }],
  fail: 'an old "At home" venue word could be stored or is read again',
  pass: 'no stored place can hold "At home" and no code reads it' };
