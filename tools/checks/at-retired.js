/* @family. — tools/checks/at-retired.js ACCESS TUITION IS RETIRED (owner, 30 Dec: "we're not doing ... access tuition"): its source
   (data/settings/settings.json contentSources, ACCESSTUITION) is retired by the prefix its ids carry (AT), so every deploy
   (tools/machine-cards.js retiredIds) makes each T-AT-, W-AT- and P-AT- row inactive, the Ledger's kept, never deleted, and a set imported again is made
   inactive too. Planted: the prefix dropped (the source retired under an id no row carries). because: owner */
'use strict';
const fs = require('fs'), path = require('path');
function run(read, tracked, plant) {
  const R = read || (f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8')), out = [];
  let st = R('data/settings/settings.json'); if (plant) st = st.replace('"prefix": "AT",', '');
  const S = require('../lib/sources.js').load(f => (f === 'data/settings/settings.json' ? st : R(f))), src = S.byId('ACCESSTUITION');
  if (!src || !src.retired) return ['the Access Tuition source is not retired'];
  const rows = JSON.parse(R('data/questions.json')), L = (Array.isArray(rows) ? rows : rows.rows).filter(r => /^[PTW]-AT-/.test(String(r.paper_id || ''))).map(r => Object.assign({}, r));
  L.push({ paper_id: 'T-AT-B-new', row_id: 'Q-AT-B-new-1', kind: 'question', active: 'True' }); /* (a set imported again) */
  require('../machine-cards.js').retiredIds(L, S.retired());
  const on = L.filter(r => r.active !== 'False');
  if (on.length) out.push(on.length + ' Access Tuition row(s) still active after the deploy\'s retirement, e.g. ' + on[0].row_id);
  return out;
}
module.exports = { run, fail: 'a Access Tuition set is still active', pass: 'every Access Tuition set is retired, inactive, at every deploy',
  breaks: [{ what: 'the prefix dropped', p: 'prefix' }] };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length); o.forEach(x => console.error('at-retired: ' + x));
  console.log('at-retired: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
