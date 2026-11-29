#!/usr/bin/env node
/* @family. — tools/find-generated.js THE MADE-BY AND NONE CHECK (rule 1.75, owner 29 Nov), for a child on a phone, two things the owner noticed:
   (1) A GENERATED SET IS REACHABLE AND NAMED: down Find › Learning › Questions › Maths › GCSE, the Made by question (facets.json `source`, read from
       each row's company) offers @family beside the boards; picking @family leaves only @family generated questions (Q-GEN), picking a board only
       that board's own papers, and Doesn't matter on exam board keeps every generated question;
   (2) EQUIPMENT IS WHAT YOU HAVE (facets.json `pick: "have"`): each pick adds to a set (Ruler, then Anything else? Protractor keeps
       ruler-only, protractor-only and both, never a compass one); Nothing first keeps only questions needing nothing; Doesn't matter all.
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
  /* picks AND together, as an ordinary facet */
  { name: 'equipment picks AND together', js: () => { facetBy('needs').pick = ''; } },
  /* Nothing is no answer: every card kept */
  { name: 'Nothing keeps everything', js: () => { const real = stuffNarrow_; stuffNarrow_ = (o, fs, c) => real(o, fs.filter(f => !f.end), c); } },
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
    /* (2) WHAT YOU HAVE, over every Maths question (the equipment is rare under one level) */
    const N = facetBy('needs'), M = base.slice(0, 4), maths = at(M), needs = x => facetOwn_(N, x);
    if (!N || N.pick !== 'have') bad.push('What you need is not a have facet (facets.json pick)');
    const set = s => maths.filter(x => needs(x).every(v => s.indexOf(v) >= 0)).length;
    const one = at(M.concat([{ field: 'needs', value: 'Ruler' }]));
    if (one.length !== set(['Ruler'])) bad.push('Ruler keeps ' + one.length + ', not the ' + set(['Ruler']) + ' needing nothing but a ruler');
    const more = nextFacet(one);
    if (!more || more.field !== 'needs' || !haveMore_(N).some(v => v.value === 'Protractor')) bad.push('after Ruler, Anything else? does not offer Protractor (asks ' + (more && more.field) + ')');
    const two = at(M.concat([{ field: 'needs', value: 'Ruler' }, { field: 'needs', value: 'Protractor' }]));
    const has = w => two.some(x => { const n = needs(x); return n.length === w.length && w.every(v => n.indexOf(v) >= 0); });
    if (two.length !== set(['Ruler', 'Protractor'])) bad.push('Ruler then Protractor keeps ' + two.length + ', not ' + set(['Ruler', 'Protractor']));
    ['Ruler', 'Protractor'].forEach(v => { if (maths.some(x => needs(x).length === 1 && needs(x)[0] === v) && !has([v])) bad.push('Ruler then Protractor hides a ' + v + '-only question'); });
    if (two.some(x => needs(x).indexOf('Compass') >= 0)) bad.push('Ruler then Protractor shows a compass question');
    const no = at(M.concat([{ field: 'needs', end: true }]));
    if (!no.length || no.some(x => needs(x).length)) bad.push('Nothing keeps ' + no.length + ', ' + no.filter(x => needs(x).length).length + ' needing equipment');
    const anyN = at(M.concat([{ field: 'needs', any: true }]));
    if (anyN.length !== maths.length) bad.push("What you need Doesn't matter keeps " + anyN.length + ' of ' + maths.length);
    STUFF.filters = [];
    return { bad, g, total: all.length, vals, none: no.length };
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
  console.log('find-generated: under Maths › GCSE, ' + r0.g + ' generated of ' + r0.total + ' questions; Made by offers ' + r0.vals.join(', ') + '; Nothing keeps ' + r0.none + (r0.bad.length ? '' : ' — all hold'));
  r0.bad.forEach(b => console.log('  ' + b));
  if (r0.bad.length) throw new Error('find-generated: ' + r0.bad.length + ' problem(s)');
}
module.exports = { run };
main(module, run);
