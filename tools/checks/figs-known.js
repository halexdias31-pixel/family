/* @family. — tools/checks/figs-known.js A FIGURE KNOWN HELD IS NOT LOOKED FOR AGAIN (30 Dec: live, a papers pack's pictures took 15-43 s of
   its ~85 s, every re-read sending the same figures, each looked up in the Figures book's index and by a Drive search of its own).
   backend/library-figs.gs figsOutMany_ run with Drive and the cache stubbed: three new figures are kept (three searches, three files), then
   the same three sent again are found in the cache: no search, no index read, the same references. Planted: the cache not asked. because: should.now */
'use strict';
function faults(plant) {
  const out = [], files = [], props = { FIGS_FOLDER_ID: 'F' }, c = { big: 0, search: 0, index: 0, batch: 0, all: 0, puts: 0, made: 0, fetches: 0 }, cache = {};
  const wrap = f => ({ isTrashed: () => f.trashed, setTrashed: b => { f.trashed = !!b; }, getBlob: () => ({ getDataAsString: () => f.text }), getId: () => 'x' });
  const folder = { isTrashed: () => false, getId: () => 'F', createFile: (n, t) => { c.made++; const f = { name: n, text: t, trashed: false }; files.push(f); return Object.assign(wrap(f), { getId: () => 'id-' + n }); },
    getFilesByName: n => { c.search++; const l = files.filter(f => f.name === n).map(wrap); let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; } };
  const store = { get: k => cache[k] || null, getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; },
    put: (k, v) => { c.puts++; cache[k] = v; }, putAll: o => { c.puts++; if (Object.values(o).some(v => String(v).length > 90000)) { c.big++; throw new Error('Argument too large'); } Object.assign(cache, o); }, remove: k => { delete cache[k]; } };
  const google = { PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = v; } }) },
    DriveApp: { getFolderById: () => folder, createFolder: () => folder, getFileById: id => { c.all++; const f = files.find(x => 'id-' + x.name === id && !x.trashed); if (!f) throw new Error('no file'); return wrap(f); } }, ScriptApp: { getOAuthToken: () => 't' },
    UrlFetchApp: { fetch: u => { c.batch++; const q = decodeURIComponent(String(u).split('q=')[1] || ''), names = q.split("name = '").slice(1).map(x => x.split("'")[0]);
      const body = JSON.stringify({ files: files.filter(f => !f.trashed && names.includes(f.name)).map(f => ({ name: f.name, id: 'id-' + f.name })) }); return { getResponseCode: () => 200, getContentText: () => body }; },
      fetchAll: reqs => { c.fetches++; if (reqs[0] && reqs[0].method === 'post') return reqs.map(r => { const m = /"name":"([^"]+)"/.exec(r.payload), body = String(r.payload).split('\r\n\r\n')[2].split('\r\n--')[0];
        files.push({ name: m[1], text: body, trashed: false }); return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ id: 'id-' + m[1] }) }; });
        if (/alt=media/.test(reqs[0] && reqs[0].url) && reqs.every(r => r.headers)) { c.media = (c.media || 0) + reqs.filter(r => /files\/id-/.test(r.url)).length; } if (/alt=media/.test(reqs[0] && reqs[0].url) && reqs.every(r => r.headers)) return reqs.map(r => { const n = decodeURIComponent(r.url.split('/').pop().split('?')[0]).replace(/^id-/, ''), f = files.find(x => x.name === n && !x.trashed); return { getResponseCode: () => (f ? 200 : 404), getContentText: () => (f ? f.text : '') }; });
        c.all++; return reqs.map(r => { const n = decodeURIComponent(r.url.split('/').pop().split('?')[0]).replace(/^id-/, ''), f = files.find(x => x.name === n && !x.trashed); return { getResponseCode: () => (f ? 200 : 404), getContentText: () => (f ? f.text : '') }; }); } }, CacheService: { getScriptCache: () => store, getUserCache: () => store },
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, computeDigest: (a, s) => Array.from(require('crypto').createHash('sha256').update(String(s)).digest()),
      base64Encode: b => Buffer.from(b.map(x => x & 255)).toString('base64') } };
  const B = require('../lib/backend-vm.js').load({ at: true, google });
  B.$('figsSheet_ = () => ({}); figsIndex_ = () => { (globalThis.__c = globalThis.__c || { n: 0 }).n++; return {}; };');
  if (plant === 'cache') B.$('figsKnown_ = () => ({});');
  if (plant === 'each') B.$('figsNamed_ = () => ({});');
  if (plant === 'big') B.$("figsResolve_ = eval('(' + String(figsResolve_).replace('if (put[k].length > CACHE_CHUNK) {', 'if (false) {') + ')');");
  if (plant === 'puts') B.$("figsResolve_ = eval('(' + String(figsResolve_).replace('try { cache.putAll(put, FIGS_.cacheS); } catch (err) {', 'try { Object.keys(put).forEach(k => cache.put(k, put[k], 1)); } catch (err) {') + ')');");
  if (plant === 'alone') B.$('figsFilesNew_ = () => ({});');
  if (plant === 'ids') B.$('figsIdsSay_ = () => {};');
  const svg = k => '<svg viewBox="0 0 10 10">' + ('<line x1="' + k + '" y1="0" x2="10" y2="10"/>').repeat(10) + '</svg>';
  const words = [1, 2, 3].map(k => JSON.stringify({ html: '<p>Q' + k + '</p>' + svg(k) }));
  const first = B.$('figsOutMany_(' + JSON.stringify(words) + ')');
  const s1 = c.search, i1 = B.$('(globalThis.__c || { n: 0 }).n');
  const again = B.$('figsOutMany_(' + JSON.stringify(words) + ')');
  const s2 = c.search - s1, i2 = B.$('(globalThis.__c || { n: 0 }).n') - i1;
  if (files.length !== 3 || first.some(w => /<svg viewBox/.test(w))) out.push('three new figures were not each kept once and referenced (' + files.length + ' files)');
  if (!/if \(put\[k\]\.length > CACHE_CHUNK\) \{ libCacheChunks_\(bigs[^}]*delete put\[k\]; \}/.test(B.$('String(figsResolve_)'))) out.push('a picture past the cache limit fails the whole cache write (live, 4-5 s), then each is written alone (one past it is kept in pieces of its own, figs-big-kept.js)');
  if (c.made) out.push('three new figures were each made by a call of their own (' + c.made + '), not uploaded together');
  if (s1) out.push('three new figures were each looked for by a Drive search of their own (' + s1 + '), not in one search');
  if (s2 || i2) out.push('the same figures sent again were looked for again: ' + s2 + ' Drive searches, ' + i2 + ' index reads');
  /* SERVED BY ID (30 Dec: a by-name search ~9.5 s a figure): the words served on a cold instance, each picture read by the id kept at write (DriveApp.getFileById), never a folder search: live, ~9.5 s each */
  { Object.keys(cache).filter(k => /^fg:/.test(k)).forEach(k => { delete cache[k]; }); B.$('Object.keys(FIGS_MEM_).forEach(k => { delete FIGS_MEM_[k]; }); figsSheet_ = () => null;');
    const s0 = c.search, b0 = c.batch, a0 = c.all, m0 = c.media || 0, p0 = c.puts, served = B.$('figsIn_(' + JSON.stringify(first.join('\n')) + ')');
    if (c.puts - p0 > 2) out.push('a cold serve wrote the cache ' + (c.puts - p0) + ' times, not once for its pictures and once for their ids (live, 1.4-3.2 s a write)');
    if (served !== words.join('\n')) out.push('the words did not serve back with their picture');
    if (c.search - s0 || c.batch - b0 || (c.all - a0) + ((c.media || 0) - m0) !== 3) out.push('a figure was served by a search (' + (c.search - s0) + ' by name, ' + (c.batch - b0) + ' listed), not by the id kept at write (' + ((c.all - a0) + ((c.media || 0) - m0)) + ' read by id)'); }
  if (JSON.stringify(again) !== JSON.stringify(first)) out.push('the same words sent again were not given the same references');
  return out;
}
const PLANTS = ['cache', 'each', 'ids', 'puts', 'alone', 'big'];
module.exports = { fail: 'a figure already held is looked for again on every pack', pass: 'a figure known held is referenced from the cache, never looked for again',
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: 'the ' + p + ' not asked', p })) };
if (require.main === module) { const f = faults(); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  f.forEach(x => console.error('figs-known: ' + x)); console.log('figs-known: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
