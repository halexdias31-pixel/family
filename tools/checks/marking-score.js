/* @family. — tools/checks/marking-score.js MARKING SHOWS ONLY THE SCORE; THE MARK SCHEME IS ITS OWN ITEM (owner, 7 Dec). On a made-up guest page
   (tools/lib/site-browser.js, jsdom) one made-up question, answered wrong, is drawn by the one card (shell.js card_): it shows the got pill and
   never its key, its accepts, its mark words or the examiner's note. The same row's mark scheme item (learn.js learnScheme_, kinds.json question
   answer.side) is drawn by the same card: its side is the scheme's word, its body the key and its marks, and it asks nothing. A question with
   no key says it can not be marked yet, never 0. Planted: the key pill back on the answered question; the scheme item asking. because: should.grow */
'use strict';
const { spawnSync } = require('child_process');
const TAIL = "{ on: learnFull_(x, tr, ok), text: learnGotSay_(x, tr, ok) })] })) });";
const PLANTS = {
  key: t => t.replace(TAIL, TAIL.slice(0, -1) + " + pill_('key', { html: learnHtml_(x[A.key]) });"),
  got: t => t.replace("got: tr && !unmarked ?", "got: tr ?"),
  inline: t => t.replace('cardMarkup_(x[f]) || cardInline_(x[f]) ?', 'cardMarkup_(x[f]) ?'),
  asks: t => t.replace('if (!A || (A.side && x[A.side.field] === A.side.scheme)) return null;', 'if (!A) return null;'),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', js: plant ? PLANTS[plant] : undefined, ready: () => typeof card_ === 'function' && typeof learnScheme_ === 'function', timeout: 60000 });
  const r = await pg.evaluate(() => {
    const Q = { kind: 'question', row_id: 'S-Q-TEST-1MA1-1H-04', paper_id: 'P-TEST-1MA1-1H', question: '4', marks: '2', subject: 'Maths', lib_has: 'html answer',
      html: '<p>Work out 3 + 4</p>', answer: 'SEVENKEY <i>P</i> &mdash; M1 A1', accept: 'ACCEPTALT', mark_words: 'MARKWORDS', examiner_note: 'NOTEWORDS' };
    LEARN.tried[learnWire_(Q)] = { typed: '6', ink: '', given: '6', ok: false };
    const ms = learnScheme_(Object.assign({}, Q)), N = Object.assign({}, Q, { row_id: 'S-Q-TEST-1MA1-1H-05', lib_has: 'html' }); delete N.answer; delete N.accept;
    LEARN.tried[learnWire_(N)] = { typed: '6', ink: '', given: '6', ok: null };
    const say = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ' '); };
    return { q: say(card_(Object.assign({}, Q))), m: ms ? say(card_(ms)) : '', mBox: ms ? /data-task=/.test(card_(ms)) : true, side: ms && ms[(ITEM_KINDS.kinds.question.answer.side || {}).field],
      want: (ITEM_KINDS.kinds.question.answer.side || {}).scheme, n: say(card_(N)), nGot: cardScore_(N).got, cant: sayRaw_({ w: 'cant-mark-yet' }), zero: sayRaw_({ w: 'got-of', vars: { got: 0, of: 2 } }) };
  });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
function faults(plant) {
  const out = [], r = spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant ? plant.p : null }), encoding: 'utf8', timeout: 170000 });
  let g; try { g = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  ['SEVENKEY', 'ACCEPTALT', 'MARKWORDS', 'NOTEWORDS'].forEach(w => { if (g.q.indexOf(w) !== -1) out.push('an answered question card shows what marks it: ' + w); });
  if (g.q.indexOf('Work out 3 + 4') === -1) out.push('the answered question card lost its own words');
  if (!g.m || g.side !== g.want) out.push('no mark scheme item is derived from a question row holding its key');
  else { if (g.m.indexOf('SEVENKEY') === -1 || g.m.indexOf('MARKWORDS') === -1) out.push('the mark scheme item does not show the key and its marks');
    if (/<i>|mdash/.test(g.m)) out.push('the mark scheme item shows its markup as tags');
    if (g.m.indexOf('Work out 3 + 4') !== -1) out.push('the mark scheme item repeats the question\'s words');
    if (!g.mBox) out.push('the mark scheme item has no task pill: it is a task that holds text, done like any'); }
  if (g.n.indexOf(g.cant) === -1 || g.n.indexOf(g.zero) !== -1 || g.nGot) out.push('a question with no key must say it can not be marked yet, never 0');
  return out;
}
module.exports = {
  fail: 'a question card shows its answer, or the mark scheme is not its own item', pass: 'a question shows only its score; its mark scheme is its own item; no key says can not be marked',
  run: (read, tracked, plant) => faults(plant),
  breaks: [{ what: 'the key pill back on an answered question', p: 'key' }, { what: 'the mark scheme item asking for an answer', p: 'asks' }, { what: 'a got number on a question no code can mark', p: 'got' }, { what: 'a scheme drawn with its tags showing', p: 'inline' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('marking-score: ' + x));
  const caught = module.exports.breaks.every(b => faults(b).length > 0); if (!caught) console.error('marking-score: a planted break was not caught');
  console.log('marking-score: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
