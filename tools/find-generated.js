#!/usr/bin/env node
/* @family. — tools/find-generated.js THE MADE-BY CHECK (rule 1.75, owner 29 Nov), for a child on a phone:
   A GENERATED SET IS REACHABLE AND NAMED: down Find › Learning › Questions › Maths › GCSE, the Made by question (kinds.json facet `source`, read from
       each row's company) offers @family beside the boards; picking @family leaves only @family generated questions (Q-GEN), picking a board only
       that board's own papers, and Doesn't matter on exam board keeps every generated question;
   `--prove` breaks each in the page and fails unless every break is caught. */
'use strict';
const { main } = require('./lib/gen.js');
const SB = require('./lib/site-browser.js');

const BREAKS = [
  { name: 'none' },
  /* the old hand list: a board's own paper has no Made by, so @family is the only answer */
  { name: 'board papers made by nobody', js: () => { const F = facetBy('source'), real = F.of; F.of = x => (x && x.company && x.company === x.examBoard && x.company !== '@family' ? '' : real(x)); } },
  /* Doesn't matter drops the cards with no board: generated sets lost */
  { name: "Doesn't matter drops the generated", js: () => { const real = stuffFiltered; stuffFiltered = () => real().filter(x => !(STUFF.filters || []).some(f => f.any && f.field === 'examBoard') || facetOwn_(facetBy('examBoard'), x).length); } },
];

function probe() {
  return inFinder_(FINDERS.stuff, () => {
    const bad = [], gen = x => /Q-GEN/.test(String(x.key || ''));
    const at = fs => { STUFF.filters = fs; STUFF.admit = null; return stuffFiltered(); };
    const base = [{ field: 'kindLabel', value: 'Find' }, { field: 'forLabel', value: 'Learning' }, { field: 'kindOwn', value: 'Questions' }, { field: 'subject', value: 'Maths' }, { field: 'level', value: 'GCSE' }];
    const all = at(base), g = all.filter(gen).length, src = facetBy('source');
    if (!g) bad.push('no generated maths question under Find › Learning › Questions › Maths › GCSE');
    const vals = src ? facetValues(all, src).map(v => v.value) : [];
    if (vals.indexOf('@family') < 0 || vals.length < 2) bad.push('Made by offers ' + JSON.stringify(vals) + ', not @family beside the boards');
    const fam = at(base.concat([{ field: 'source', value: '@family' }]));
    if (!fam.length || fam.filter(gen).length !== g) bad.push('Made by @family keeps ' + fam.filter(gen).length + ' of ' + g + ' generated questions');
    const aqa = at(base.concat([{ field: 'source', value: 'AQA' }]));
    if (!aqa.length || aqa.some(gen)) bad.push('Made by AQA keeps ' + aqa.length + ' questions, ' + aqa.filter(gen).length + ' generated');
    const anyB = at(base.concat([{ field: 'examBoard', any: true }]));
    if (anyB.filter(gen).length !== g) bad.push("exam board Doesn't matter keeps " + anyB.filter(gen).length + ' of ' + g + ' generated');
    STUFF.filters = [];
    return { bad, g, total: all.length, vals };
  });
}

const openPage = () => SB.open({ as: 'child', ready: () => typeof stuffItemsAll_ === 'function' && stuffItemsAll_().length > 0 && typeof facetOrder_ === 'function' });

async function run() {
  const prove = process.argv.indexOf('--prove') > 0, missed = [];
  let r0 = null;
  for (const b of prove ? BREAKS : BREAKS.slice(0, 1)) {
    const pg = await openPage();
    try {
      if (b.js) await pg.evaluate(b.js);
      const r = await pg.evaluate(probe);
      if (b.name === 'none') { r0 = r; if (prove && r.bad.length) throw new Error('find-generated --prove: the unbroken site already fails (' + r.bad[0] + ')'); }
      else { if (!r.bad.length) missed.push(b.name); console.log('  break "' + b.name + '": ' + (r.bad.length ? 'caught — ' + r.bad[0] : 'MISSED')); }
    } finally { await pg.close(); }
  }
  await SB.done();
  if (prove) { if (missed.length) throw new Error('find-generated --prove: missed ' + missed.join(', ')); console.log('find-generated --prove: every break caught (' + (BREAKS.length - 1) + ')'); return; }
  console.log('find-generated: under Maths › GCSE, ' + r0.g + ' generated of ' + r0.total + ' questions; Made by offers ' + r0.vals.join(', ') + (r0.bad.length ? '' : ' — all hold'));
  r0.bad.forEach(b => console.log('  ' + b));
  if (r0.bad.length) throw new Error('find-generated: ' + r0.bad.length + ' problem(s)');
}
module.exports = { run };
main(module, run);
