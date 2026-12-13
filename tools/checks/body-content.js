/* @family. — tools/checks/body-content.js A CARD'S BODY IS CONTENT ONLY; A COLLECTION IS NEVER A CARD (owner, 7 Dec: a worksheet drawn as a card
   whose body was "Subject: Maths / Key stage: KS4 / Band type: grade / …"). In the site (tools/lib/site-browser.js, jsdom) as a made-up child, every
   kind held (up to 40 of each, the library's papers among them) is drawn by the one card (js/shell.js card_): no line of its body says one of
   its own fields as "Key: value" (view.js fieldWords_). And the card list never takes a record of a parent kind (kinds.json library.activities.question.joined.kind).
   Planted: the field lines back; a paper offered as a card. because: site.form+should.word */
'use strict';
const { spawnSync } = require('child_process');
const PLANTS = {
  lines: t => t.replace("P.words.length || body.length ? pill_('reading', { join: '', html: P.words.concat(body) }) : '',", "pill_('reading', { join: '', html: P.words.concat(Object.keys(x).filter(p => x[p] != null && typeof x[p] !== 'object').map(p => pill_('line', { text: fieldWords_(x.kind, p) + ': ' + x[p] }))) }),"),
  paper: t => t.replace("rowOf_('cards', items.filter(x => !collection_(x)), pickKey_,", "rowOf_('cards', items, pickKey_,").replace('const collection_ = x => !!x && PARENT_KINDS_().has(libAct_(x));', 'const collection_ = x => false;') };
/* ONE PAGE FOR ALL (CI's time): the plants are tried in the same page, each the planted source of the one function it changes evaluated
   beside the real one (card_, paintPath_ with collection_), so the screen is opened once. */
async function page() {
  const SB = require('../lib/site-browser.js');
  /* Learn's own file draws its first screen (tools/learn-paths.js), so the library is asked here, as a deeper step would ask it */
  const pg = await SB.open({ as: 'child', at: '#type=Task', ready: () => typeof card_ === 'function' && (LEARN.index || (learnLoad_(), false)), timeout: 150000 });
  /* every kind in hand: the smallest slice of the library's questions (their mark schemes are items of it) and her Docket */
  /* every slice in hand is a row here, whatever the address admits (js/learn.js learnRows_: LEARN.use null) */
  await pg.evaluate(() => { LEARN.use = null; return Promise.all([learnSlice_(LEARN.index.slices.reduce((b, s, i, a) => (s.bytes < a[b].bytes ? i : b), 0)), typeof kindAsks_ === 'function' ? kindAsks_() : null]); });
  const P = { lines: String(PLANTS.lines), paper: String(PLANTS.paper) };
  const r = await pg.evaluate(P => {
    const ev = s => (0, eval)('(' + s + ')'), plant = p => ev(P[p]);
    const all = stuffItemsBuild_().concat(learnRows_()), by = {};
    all.forEach(x => { const a = x && libAct_(x); if (a) (by[a] = by[a] || []).length < 40 && by[a].push(x); }); /* by its activity: a folded paper is a task carrying it */
    /* each card in the company of its own kind's sample (its pills are not what is checked here, and against all 17,000 held records each
       card took a quarter of a second); a planted run tries 3 of each kind */
    const bodies = (card, n) => { const bad = [];
      Object.keys(by).forEach(k => by[k].slice(0, n || 40).forEach(x => {
        let h = ''; try { h = card(x, [], false, by[k], [x]); } catch (e) { bad.push(k + ': card_ threw ' + e.message); return; }
        const d = document.createElement('div'); d.innerHTML = h;
        const lines = [...d.querySelectorAll('*')].filter(e => !e.children.length).map(e => e.textContent.trim()); /* every leaf of the card, whatever draws it */
        const said = Object.keys(x).filter(p => x[p] != null && x[p] !== '' && typeof x[p] !== 'object').map(p => fieldWords_(x.kind, p) + ': ');
        const hit = lines.find(l => said.some(s => l.indexOf(s) === 0));
        if (hit && bad.length < 8) bad.push(k + ' ' + pickKey_(x) + ': "' + hit.slice(0, 80) + '"'); }));
      return bad; };
    /* the card list: drawn from what is in view with every collection out, and a paper of the index is one */
    const lists = (paint, coll) => /rowOf_\('cards', items\.filter\(x => !collection_\(x\)\)/.test(paint) && (LEARN.index.cards || []).slice(0, 5).every(c => coll(Object.assign({}, c, learnKindOf_(libOf_('question').joined.kind))));
    const collSrc = 'const collection_ = x => !!x && PARENT_KINDS_().has(libAct_(x));';
    return { kinds: Object.fromEntries(Object.keys(by).map(k => [k, by[k].length])), parents: [...PARENT_KINDS_()],
      real: { bad: bodies(card_), lists: lists(String(paintPath_), collection_) },
      lines: { bad: bodies(ev(plant('lines')(String(card_))), 3), lists: true },
      paper: { bad: [], lists: lists(plant('paper')(String(paintPath_)), ev(plant('paper')(collSrc).replace(/^const collection_ = /, '').replace(/;$/, ''))) } }; }, P);
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
let SEEN = null; /* the one page, read once for the run and its breaks */
function seen() {
  if (SEEN) return SEEN;
  const r = spawnSync(process.execPath, [__filename, '--page'], { encoding: 'utf8', timeout: 280000 });
  try { SEEN = JSON.parse(r.stdout); } catch (e) { SEEN = { error: 'the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300) }; }
  return SEEN;
}
function faults(plant) {
  const g = seen(); if (g.error) return [g.error];
  const o = g[plant && plant.p || 'real'], out = o.bad.slice();
  ['question', 'task', 'person', 'paper'].forEach(k => { if (!g.kinds[k]) out.push('no ' + k + ' was drawn, so the rule was not tried on one'); });
  if (!o.lists) out.push('the card list takes a collection (a ' + g.parents.join(', ') + ')');
  return out;
}
module.exports = {
  fail: 'a card body says a field as Key: value, or a collection is a card', pass: 'every kind\'s body is its content only; no collection is a card',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'field lines in the body', p: 'lines' }, { what: 'a paper drawn as a card', p: 'paper' }],
};
if (require.main === module && process.argv[2] === '--page') {
  page().then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); });
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('body-content: ' + x));
  const caught = module.exports.breaks.every(b => faults(b).length > 0); if (!caught) console.error('body-content: a planted break was not caught');
  console.log('body-content: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
