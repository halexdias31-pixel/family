/* @family. — tools/checks/figs-search-many.js PICTURES WITH NO KEPT ID FOUND TOGETHER (live, 1 Jan, debugTiming: ten pictures of a cold get
   searched by name one after another, 0.6-0.8 s each). backend/library-figs.gs figsResolve_ in the backend's vm, the Figures book and cache
   empty: five pictures no id is kept for are found in one round of queries, fetched by id, and none looked for alone. Planted: each looked for alone. because: should.now */
'use strict';
function run(t, tracked, plant) {
  const out = [], B = require('../lib/backend-vm.js').load({ console: { log() {}, warn() {}, error() {} } });
  B.$("__C = { search: 0, alone: 0, byId: 0 };");
  const swap = "String(figsResolve_).split('figsNamesAll_(').join('__search(').split('figsFileIn_(').join('__alone(').split('figsById_(').join('__byId(').split('figsSheet_(').join('__sheet(').split('rowCache_()').join('__cache')" + (plant ? ".split('lost.length > 1').join('lost.length > lost.length')" : '');
  B.$("__cache = { getAll: () => ({}), putAll: () => {} }; __sheet = () => null; figsIdsSay_ = () => {};" +
    "__known = {}; __search = hs => { __C.search++; const o = {}; hs.forEach(h => { o[h] = 'id-' + h; __known[h] = 1; }); return o; };" +
    "__byId = hs => { const o = {}; hs.filter(h => __known[h]).forEach(h => { __C.byId++; o[h] = { type: 'png', b64: 'x' + h }; }); return o; };" +
    "__alone = h => { __C.alone++; return { type: 'png', b64: 'x' + h }; }; FIGS_MEM_ = {};" +
    "figsResolve_ = eval('(' + " + swap + " + ')');");
  let r; try { r = JSON.parse(B.$("(() => { const have = figsResolve_(['a', 'b', 'c', 'd', 'e']); return JSON.stringify([Object.keys(have).length, __C]); })()")); } catch (e) { return ['figsResolve_ threw: ' + e.message]; }
  if (r[0] !== 5) out.push('five pictures gave ' + r[0]);
  if (r[1].search !== 1 || r[1].alone !== 0) out.push('five pictures with no kept id took ' + r[1].search + ' search(es) and ' + r[1].alone + ' alone (one round, none alone)');
  return out;
}
module.exports = { run, fail: 'pictures with no kept id are looked for one after another', pass: 'pictures with no kept id are found in one round of queries',
  breaks: [{ what: 'each looked for alone', p: 1 }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('figs-search-many: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
