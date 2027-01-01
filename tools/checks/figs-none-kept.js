/* @family. — tools/checks/figs-none-kept.js A PICTURE WITH NO FILE REMEMBERED (1 Jan, live: two pictures with no file were looked for by name
   on every get, 0.7-0.9 s each). backend/library-figs.gs figsResolve_ in the backend's vm, the cache, sheet and Drive stubbed: a picture no file
   holds is looked for once, then not again while the cache keeps its none; an id said for it takes the none back. Planted: the none not kept.
   because: should.now */
'use strict';
function run(t, tracked, plant) {
  const out = [], cache = {}, c = { name: 0 };
  const store = { get: k => cache[k] == null ? null : cache[k], getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; },
    put: (k, v) => { cache[k] = v; }, putAll: o => { Object.assign(cache, o); }, remove: k => { delete cache[k]; }, removeAll: ks => ks.forEach(k => { delete cache[k]; }) };
  const B = require('../lib/backend-vm.js').load({ at: true, console: { log() {}, warn() {}, error() {} }, google: { CacheService: { getScriptCache: () => store, getUserCache: () => store } } });
  B.__C = c;
  let src = "figsResolve_ = eval('(' + String(figsResolve_).split('figsSheet_(false)').join('null').split('figsById_(').join('(() => ({}))(').split('figsFileIn_(h)').join('(__C.name++, null)') + ')');";
  B.$(src);
  if (plant) B.$("figsResolve_ = eval('(' + String(figsResolve_).split(\"put['fn:' + h] = '1';\").join('') + ')');");
  B.$("figsIdTabAll_ = () => ({}); figsIdTab_ = () => null;");
  B.$("figsResolve_(['hx'])"); const first = c.name; B.$('requestFresh_()'); B.$("figsResolve_(['hx'])");
  if (first !== 1) out.push('a picture with no file was not looked for the first time (' + first + ')');
  if (c.name !== 1) out.push('a picture with no file was looked for by name again on the next get (' + c.name + ' times)');
  B.$("figsIdsSay_({ hx: 'id-x' })"); if (cache['fn:hx']) out.push('an id said for a picture did not take its none back');
  return out;
}
module.exports = { run, fail: 'a picture with no file is looked for by name on every get', pass: 'a picture with no file is looked for once while the cache keeps its none',
  breaks: [{ what: 'the none not kept' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('figs-none-kept: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
