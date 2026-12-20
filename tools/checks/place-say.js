/* @family. — tools/checks/place-say.js A VALUE TAG IS THE VALUE ONLY (owner, 13 Dec; replaces 7 Dec "Place: out"): js/learn.js tickPlaceSay_
   says a place of the list's own choices as the word alone ("home", "out"), one's own card "home", and a named place as itself.
   Planted: the label baked back into the value. because: should.once */
'use strict';
const vm = require('vm');
function faults(read, plant) {
  let src = (/^const tickPlaceSay_ = [\s\S]*?: s; \};$/m.exec(read('js/learn.js')) || [''])[0];
  if (!src) return ['js/learn.js tickPlaceSay_ not found'];
  if (plant) src = src.replace("? s.toLowerCase() : s; };", "? 'Place: ' + s.toLowerCase() : s; };");
  const K = require('../lib/kinds-src.js').kindsJson() /* the task as every tool reads it: its list fields are the schema's */, W = JSON.parse(read('data/settings/words.json'));
  const c = { KINDS_: () => K.kinds, sayRaw_: o => W.words[o.w] };
  vm.runInNewContext(src + '\nthis.f = tickPlaceSay_;', c);
  const out = [];
  ((((K.kinds.task || {}).list || {}).details || []).find(f => f.f === 'place') || { options: [] }).options.forEach(o => { const s = c.f(o); if (s !== o) out.push('the place "' + o + '" is not said as its value alone: ' + s); });
  if (c.f('Colliers Wood Library') !== 'Colliers Wood Library') out.push('a named place is not said as its own name');
  return out;
}
module.exports = { fail: 'a place tag says more than its value', pass: 'a list place is said as its value alone, a named place as its name', run: (read, t, plant) => faults(read, plant), breaks: [{ what: 'the label baked into the value' }] };
