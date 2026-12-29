/* @family. — tools/checks/score-tags.js DONE IS A MARK, SHOWN THE SAME ON EVERY CARD (owner, 9 Dec): the score facets (outOf, got)
   are read for every record (the task field marks' parts, schema.json), read by the one js/shell.js cardScore_ for every card that has an answer key, no kind declaring them and no kind case:
   a plain task (a Docket item, any plain task) says "of 1" and, once done, got 1; a question its marks, "of N", and what it scored. On a made-up
   admin's page (tools/lib/site-browser.js, jsdom), every answerable card carries "of N", and one ticked done gets its "1" at the next paint.
   Planted: the old per-kind rule (a question or a Docket line only), which leaves a plain task with no score. because: should.once+site.form */
'use strict';
const PLANTS = { kind: t => t.replace('if (!ask && (!t || learnWire_(x) || !cardDoable_(x))) return {};', "if (!ask && !(typeof tickListed_ === 'function' && tickListed_(x))) return {};") };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'admin', at: '#', js: plant ? PLANTS[plant] : undefined, ready: () => !!document.querySelector('#s-stuff'), timeout: 90000 });
  for (let i = 0; i < 40 && !(await pg.evaluate(() => stuffTasksBuild_().some(x => x.kind === 'task' && typeof cardDoable_ === 'function' && cardDoable_(x)))); i++) await pg.waitForTimeout(500);
  await SB.settled(pg);
  const r = await pg.evaluate(() => {
    const O = detailDef_('outOf'), G = detailDef_('got'), all = stuffTasksBuild_().filter(x => learnKeyOf_(x) && (learnAsk_(x) || !learnWire_(x)) && cardDoable_(x)); /* what cannot be done (a person, a place: js/shell.js cardDoable_, from the schema) is not done: no mark (owner, 13 Dec card spec) */
    const say = x => detailOwn_(O, x).join(), kinds = {};
    all.forEach(x => { const k = x.kind + (learnAsk_(x) ? '/q' : ''); kinds[k] = kinds[k] || { n: 0, scored: 0, of: {} }; kinds[k].n++; if (say(x)) { kinds[k].scored++; kinds[k].of[say(x)] = 1; } });
    const c = all.find(x => x.kind === 'task' && !learnAsk_(x) && !LEARN.tried[learnKeyOf_(x)]); /* the first plain task (chess until 29 Dec, when a game stopped being marked) */ let got = null;
    if (c) { const k = learnKeyOf_(c); LEARN.tried[k] = { typed: 'done', ink: '', given: 'done', ok: null, v: 'sent', at: 1797000000000, got: 1, of: 1 }; paint();
      const y = stuffTasksBuild_().find(z => learnKeyOf_(z) === k); got = y ? detailOwn_(G, y).join() : '(gone)'; }
    return { kinds, chess: !!c, got };
  });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
function faults(plant, read) {
  const out = [];
  if (read) { const K = JSON.parse(require('../lib/kinds-text.js').text(read)), site = ((K.site || {}).facets || []).map(f => f.detail);
    const all = require('../lib/site-data.js').facets(), on = f => all.some(x => x.detail === f && !x.kinds && (site.indexOf(f) !== -1 || x.of)); /* a site facet, or a task field's part (schema.json marks: everything is a task) */
    if (!['outOf', 'got'].every(on)) out.push('the score facets are not read for every record (a site facet or a task field part, no kind listed): some cards show none');
    Object.keys(K.kinds || {}).forEach(k => { if ([].concat(K.kinds[k].facetsRead || [], (K.kinds[k].facets || []).map(f => f.detail)).some(f => /^(outOf|got)$/.test(f))) out.push('kind ' + k + ' declares its own score facet: one score for every card, no kind case'); }); }
  const ins = [{ plant: '' }, { plant: 'kind' }], g = require('../lib/site-browser.js').pages(__filename, ins)[plant ? 1 : 0];
  if (!g || g.error) return out.concat(['the page did not open: ' + ((g && g.error) || '')]);
  if (!g.chess) out.push('no plain task on the admin\'s page to tick');
  Object.keys(g.kinds).forEach(k => { const v = g.kinds[k]; if (v.scored < v.n) out.push(k + ': ' + (v.n - v.scored) + ' of ' + v.n + ' answerable card(s) show no "of N" score'); });
  if (g.chess && g.got !== '1') out.push('a plain task done does not show its score 1 (of 1): "' + g.got + '"');
  if (process.env.SCORE_TAGS_SAY) console.log(JSON.stringify(g.kinds));
  return out;
}
module.exports = { fail: 'a card that can be answered or done shows no score, or not the same way as every other', pass: 'every answerable card shows "of N" and, once answered or done, what it got; a task done is 1 of 1',
  run: (read, tr, p) => faults(p && p.p, p && p.p ? null : read), breaks: [{ what: 'the score kept to questions and Docket lines (a kind case)', p: 'kind' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults('', R); f.forEach(x => console.error('score-tags: ' + x)); const caught = faults('kind').length > 0; if (!caught) console.error('score-tags: a planted break was not caught');
  console.log('score-tags: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
