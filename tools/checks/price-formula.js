/* @family. — tools/checks/price-formula.js THE PRICE FORMULA JOB CAN BE PROVEN (7 Dec: price-formula-5dec ran live but never proved, its
   formula_total row keeping old words the seed never replaces): on a book() with an old letter row, a formula_total row in old words and a
   price row, backend/access-jobs.gs price-formula-5dec through migrate_: the old row gone, formula_total's words the seed's, the price rows'
   values as they were (config() reads the same), backup first, a re-run "nothing to do", proofPriceFormula_ holds. Planted: the wording left. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const row = (k, v, n) => [k, 'setting', '', '', '', '', JSON.stringify({ key: k, value: v, what_it_does: n })];
  const seeds = JSON.parse($('return JSON.stringify(CONFIG_DEFAULTS.filter(d => /^formula_/.test(d[0])));'));
  mk('things', [require('../lib/backend-vm.js').HEAD.things, row('w', '2', 'old'), row('travel_fee', '5', 'y'),
    ...seeds.map(d => row(d[0], '', d[0] === 'formula_total' ? 'total = old wording' : d[2]))]);
  mk('items', [require('../lib/backend-vm.js').HEAD.items]); mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]);
  if (plant && plant.code) $(plant.code);
  const cfg = () => $('clearCache(); return JSON.stringify(Object.assign({}, config(), { w: undefined }));');
  const before = cfg();
  const run = () => $('const m = MIGRATIONS.find(x => x.id === "price-formula-5dec"); return migrate_(Object.assign({ id: m.id, backup: m.backups[0] }, m.change()));');
  const said = run();
  if (/threw/.test(String(said)) || said === 'nothing to do') return ['the job: ' + said];
  if (cfg() !== before) out.push('a price setting reads differently: ' + before + ' -> ' + cfg());
  if ($('return proofPriceFormula_();') !== '') out.push('the proof does not hold: ' + $('return proofPriceFormula_();'));
  if (!bk.tabs.backup_price_formula_5dec || bk.tabs.backup_price_formula_5dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  return out;
}
module.exports = { fail: 'the price formula job cannot be proven, or a price setting moved', pass: 'old rows gone, the formula rows in the seed\'s words, prices as they were, proven, re-run nothing to do',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'the wording left', code: 'priceFormulaSeed_ = () => null;' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('price-formula: ' + x)); console.log('price-formula: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
