/* @family. — tools/checks/cache-one-call.js A KEPT VALUE IS READ IN ONE CALL (instant feel, 29 Dec; core.gs cacheGet_: every kept payload and
   ask was two trips, its count, then its parts): on a backend-vm with a counted script cache, a one-part value comes back whole from one call;
   a value of more parts than are asked with the head, from two; a missing part is still a miss, never a shorter answer. Planted: the head
   asked alone first. because: should.now */
'use strict';
function faults(plant) {
  const V = require('../lib/backend-vm.js'), m = new Map(), n = { c: 0 }, out = [];
  const cache = { get: k => (n.c++, m.has(k) ? m.get(k) : null), getAll: ks => (n.c++, Object.fromEntries(ks.filter(k => m.has(k)).map(k => [k, m.get(k)]))),
    put: (k, v) => { n.c++; m.set(k, v); }, putAll: o => { n.c++; Object.entries(o).forEach(([k, v]) => m.set(k, v)); }, remove: k => { n.c++; m.delete(k); }, removeAll: ks => { n.c++; ks.forEach(k => m.delete(k)); } };
  const B = V.load({ at: true, google: { CacheService: { getScriptCache: () => cache, getUserCache: () => cache },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, getProperties: () => ({}), setProperty() {}, setProperties() {}, deleteProperty() {} }) } } });
  const $ = c => B.$('(() => {' + c + '})()');
  if (plant && plant.code) $(plant.code);
  const chunk = $('return CORE_.cacheChunk;'), parts = $('return CACHE_FIRST_PARTS_;');
  const small = 'x'.repeat(100), big = 'y'.repeat(chunk * (parts + 1) - 5);
  $('cachePut_("one", ' + JSON.stringify(small) + ', 60); cachePut_("many", ' + JSON.stringify(big) + ', 60);');
  n.c = 0; const a = $('return cacheGet_("one");');
  if (a !== small) out.push('a one-part value did not come back whole'); if (n.c !== 1) out.push('a one-part value took ' + n.c + ' calls (1)');
  n.c = 0; const b = $('return cacheGet_("many");');
  if (b !== big) out.push('a value of ' + (parts + 1) + ' parts did not come back whole'); if (n.c !== 2) out.push('a value of ' + (parts + 1) + ' parts took ' + n.c + ' calls (2)');
  [...m.keys()].filter(k => /many:1$/.test(k)).forEach(k => m.delete(k));
  if ($('return cacheGet_("many");') !== '') out.push('a value with a part missing was answered, not a miss');
  return out;
}
module.exports = { fail: 'a kept value takes more trips to the cache than it needs', pass: 'a kept value is read with its head in one call, a longer one in two, a part missing a miss',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the head asked alone first', code: 'const cg0 = cacheGet_; cacheGet_ = function (k) { const c = payloadCache_(); if (!c.get(CACHE_TAG + k)) return ""; return cg0(k); };' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('cache-one-call: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b).length); miss.forEach(b => console.error('cache-one-call: a planted break was not caught: ' + b.what));
  console.log('cache-one-call: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
