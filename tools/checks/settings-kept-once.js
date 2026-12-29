/* @family. — tools/checks/settings-kept-once.js A KEPT SETTING IS ASKED FOR ONCE A REQUEST (instant feel, 29 Dec; core.gs settingsKept_: a cold
   sign-in asked the script cache for config three times, options and pricing twice each): on a backend-vm with a counted cache, a cold request
   asking config three ways (only-kept, then built, then again) makes one get and one put, and answers the same rows each time; a settings write
   (settingsTouched_) makes the next ask go to the cache again. Planted: a miss not remembered; the built copy not kept. because: should.now */
'use strict';
function faults(plant) {
  const V = require('../lib/backend-vm.js'), bk = V.book(), n = { get: 0, put: 0 }, m = new Map(), out = [];
  const cache = { get: k => (n.get++, m.has(k) ? m.get(k) : null), put: (k, v) => { n.put++; m.set(k, v); }, getAll: ks => Object.fromEntries(ks.filter(k => m.has(k)).map(k => [k, m.get(k)])), putAll: o => Object.entries(o).forEach(([k, v]) => m.set(k, v)), remove: k => m.delete(k) };
  const B = V.load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss }, CacheService: { getScriptCache: () => cache },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {}, setProperties() {}, deleteProperty() {} }) } } });
  const $ = c => B.$('(() => {' + c + '})()');
  if (plant && plant.code) $(plant.code);
  const got = $('clearCache(); SETTINGS_KEPT_ON_ = true; const bd = () => ({ a: "1", b: "2" }), x = settingsKept_("config", bd, true); return [JSON.stringify(x), JSON.stringify(settingsKept_("config", bd)), JSON.stringify(settingsKept_("config", bd))].join(" ");');
  if (n.get !== 1 || n.put !== 1) out.push('a cold request asking config three ways made ' + n.get + ' gets and ' + n.put + ' puts (1 and 1)');
  if (got !== ' {"a":"1","b":"2"} {"a":"1","b":"2"}') out.push('config answered ' + got);
  n.get = 0; $('settingsTouched_(); settingsKept_("config", () => ({}));');
  if (n.get !== 1) out.push('after a settings write the next ask made ' + n.get + ' gets of the cache (1)');
  return out;
}
module.exports = { fail: 'a kept setting is asked for more than once a request', pass: 'a kept setting is one get and one put a request, asked again after a settings write',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'a miss not remembered', code: "const ck0 = settingsKept_; settingsKept_ = function (n, b, o) { delete _cache['~keptNo:' + n]; return ck0(n, b, o); };" },
    { what: 'the built copy not kept', code: "const ck1 = settingsKept_; settingsKept_ = function (n, b, o) { const v = ck1(n, b, o); if (!o) delete _cache['~kept:' + n]; return v; };" }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('settings-kept-once: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b).length); miss.forEach(b => console.error('settings-kept-once: a planted break was not caught: ' + b.what));
  console.log('settings-kept-once: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
