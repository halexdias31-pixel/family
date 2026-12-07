/* @family. — tools/checks/place-say.js A PLACE READS CLEARLY (owner, 7 Dec: a lone "out" pill on a Docket card): js/learn.js tickPlaceSay_
   says a place of the list's own choices (kinds.json docket place `options`) with what it is ("Place: out"), and a named place as itself.
   Planted: the bare word back. because: word:word */
'use strict';
const vm = require('vm');
function faults(read, plant) {
  let src = (/^const tickPlaceSay_ = [\s\S]*?: s; \};$/m.exec(read('js/learn.js')) || [''])[0];
  if (!src) return ['js/learn.js tickPlaceSay_ not found'];
  if (plant) src = src.replace("? sayRaw_({ w: 'dk-place-is', vars: { place: s.toLowerCase() } }) : s", '? s : s');
  const K = JSON.parse(read('data/settings/kinds.json')), W = JSON.parse(read('data/settings/words.json'));
  const c = { KINDS_: () => K.kinds, sayRaw_: o => W.words[o.w].replace('{place}', o.vars.place) };
  vm.runInNewContext(src + '\nthis.f = tickPlaceSay_;', c);
  const out = [];
  ((((K.kinds.docket || {}).list || {}).fields || []).find(f => f.f === 'place') || { options: [] }).options.forEach(o => { const s = c.f(o); if (s.toLowerCase() === o) out.push('the place "' + o + '" is said bare: ' + s); });
  if (c.f('Colliers Wood Library') !== 'Colliers Wood Library') out.push('a named place is not said as its own name');
  return out;
}
module.exports = { fail: 'a place reads as a bare word', pass: 'a list place is said as a place, a named place as its name', run: (read, t, plant) => faults(read, plant), breaks: [{ what: 'the bare word back' }] };
