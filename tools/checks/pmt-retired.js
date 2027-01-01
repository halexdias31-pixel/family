/* @family. — tools/checks/pmt-retired.js PHYSICS & MATHS TUTOR IS RETIRED (owner, 1 Jan: "retire them"; data/settings/owner.json): its source
   (data/settings/settings.json contentSources, PHYSICSMATHSTUTOR) is retired by the prefix its ids carry (PMT), so every deploy
   (tools/machine-cards.js retiredIds) makes each P-PMT- row inactive, the Ledger's kept, never deleted, and a set imported again is made
   inactive too. Planted: the prefix dropped (the source retired under an id no row carries). because: owner */
'use strict';
const fs = require('fs'), path = require('path');
function run(read, tracked, plant) {
  const R = read || (f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8')), out = [];
  let st = R('data/settings/settings.json'); if (plant) st = st.replace('"prefix": "PMT",', '');
  const S = require('../lib/sources.js').load(f => (f === 'data/settings/settings.json' ? st : R(f))), src = S.byId('PHYSICSMATHSTUTOR');
  if (!src || !src.retired) return ['the Physics & Maths Tutor source is not retired'];
  const rows = JSON.parse(R('data/questions.json')), L = (Array.isArray(rows) ? rows : rows.rows).filter(r => /^P-PMT-/.test(String(r.paper_id || ''))).map(r => Object.assign({}, r));
  L.push({ paper_id: 'P-PMT-AQA-NEW-1', row_id: 'Q-PMT-AQA-NEW-1-1', kind: 'question', active: 'True' }); /* (a set imported again) */
  require('../machine-cards.js').retiredIds(L, S.retired());
  const on = L.filter(r => r.active !== 'False');
  if (on.length) out.push(on.length + ' Physics & Maths Tutor row(s) still active after the deploy\'s retirement, e.g. ' + on[0].row_id);
  return out;
}
module.exports = { run, fail: 'a Physics & Maths Tutor set is still active', pass: 'every Physics & Maths Tutor set is retired, inactive, at every deploy',
  breaks: [{ what: 'the prefix dropped', p: 'prefix' }] };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length); o.forEach(x => console.error('pmt-retired: ' + x));
  console.log('pmt-retired: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
