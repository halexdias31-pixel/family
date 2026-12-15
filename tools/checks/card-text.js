/* @family. — tools/checks/card-text.js A TEXT ENDS AT A SENTENCE END (owner, 13 Dec: long notes cut mid-word): js/view.js sentenceEnd_, run on
   made-up texts: one cut mid-sentence after an ended sentence ends at that sentence; one that ends cleanly, or has no sentence end, is whole;
   textBody_ and a card's body both read it. Planted: the rule off. because: should.true */
'use strict';
const vm = require('vm');
/* RUN ON THE PAGE (15 Dec; tools/fixtures/rich-cards.js): a video task's description, its card's body, ends at its sentence end; a text tag (textBody_) too. */
const OFF_ = t => t.replace('return m && /', 'return false && /'); /* the rule off, in the page and here */
const PLANTS_PAGE = { off: OFF_, bodywhole: t => t.replace('sayLines_(sentenceEnd_(x[f]))', 'sayLines_(x[f])') };
const PAGE_LIST = ['', 'off', 'bodywhole'];
const EXTRA_ = () => { const d = document.createElement('div'); d.innerHTML = textBody_([{ p: 'Sweep the hall. Then the stairs need a clean before the guests slee' }]); return d.textContent.trim(); };
async function page(plant) {
  const SB = require('../lib/site-browser.js'), F = require('../fixtures/rich-cards.js');
  const pg = await SB.open({ as: 'family', js: PLANTS_PAGE[plant], ready: () => typeof card_ === 'function' && typeof DATA === 'object', timeout: 120000 });
  const cards = await F.draw(pg), extra = await pg.evaluate(EXTRA_);
  await pg.close(); SB.closeAll && SB.closeAll(); return { cards, extra };
}
const got = plant => require('../lib/site-browser.js').pages(__filename, PAGE_LIST.map(q => ({ plant: q })))[Math.max(0, PAGE_LIST.indexOf(plant || ''))];
function run(read, tracked, plant) {
  let v = read('js/view.js'), sh = read('js/shell.js'); if (plant && plant.p === 'off') v = OFF_(v);
  const src = (/^const sentenceEnd_ = [^\n]*/m.exec(v) || [''])[0], C = {}, out = [];
  try { vm.runInNewContext(src + '; this.r = [sentenceEnd_("Sweep the hall. Then the stairs need a clean before the guests slee"), sentenceEnd_("All done."), sentenceEnd_("no stop here at all"), sentenceEnd_("She said \\"go.\\" Then left the ro")].join("|");', C); } catch (e) { C.r = 'throws ' + e.message; }
  if (C.r !== 'Sweep the hall.|All done.|no stop here at all|She said "go."') out.push('js/view.js sentenceEnd_ does not end a cut text at its last sentence: ' + C.r);
  { const g = got(plant && PLANTS_PAGE[plant.p] ? plant.p : ''); if (!g || g.error || !g.cards) out.push('the rich cards did not draw: ' + ((g && g.error) || ''));
    else { const vd = g.cards.find(c => c.id === 'rc-video');
      if (!vd || vd.text.indexOf('A short film about rivers.') === -1 || vd.text.indexOf('delta') !== -1) out.push('a card\'s body does not end at a sentence end: ' + (vd ? vd.text.slice(0, 160) : 'no card'));
      if (g.extra !== 'Sweep the hall.') out.push('a text tag (textBody_) does not end at a sentence end: ' + g.extra); } }
  return out;
}
module.exports = { run, fail: 'a text tag is cut mid-word', pass: 'every text tag ends at a sentence end, or is whole', breaks: [{ what: 'the rule off', p: 'off' }, { what: 'a card\'s body drawn whole', p: 'bodywhole' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('card-text: ' + x)); const missed = module.exports.breaks.filter(b => !run(read, null, b).length).map(b => b.what);
  if (missed.length) console.error('card-text: planted break not caught: ' + missed.join(', '));
  console.log('card-text: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
