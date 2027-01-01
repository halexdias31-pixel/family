/* @family. — tools/checks/read-no-dirty.js A READ MOVES NO DATA (CI, 1 Jan: answer-path 190 s over its shard's minutes; every answer of the library's
   words or marks moved STUFF_V_, so each remade the ~17,000 records, shell.js recOf_ REC_V_, and recounted their details). js/store.js api run
   in a vm with a read (`api(body, true)`) leaves STUFF_V_ as it was and a write moves it; js/learn.js asks the words (door get) and the marks
   (door mark) as reads, their answers moving their own versions (WORDS_V_, TRIED_V_). Planted: a read dirtying again, the words and the marks
   asked as writes. because: should.now */
'use strict';
const vm = require('vm');
const PLANTS = {
  store: { f: 'js/store.js', s: t => t.replace('const dirty = read ? () => {} : stuffDirty_;', 'const dirty = stuffDirty_;') },
  words: { f: 'js/learn.js', s: t => t.replace("KINDS_()[act] ? { kind: act } : { activity: act }), true)", "KINDS_()[act] ? { kind: act } : { activity: act }))") },
  marks: { f: 'js/learn.js', s: t => t.replace("ea ? { earlier: ea } : {})) }, true)", "ea ? { earlier: ea } : {})) })") },
};
/* each api( call of js/learn.js whose body asks `door`, as written: its text up to its own closing bracket */
const calls = (src, door) => { const out = []; let i = -1; while ((i = src.indexOf('api(', i + 1)) !== -1) { let d = 0, j = i + 3; for (; j < src.length; j++) { const c = src[j]; if (c === '(') d++; else if (c === ')' && --d === 0) break; }
  const s = src.slice(i, j + 1); if (s.indexOf("door: '" + door + "'") !== -1) out.push(s); } return out; };
function run(read, tracked, P0) {
  const plant = P0 && (P0.p || P0), P = plant && PLANTS[plant], src = f => (P && P.f === f ? P.s(read(f)) : read(f));
  if (P && src(P.f) === read(P.f)) return ['the plant ' + plant + ' found nothing to undo'];
  const bad = [], store = src('js/store.js'), box = { console, window: {}, paint: () => {}, localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    fetch: () => new Promise(() => {}), setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, navigator: { onLine: true }, document: { getElementById: () => null, addEventListener: () => {} },
    addEventListener: () => {}, SHARED_SETTINGS: { backendBase: { use: '', worker: '' } } };
  box.window = box;
  try { vm.runInNewContext(store + '\nthis.api = api; this.v = () => STUFF_V_;', box); } catch (e) { return ['js/store.js does not load on its own: ' + e.message]; }
  const at = box.v(); try { box.api({ action: 'task', door: 'get', ids: [] }, true); } catch (e) { /* the send needs the page; the version is moved before it */ }
  if (box.v() !== at) bad.push('a read (api(body, true)) moved STUFF_V_, so its answer remakes every record');
  const at2 = box.v(); try { box.api({ action: 'task', door: 'save' }); } catch (e) { /* as above */ }
  if (box.v() === at2) bad.push('a write left STUFF_V_ as it was, so what it changed is never drawn');
  const learn = src('js/learn.js');
  ['get', 'mark'].forEach(door => { const c = calls(learn, door); if (!c.length) bad.push('js/learn.js asks no door ' + door);
    c.filter(s => !/,\s*true\)$/.test(s)).forEach(s => bad.push('js/learn.js asks door ' + door + ' as a write (no `, true`): ' + s.slice(0, 80))); });
  return bad;
}
module.exports = { run, fail: 'a read moves the data version', pass: 'a read (the words, the marks) moves no data version; a write does', breaks: [{ what: 'a read dirtying again', p: 'store' }, { what: 'the words asked as a write', p: 'words' }, { what: 'the marks asked as a write', p: 'marks' }] };
