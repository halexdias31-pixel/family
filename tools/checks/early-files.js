/* @family. — tools/checks/early-files.js THE ADDRESS'S OWN FILES ASKED AS SOON AS THE INDEX IS IN (audit walk, 29 Dec: a fresh AQA Law 7162 June
   2022 Paper 3A Q1 link asked its slice only after the library's books and a whole paint, then its words after that). js/learn.js learnEarly_,
   called by learnLoad_ once the index is in, asks the slices the address needs (with their counts) and its papers' public words files.
   Run on a made-up index; and on the guest's page, a question's address calls it. Planted: not called; the words file not asked. because: should.now */
'use strict';
const vm = require('vm');
async function page(plant) {
  const SB = require('../lib/site-browser.js'), F = require('../fixtures/rich-cards.js');
  const pg = await SB.open({ as: 'none', at: '', js: plant === 'off' ? (t => t.replace('.then(ix => { if (ix) learnEarly_(ix);', '.then(ix => {')) : undefined });
  try { return await pg.evaluate(async at => { let n = 0; const f = window.learnEarly_; window.learnEarly_ = ix => { n++; return f(ix); }; location.hash = at; addrRead_(); paint();
      for (let i = 0; i < 100 && !(LEARN.index); i++) await new Promise(r => setTimeout(r, 100)); return { n }; }, F.QUESTION_LEAF); } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let L = read('js/learn.js');
  if (p === 'nowords') L = L.replace("if (g) learnGet_(g); }));", "}));");
  if (p !== 'nowords') { const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'off' }])[p === 'off' ? 1 : 0];
    if (!g || g.error) out.push('the page did not open: ' + ((g && g.error) || '')); else if (!g.n) out.push('a question\'s address, its index in, never asked its own files early (learnEarly_ not called)'); }
  const i = L.indexOf('function learnEarly_('), j = L.indexOf('\n}\n', i); if (i < 0) return out.concat('js/learn.js: learnEarly_ not found');
  const asked = [], b = { LEARN: { index: null }, learnPublic_: () => b.learnGet_('W'), SHARED_SETTINGS: { storeLimits: { libPerCall: 50 } }, libOf_: () => ({ prefix: 'q' }),
    learnSlicesAt_: () => ({ use: [1], want: [1], probe: [{ paper_id: 'P1' }] }),
    learnGet_: f => { asked.push(f); return { then: cb => cb(f === 'W' ? { 'q|P1': 'w/p1.json' } : {}) }; } };
  vm.runInNewContext(L.slice(i, j + 2) + '\nthis.f = learnEarly_;', b);
  b.f({ slices: [{}, { file: 's/law.json' }] });
  ['s/law.json', 's/law.counts.json', 'w/p1.json'].forEach(f => { if (asked.indexOf(f) === -1) out.push('the address\'s ' + f + ' was not asked early (asked: ' + asked.join(', ') + ')'); });
  if (b.LEARN.index !== null) out.push('asking early put the index in hand before its books came');
  return out;
}
module.exports = { run, fail: 'an address\'s own files wait for the whole library', pass: 'an address\'s slice and words are asked as soon as the index is in',
  breaks: [{ what: 'not called', p: 'off' }, { what: 'the words file not asked', p: 'nowords' }] };
if (process.argv.includes('--page')) {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); }));
} else if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('early-files: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('early-files: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
