/* @family. — tools/checks/early-files.js THE ADDRESS'S OWN FILES ASKED BEFORE THE PAINT'S BUILD (audit walk, 29 Dec: a fresh AQA Law 7162 June
   2022 Paper 3A Q1 link built every record, ~4 s on a phone, before asking its slice, then its words). js/learn.js learnAdmit_, run by
   shell.js paintPath_ before screenAll_, hands what it worked out to learnEarly_, which asks the slices and, for a few papers, their public
   words files. On the guest's page: the address's slice is asked before the first build once the index is in. In a vm: the files asked, nothing else
   worked out. Planted: learnEarly_ not called; the words file not asked. because: should.now */
'use strict';
const vm = require('vm');
const AT = '#type=Task&category=Answer&subject=Maths&madeBy=Edexcel&exam=GCSE&examYear=2025&month=June&set=Paper+2+(Calculator)&paperSide=Question&question=1';
const SEEN = 'const screenAll_ = () => {'; /* the moment the paint's build starts: the address's slice already asked? */
const CALL = 'LEARN.use = r.use; learnEarly_(r);';
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, ready: () => typeof LEARN === 'object' && !!LEARN.index, timeout: 90000, js: t => { t = t.replace(SEEN, SEEN + ' if (LEARN.index && window.__early == null) window.__early = [...LEARN_GOT_.keys()].filter(u => /data\\/q\\/(?!w\\/|path)[^?]*\\/[^/?]*\\.json/.test(u) && !/index|find|counts/.test(u.split(\'?\')[0].split(\'/\').pop())).length;'); return plant === 'off' ? t.replace(CALL, 'LEARN.use = r.use;').replace('learnSlicesEarly_(ix);', '').replace('return learnSlicesIn_(); });', '});') /* the index's own early ask too (learnSlicesEarly_), and its wait for them (learnSlicesIn_) */ : t; } });
  try { for (let i = 0; i < 100 && await pg.evaluate(() => window.__early == null); i++) await new Promise(r => setTimeout(r, 200)); return await pg.evaluate(() => ({ n: window.__early })); }
  finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let L = read('js/learn.js');
  if (p !== 'nowords') { const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'off' }])[p === 'off' ? 1 : 0];
    if (!g || g.error) out.push('the page did not open: ' + ((g && g.error) || '')); else if (!g.n) out.push('a question\'s address s slice was not asked before the paint\'s build (' + g.n + ')'); }
  if (p === 'nowords') L = L.replace("if (g) learnGet_(g); })); };", "})); };");
  const m = /const learnEarly_ = r => [\s\S]*?\}\)\); \};/.exec(L); if (!m) return out.concat('js/learn.js: learnEarly_ not found');
  const asked = [], b = { LEARN: { index: { slices: [{}, { file: 's/law.json' }] } }, SHARED_SETTINGS: { storeLimits: { libPerCall: 50 } }, libOf_: () => ({ prefix: 'q' }),
    learnGet_: f => { asked.push(f); return { then: cb => cb({}) }; }, learnPublic_: () => ({ then: cb => cb({ 'q|P1': 'w/p1.json' }) }) };
  vm.runInNewContext(m[0] + '\nthis.f = learnEarly_;', b);
  b.f({ use: [1], want: [1], probe: [{ paper_id: 'P1' }] });
  ['s/law.json', 's/law.counts.json', 'w/p1.json'].forEach(f => { if (asked.indexOf(f) === -1) out.push('the address\'s ' + f + ' was not asked early (asked: ' + asked.join(', ') + ')'); });
  asked.length = 0; b.f({ use: [], want: [], over: true }); if (asked.length) out.push('an address over the limit asked files early: ' + asked.join(', '));
  return out;
}
module.exports = { run, fail: 'an address\'s own files wait for the whole build', pass: 'an address\'s slice and words are asked before the paint\'s build',
  breaks: [{ what: 'learnEarly_ not called', p: 'off' }, { what: 'the words file not asked', p: 'nowords' }] };
if (process.argv.includes('--page')) {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); }));
} else if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('early-files: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('early-files: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
