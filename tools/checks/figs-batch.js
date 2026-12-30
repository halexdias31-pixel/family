/* @family. — tools/checks/figs-batch.js THE FIGURES OF A CALL ARE READ AT ONCE (audit, 30 Dec: live, a guest's words call for 8 AQA 8462 June
   2024 1F questions took 21-65 s; two pictured ones 23 s cold, 3.5 s warm: each figure a Drive search by name, then a read, one after
   another). backend/library-figs.gs figsWarm_ run with Drive stubbed: six pictures named by three stored texts are found in one search of the
   folder and read in one fetchAll, a wrong file of the same name passed over, no by-name search made, the Figures book never opened, and the texts then join whole.
   Planted: the files read alone again; a wrong file's text taken. because: should.now */
'use strict';
function faults(plant) {
  const out = [], files = [], props = { FIGS_FOLDER_ID: 'F' }, calls = { search: 0, fetchAll: 0, byName: 0, book: 0 };
  const crypto = require('crypto');
  const folder = { isTrashed: () => false, getId: () => 'F', getFilesByName: n => { calls.byName++; const l = files.filter(f => f.name === n); let i = 0;
    return { hasNext: () => i < l.length, next: () => { const f = l[i++]; return { isTrashed: () => false, getBlob: () => ({ getDataAsString: () => f.text }) }; } }; } };
  const resp = (code, text) => ({ getResponseCode: () => code, getContentText: () => text });
  const google = { PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = v; } }) },
    DriveApp: { getFolderById: () => folder }, ScriptApp: { getOAuthToken: () => 't' }, SpreadsheetApp: { openById: () => { calls.book++; throw new Error('no book'); } },
    CacheService: { getScriptCache: () => ({ getAll: () => ({}), get: () => null, put: () => {}, putAll: () => {} }) },
    UrlFetchApp: { fetch: u => { calls.search++; const q = decodeURIComponent(String(u).split('q=')[1] || ''), names = [...q.matchAll(/name = '([^']+)'/g)].map(m => m[1]);
        return resp(200, JSON.stringify({ files: files.map((f, i) => ({ f, i })).filter(x => names.includes(x.f.name)).map(x => ({ id: 'id' + x.i, name: x.f.name })) })); },
      fetchAll: reqs => { calls.fetchAll++; return reqs.map(r => resp(200, files[+/\/id(\d+)\?/.exec(r.url)[1]].text)); } },
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, computeDigest: (a, s) => Array.from(crypto.createHash('sha256').update(String(s)).digest()),
      base64Encode: b => Buffer.from(b.map(x => x & 255)).toString('base64') } };
  const fs = require('fs'), path = require('path'), F = 'library-figs.gs', own = fs.readFileSync(path.join(__dirname, '../../backend', F), 'utf8');
  const B = require('../lib/backend-vm.js').load({ at: true, google, src: plant && plant.swap ? { [F]: own.replace(plant.swap[0], plant.swap[1]) } : {} });
  if (plant && plant.swap && own.indexOf(plant.swap[0]) === -1) return ['the planted break did not apply: ' + plant.what];
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  if (plant && plant.code) $(plant.code);
  const pics = [1, 2, 3, 4, 5, 6].map(i => Buffer.from('picture ' + i).toString('base64')), hs = pics.map(b => $('return figsHash_(' + JSON.stringify(b) + ');'));
  if (hs.some(h => typeof h !== 'string' || h.length < 8)) return ['figsHash_ did not run (' + hs[0] + ')'];
  pics.forEach((b, i) => { if (i === 0) files.push({ name: hs[i], text: 'png:' + Buffer.from('another').toString('base64') }); files.push({ name: hs[i], text: 'png:' + b }); });
  const texts = [0, 2, 4].map(i => '{"html":"<img src=\\"fig:png:' + hs[i] + '\\"><img src=\\"fig:png:' + hs[i + 1] + '\\">"}');
  const joined = $('FIGS_MEM_ = {}; FIGS_SHEET_ = null; figsWarm_(' + JSON.stringify(texts) + '); return ' + JSON.stringify(texts) + '.map(t => figsIn_(t));');
  if (!Array.isArray(joined)) return ['figsWarm_ did not run: ' + joined];
  if (calls.book) out.push('the Figures book opened though the files held every figure (the files are read first)');
  if (calls.byName) out.push(calls.byName + ' figure(s) searched by name one at a time');
  if (calls.search !== 1 || calls.fetchAll !== 1) out.push('the figures took ' + calls.search + ' search(es) and ' + calls.fetchAll + ' fetchAll(s), not one of each');
  joined.forEach((j, n) => [0, 1].forEach(k => { const i = n * 2 + k; if (String(j).indexOf('data:image/png;base64,' + pics[i]) === -1) out.push('picture ' + (i + 1) + ' not joined whole'); }));
  return out;
}
module.exports = { fail: 'the figures of a call are read one by one, or a wrong file is served', pass: 'the figures of a call are found in one search and read at once, each checked by its hash',
  run: (t, tr, plant) => faults(plant),
  breaks: [{ what: 'the files read alone again', code: 'figsFilesIn_ = function () { return {}; };' },
    { what: 'a wrong file\'s text taken', swap: ['if (figsHash_(f.b64) !== h) return; out[h] = f;', 'out[h] = f;'] }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('figs-batch: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) { console.error('figs-batch: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('figs-batch: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
