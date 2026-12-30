/* @family. — tools/checks/lib-one-put.js ONE CACHE WRITE A LIBRARY READ (live, 30 Dec: a mark scheme ask of six ids took 27-46 s, 24-25 s of
   it four or five cache writes of 2-10 s each, one a row read and one for the hot list; the page's 60 s cut came first and every deploy went
   red on "opened to nothing"). backend/library.gs libContent_ run with the cache and a book stubbed: six cold ids, then the same six warm,
   write the cache at most once each call, and serve the same words. Planted: each row written as it is read. because: should.now */
'use strict';
function faults(plant) {
  const out = [], cache = {}, c = { puts: 0 };
  const store = { get: k => (k in cache ? cache[k] : null), getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; },
    put: (k, v) => { c.puts++; cache[k] = v; }, putAll: o => { c.puts++; Object.assign(cache, o); }, remove: k => { delete cache[k]; } };
  const google = { CacheService: { getScriptCache: () => store, getUserCache: () => store },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => '7', setProperty: () => {} }) } };
  const B = require('../lib/backend-vm.js').load({ at: true, google });
  const ids = [1, 2, 3, 4, 5, 6].map(i => 'Q-X-0' + i), rows = ids.map(id => [id, JSON.stringify({ html: '<p>' + id + '</p>' })]);
  B.$('LIB_FILES.__t = { prefix: "zt", tab: "T" }; libDefOf_ = t => (/^zt:/.test(t) ? { key: "__t", id: t.slice(3) } : null); figsIn_ = s => s;' +
    'libRowIn_ = r => ({ id: r[0], json: r[1] }); globalThis.__rows = ' + JSON.stringify(rows) + ';' +
    'libWhere_ = (def, gen, cache, fresh, want) => { const at = {}; want.forEach(id => { const i = __rows.findIndex(r => r[0] === id); if (i >= 0) at[id] = { key: "b", row: i + 2 }; });' +
    ' return { at, sheets: { b: { getRange: (r, c, n) => ({ getValues: () => __rows.slice(r - 2, r - 2 + n) }) } }, shelves: [] }; };');
  if (plant === 'each') B.$("libContent_ = eval('(' + String(libContent_).split('libCacheChunks_(put, keyOf(t), have.json);').join('libCachePut_(cache, keyOf(t), have.json);') + ')');");
  const ask = JSON.stringify(ids.map(id => 'zt:' + id));
  const first = B.$('libContent_(' + ask + ')'), p1 = c.puts, again = B.$('libContent_(' + ask + ')'), p2 = c.puts - p1;
  if (Object.keys(first.tasks).length !== 6 || first.missing.length) out.push('six ids did not serve their six rows (' + Object.keys(first.tasks).length + ' served, ' + first.missing.length + ' missing)');
  if (p1 > 1) out.push('a cold read of six ids wrote the cache ' + p1 + ' times, not once (live, 2-10 s a write)');
  if (p2 > 1) out.push('a warm read of six ids wrote the cache ' + p2 + ' times, not once');
  if (JSON.stringify(again.tasks) !== JSON.stringify(first.tasks)) out.push('the same ids read warm did not serve the same words');
  return out;
}
const PLANTS = ['each'];
module.exports = { fail: 'a library read writes the cache once a row', pass: 'a library read writes the cache once a call',
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: 'each row written as it is read', p })) };
if (require.main === module) { const f = faults(); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  f.forEach(x => console.error('lib-one-put: ' + x)); console.log('lib-one-put: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
