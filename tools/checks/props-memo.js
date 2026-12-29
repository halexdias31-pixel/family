/* @family. — tools/checks/props-memo.js A PROPERTY READ ONCE THE WHOLE IS IN COSTS NOTHING, AND NEVER LIES (instant feel, 29 Dec; backend/props.gs):
   on two made-up property stores (Script and User, the move done), once getProperties has read the whole in a request, getProperty of a key
   there or missing asks neither store; this request's own set and delete are seen; once the write lock is taken (propsFresh_), and with
   `fresh`, the key is the store's own, so a value another request wrote is read. Planted: no memo; the memo kept under the lock. because: should.now */
'use strict';
function faults(plant) {
  const V = require('../lib/backend-vm.js'), n = { c: 0 }, out = [];
  const store = init => { const m = new Map(Object.entries(init)); const f = { getProperty: k => (n.c++, m.has(k) ? m.get(k) : null), setProperty: (k, v) => (n.c++, m.set(k, String(v)), f),
    deleteProperty: k => (n.c++, m.delete(k), f), getProperties: () => (n.c++, Object.fromEntries(m)), setProperties: o => (n.c++, Object.entries(o).forEach(([k, v]) => m.set(k, String(v))), f), m }; return f; };
  const S0 = store({ LEDGER_ID: 'BOOK' }), U0 = store({ PROPS_MOVED_28DEC: '1', SOME_MARK: 'a' });
  const B = V.load({ at: true, google: { PropertiesService: { getScriptProperties: () => S0, getUserProperties: () => U0 } } });
  const $ = c => B.$('(() => {' + c + '})()');
  if (plant && plant.code) $(plant.code);
  $('PROPS_FACADE_ = null; scriptProps_().getProperties();');
  n.c = 0; const a = $('const p = scriptProps_(); return [p.getProperty("SOME_MARK"), p.getProperty("NOT_THERE")].join("|");');
  if (n.c) out.push('with the whole read, two keys cost ' + n.c + ' trips to the stores (0)');
  if (a !== 'a|') out.push('the memo answered ' + JSON.stringify(a) + ', not "a|"');
  const b = $('const p = scriptProps_(); p.setProperty("NEW_MARK", "x"); p.deleteProperty("SOME_MARK"); return [p.getProperty("NEW_MARK"), p.getProperty("SOME_MARK")].join("|");');
  if (b !== 'x|') out.push('this request\'s own set and delete were not seen: ' + JSON.stringify(b));
  U0.m.set('OTHER', 'theirs'); /* another request's write */
  const f = $('return scriptProps_().getProperty("OTHER", true);');
  if (f !== 'theirs') out.push('a `fresh` read did not ask the store: ' + JSON.stringify(f));
  const l = $('let v = null; withWriteLock_(() => { v = scriptProps_().getProperty("OTHER"); }, { block: true }); return v;');
  if (l !== 'theirs') out.push('under the write lock a key was answered from the memo, not the store: ' + JSON.stringify(l));
  return out;
}
module.exports = { fail: 'a property read is a needless trip, or answers what the store no longer holds', pass: 'a property is read from the request\'s whole once it is in, true to this request\'s writes, the store\'s own under the lock',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'no memo', code: 'const sp0 = scriptProps_; scriptProps_ = () => { const p = sp0(); return Object.assign({}, p, { getProperty: (k, f) => p.getProperty(k, true) }); };' },
    { what: 'the memo kept under the lock', code: 'propsFresh_ = () => {};' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('props-memo: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b).length); miss.forEach(b => console.error('props-memo: a planted break was not caught: ' + b.what));
  console.log('props-memo: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
