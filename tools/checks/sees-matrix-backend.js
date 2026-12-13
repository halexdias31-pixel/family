/* @family. — tools/checks/sees-matrix-backend.js WHO THE BACKEND SENDS WHAT, HELD BYTE FOR BYTE (docs/schema-plan.md step 5): the backend's
   one gate, backend/items.gs itemMaySee_, asked in the Apps Script vm (tools/lib/backend-vm.js) for every stored kind (ITEM_STORE_KINDS) and
   seven made-up rows (made by PA; shared with PB; naming PC as its person; PD as its learner; shared with the guest account; naming PC as
   person and made by PA; naming no one), by seven viewers (a guest, PA, PB, PC, PD, a stranger PE, the site's holder PS). The answer must equal
   tools/fixtures/sees-matrix-backend.json, captured before any change of who sees what; a wanted change rewrites it (--write) in the same PR,
   said there. Planted: the gate opening every row to the site's holder. because: should.private+should.once */
'use strict';
const fs = require('fs'), path = require('path'), FILE = path.join(__dirname, '..', 'fixtures', 'sees-matrix-backend.json');
const ROWS = { made: { made_by: 'PA' }, shared: { shared_with: ['PB'] }, person: { person_id: 'PC' }, learner: { learner_id: 'PD' },
  guest: { shared_with: ['$guest'] }, personMade: { person_id: 'PC', made_by: 'PA' }, none: {} };
const VIEWERS = ['', 'PA', 'PB', 'PC', 'PD', 'PE', 'PS'];
function grid(plant) {
  const B = require('../lib/backend-vm.js').load({ at: Date.UTC(2026, 11, 13, 12, 0) });
  if (plant) B.$('const was_ = itemMaySee_; itemMaySee_ = (s, d, v) => !!(v && v.site) || was_(s, d, v);');
  return JSON.parse(B.$('(() => { const K = ITEM_STORE_KINDS.kinds, R = ' + JSON.stringify(ROWS) + ', W = ' + JSON.stringify(VIEWERS) + ', out = {};'
    + ' Object.keys(K).sort().forEach(k => { out[k] = Object.keys(R).map(r => r + ":" + W.map(id => { const v = id ? { row: { person_id: id }, id, site: id === "PS", family: [], children: null, reach: null } : { row: null, id: "", site: false, family: [], children: null, reach: null };'
    + ' return itemMaySee_(K[k], Object.assign({}, R[r]), v) ? 1 : 0; }).join("")).join(" "); });'
    /* AND WHO IS SENT A TASK'S MONEY (owner, 13 Dec: the client and the tutor should not see the price; schema.json sees.maker): a task made by PA,
       shared with PB, naming PC, holding a price and costs: for each viewer, its shape (itemShape_) and its shared row (sharedRowPure_) hold them or not. */
    + ' const P = { made_by: "PA", shared_with: ["PB"], person_id: ["PC"], title: "t", price: 5, costs: { tutor_pay: 1 } }, vw = id => ({ row: id ? { person_id: id } : null, id, site: id === "PS", family: [], children: null, reach: null });'
    + ' out["~task money"] = ["price", "costs"].map(f => f + ":" + W.map(id => (f in itemShape_(K.task, Object.assign({}, P), vw(id)) ? 1 : 0) + "" + (f in sharedRowPure_("T", Object.assign({}, P), null, id) ? 1 : 0)).join(",")).join(" ");'
    + ' return JSON.stringify(out); })()'));
}
function faults(plant) {
  let want; try { want = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { return ['no tools/fixtures/sees-matrix-backend.json (node tools/checks/sees-matrix-backend.js --write)']; }
  const got = grid(plant), out = [];
  Object.keys(want).concat(Object.keys(got).filter(k => !(k in want))).forEach(k => { if (want[k] !== got[k]) out.push('who the backend sends ' + k + ' changed: ' + want[k] + ' -> ' + got[k]); });
  return out;
}
module.exports = { fail: 'who the backend sends what changed', pass: 'itemMaySee_ answers every stored kind\'s made-up rows for a guest, the people they name, a stranger and the site\'s holder exactly as captured',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the site\'s holder sent every row', p: 'site' }] };
if (require.main === module && process.argv[2] === '--write') { const g = grid(); fs.writeFileSync(FILE, '{\n' + Object.keys(g).map(k => JSON.stringify(k) + ': ' + JSON.stringify(g[k])).join(',\n') + '\n}\n'); console.log('wrote ' + Object.keys(g).length + ' kinds'); }
else if (require.main === module) { const f = faults(); f.forEach(x => console.error('sees-matrix-backend: ' + x)); console.log('sees-matrix-backend: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
