/* @family. — tools/checks/select-window.js A DOCKET READ NEVER SHIPS A WHOLE SELECTED KIND (9 Dec): run as Apps Script runs it
   (tools/lib/backend-vm.js), a made-up Docket with reading tasks over a 90-chapter and a 16-chapter plan (made rows by reading-rows-9dec's
   readingRowsPure_) is sent by docketPoolsSent_ with at most N rows per select task and none of the kind's whole list; and the site, given
   only what was sent, reads each task's passage exactly as from the whole kind, at its ticks then and one tick on (warm-ahead), past the end
   of a `once` plan too. Planted: the whole kind sent. because: should.now+should.private */
'use strict';
const N = 3;
const CELL = { v: 1, plans: [{ id: 'long', name: 'Long', read: 2, parts: [['texts/bible/web/01-genesis', 1, 50], ['texts/bible/web/02-exodus', 1, 40]] },
  { id: 'short', name: 'Short', read: 14, parts: [['texts/fathers-en/didache', 1, 16]] }],
  lists: [{ name: 'Docket', items: [{ id: 'R1', title: 'Read', every: 1, tracks: ['1@00:00=long', '1@00:00=short'] }, { title: 'Walk', every: 1 }] }] };
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: true }), $ = c => B.$('(() => {' + c + '})()'), out = [];
  const R = JSON.parse($('return JSON.stringify(readingRowsPure_(' + JSON.stringify(CELL) + '));')), items = R.cell.lists[0].items, NOW = '2026-12-09 09:00';
  $('docketPools_ = () => (' + JSON.stringify({ reading: { rows: R.rows } }) + ');');
  if (plant && plant.code) $(plant.code);
  [0, 1, 3].forEach(t => {
    const tried = Array.from({ length: t }, (_, i) => 'habit:docket:R1-short@2026-12-0' + (i + 1)).concat(Array.from({ length: t }, (_, i) => 'habit:docket:R1-long@2026-12-0' + (i + 1)));
    const sent = JSON.parse($('return JSON.stringify(docketPoolsSent_(' + JSON.stringify(items) + ', ' + JSON.stringify(NOW) + ', ' + JSON.stringify(tried) + '));'));
    const P = sent.reading || {}, W = P.window || {};
    if (Array.isArray(P.rows)) out.push(t + ' ticks: the whole kind sent (' + P.rows.length + ' rows)');
    Object.keys(W).forEach(k => { if ((W[k].rows || []).length > N) out.push(t + ' ticks: ' + k + ' sent ' + W[k].rows.length + ' rows, more than ' + N); });
    const total = Object.keys(W).reduce((a, k) => a + (W[k].rows || []).length, 0) + (Array.isArray(P.rows) ? P.rows.length : 0);
    if (total > N * 2) out.push(t + ' ticks: ' + total + ' reading rows in one read, more than ' + N * 2);
    /* the site, from what was sent: its place now (its tick of today not counted yet) and one tick on */
    [t, t + 1].forEach(n => items.filter(x => x.select).forEach(x => {
      const read = pools => $('tickPoolsSet_(' + JSON.stringify(pools) + '); return JSON.stringify(tickReading_(' + JSON.stringify(x) + ', ' + JSON.stringify(NOW) + ', { ticks: { [' + JSON.stringify(x.id) + ']: ' + n + ' } }));');
      const a = read(sent), b = read({ reading: { rows: R.rows } });
      if (a !== b) out.push(x.id + ' at ' + n + ' ticks reads ' + a + ' from the window, not ' + b); }));
  });
  return out;
}
module.exports = { fail: 'a Docket read ships a whole selected kind, or the window reads differently', pass: 'each select task sent at most ' + N + ' rows, reading as from the whole kind (now, one tick on, past a once end)',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'the whole kind sent', code: 'docketPoolsSent_ = items => docketPools_(items);' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('select-window: ' + x)); console.log('select-window: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
