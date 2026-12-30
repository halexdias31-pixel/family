/* @family. — tools/checks/web-spelling.js A LANGUAGE'S SPELLING STEPS REST ON ITS SOUNDS (owner, 31 Dec: one route per step, by what it derives
   from; the languages share one meaning layer, data/web/meanings.json). Every `link` step (a sound and the letters that spell it) of every
   language file in data/web, walked up its `on`, first meets the meaning layer at "Sounds stand for meaning, and marks stand for sounds." (on "Spoken language is made of sounds.") — never a meaning (a
   naming word, a doing word, a sameness) that some step before it in the teaching order rests on. Planted: a letter step put on a meaning
   step's child (the order before it, not what it derives from); a language's start put on the bare sounds, past the layer's one premise. because: owner */
'use strict';
const WC = require('../lib/web-core.js');
const { SOUNDS, MARKS } = require('../portuguese-web-steps.js'), LAYER = 'data/web/meanings.json';
function run(read, tracked, plant) {
  const steps = WC.load(read, tracked).map(s => Object.assign({}, s)), out = [];
  if (plant && plant.p === 'order') { const m = steps.find(s => s.file !== LAYER && s.on && steps.some(x => x.file === LAYER && WC.norm(x.claim) === WC.norm(s.on)) && WC.norm(s.on) !== MARKS),
    l = steps.find(s => s.rule === 'link'); if (m && l) l.on = m.claim; }
  if (plant && plant.p === 'skip') { const s = steps.find(x => x.file !== LAYER && WC.norm(x.on || '') === MARKS); if (s) s.on = SOUNDS; }   /* a language's start past the layer's one premise */
  const B = WC.build(steps), F = new Map(steps.map(s => [WC.key(s.claim), s]));
  if (B.faults.length) return B.faults.slice(0, 5);
  const links = steps.filter(s => s.rule === 'link');
  if (!links.length) out.push('no language has a spelling (link) step');
  links.forEach(s => { let k = WC.key(s.claim); while (B.parentOf.has(k) && F.get(k).file !== LAYER) k = B.parentOf.get(k);
    const m = F.get(k); if (!m || WC.norm(m.claim) !== MARKS || WC.norm(m.on) !== SOUNDS) out.push(s.file + ': ' + JSON.stringify(WC.norm(s.claim).slice(0, 50)) + ' reaches the meaning layer at ' + JSON.stringify(m ? WC.norm(m.claim).slice(0, 50) : 'nothing') + ', not its sounds'); });
  return out;
}
module.exports = { run, fail: 'a spelling step rests on a meaning, not on its language\'s sounds', pass: 'every spelling step of every language rests on its sounds',
  breaks: [{ what: 'a letter step on the teaching order', p: 'order' }, { what: 'a language\'s start on the bare sounds, past the one premise every language shares', p: 'skip' }] };
