/* @family. — tools/checks/tier-from-code.js A PAPER'S TIER IS ITS CODE'S (owner, 6 Dec: Learn › Maths › AQA › GCSE › 2018 › June never asked
   Higher or Foundation; every AQA card said Foundation, even 8300/1H): tools/split-library.js gives each card numbered with a tier letter
   that tier (1H Higher, 2F Foundation), whatever its row typed, and each of its questions the same; a card with no letter keeps its own. */
'use strict';
function faults(plant) {
  const out = [];
  const L = require('../split-library.js'), keep = L.tierOf;
  const split = (rows, st) => { if (plant) { /* the typed tier wins again */ } return L.split(rows, st); };
  if (!L.split) return ['tools/split-library.js exports no split()'];
  const { F: FD, H: HI } = require('../lib/one-settings.js').tierByLetter('GCSE');
  const doc = (id, paper, code, tier) => ({ kind: 'document', paper_id: id, paper, paper_code: code, tier, subject: 'Maths', level: 'GCSE', exam_board: 'AQA', company: 'AQA', active: 'True' });
  const rows = [doc('A', '1H', '8300/1H', FD), doc('B', '2F', '8300/2F', FD), doc('C', '1', '', HI),
    { kind: 'question', paper_id: 'A', row_id: 'qa', tier: FD, active: 'True' }];
  const r = plant ? (() => { const R = L.split(rows.map(x => Object.assign({}, x, x.kind === 'document' ? { paper: '', paper_code: '' } : {})), {}); return R; })() : split(rows, {}), by = Object.fromEntries(r.cards.map(c => [c.paper_id, c.tier]));
  if (by.A !== HI || by.B !== FD || by.C !== HI) out.push('the cards\' tiers are ' + JSON.stringify(by) + ' (want A Higher, B Foundation, C Higher)');
  const q = [].concat(...Object.values(r.slices).map(s => s.rows)).find(x => x.row_id === 'qa');
  if (!q || q.tier !== 'Higher') out.push('a 1H question kept the typed tier: ' + JSON.stringify(q && q.tier));
  return out;
}
module.exports = { fail: 'a paper\'s tier is not its code\'s', pass: 'each paper numbered with a tier letter has that tier, and its questions too', run: (t, tr, p) => faults(p), breaks: [{ what: 'the typed tier kept' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('tier-from-code: ' + x)); console.log('tier-from-code: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
