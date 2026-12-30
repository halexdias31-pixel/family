/* @family. — tools/checks/chosen-paper.js A CHOSEN PAPER IS NEVER OVER THE LIMIT (live check, 30 Dec: KS1 2025 Paper 2's full address named a set
   whose name KS2's paper shares; its two slices were more bytes than the biggest, none came, and no card showed in 20 s). On a guest's page, with
   every slice made the same size (so any two are over the limit): the address naming that set asks both its slices; the same address without
   the set, at its year, is still over the limit. Planted: the chosen paper counted as nothing. because: should.now+site.form */
'use strict';
const AT = '#type=Task&category=Answer&subject=Maths&madeBy=STA&examYear=2025&set=Paper+2%3A+Reasoning+(STA)&paperSide=Question&question=%E2%88%97&outOf=%E2%88%97';
const PLANTS = { off: t => t.replace("const few = STUFF.filters.some(f => f.value !== ANY_ && (detailDef_(f.detail) || {}).of === 'paper_id');", 'const few = false;') };
async function page(o) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, js: PLANTS[o.plant], ready: () => typeof LEARN === 'object' && !!LEARN.index && !!LEARN.index.slices, timeout: 90000 });
  try {
    return await pg.evaluate(() => { const ix = LEARN.index, pid = 'P-STA-KS1-2025-P2', card = (ix.cards || []).find(c => c.paper_id === pid), other = ix.slices.findIndex((x, i) => i !== ix.at[pid]);
      if (!card || other < 0) return { error: 'no index card for ' + pid };
      /* a second paper of the same name in another slice (the live data's KS2 twin, made up here so the check needs no Ledger) */
      LEARN.index = Object.assign({}, ix, { cards: ix.cards.concat([Object.assign({}, card, { paper_id: 'P-MADE-UP-TWIN' })]), at: Object.assign({}, ix.at, { 'P-MADE-UP-TWIN': other }), slices: ix.slices.map(x => Object.assign({}, x, { bytes: 1 })) });
      const F = STUFF.filters.slice();
      const a = learnSlicesAt_(); STUFF.filters = F.filter(f => ['type', 'category', 'subject', 'madeBy', 'examYear'].includes(f.detail)); const b = learnSlicesAt_(); STUFF.filters = F; LEARN.index = ix;
      return { named: { over: !!a.over, use: (a.use || []).length }, year: { over: !!b.over } }; });
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, plant) {
  const r = require('../lib/site-browser.js').pages(__filename, [{}, { plant: 'off' }])[plant ? 1 : 0];
  if (!r || r.error) return ['the page did not open: ' + ((r && r.error) || '')];
  const out = [];
  if (r.named.over || r.named.use < 2) out.push('an address naming a paper whose name two slices hold asks ' + r.named.use + ' slice(s)' + (r.named.over ? ' (over the limit)' : ''));
  if (!r.year.over) out.push('a broad address (a year, no paper) is no longer over the limit with every slice the same size');
  return out;
}
module.exports = { run, fail: 'a full address naming a paper fetches none of its slices', pass: 'an address naming a paper asks all its slices; a broad one keeps the limit',
  breaks: [{ what: 'the chosen paper counted as nothing', p: 'off' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s)).then(r => { process.stdout.write(JSON.stringify(r), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
}
