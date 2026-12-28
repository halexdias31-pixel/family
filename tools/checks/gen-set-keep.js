/* @family. — tools/checks/gen-set-keep.js A GENERATED SET IS KEPT ONLY WHOLE (live 25 Dec, pt-BR walk: a generated slope question's answers got
   "Can not be marked yet" or nothing): backend/post-marks.gs marksGenSet_, run with the site answering no keys, keeps nothing, and with its
   keys keeps the set; asked fresh it reads the site again past what is kept. Planted: an empty set kept; fresh ignored. because: should.now */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let b = read('backend/post-marks.gs');
  if (p === 'keep') b = b.replace('if (Object.keys(out).length && Object.keys(keys).length) try {', 'try {');
  if (p === 'fresh') b = b.replace('if (!fresh) try { const hit', 'try { const hit');
  const i = b.indexOf('function marksGenSet_('), j = b.indexOf('\n}\n', i); if (i < 0) return ['backend/post-marks.gs: marksGenSet_ not found'];
  const kept = {}, site = {};
  const C = { S: x => (x == null ? '' : String(x)), MARKS_GEN_KEEP_S: 60,
    CacheService: { getScriptCache: () => ({ get: k => kept[k] || null, put: (k, v) => { kept[k] = v; } }) },
    rowCache_: () => ({ get: k => kept[k] || null, put: (k, v) => { kept[k] = v; } }), /* core.gs: the per-row cache */
    fetchSiteThenRaw_: (f, take) => ({ got: site[f] == null ? null : take(site[f]) }),
    genKeysOf_: p => (site['data/gen/keys/' + p + '.json'] == null ? {} : JSON.parse(site['data/gen/keys/' + p + '.json'])) }; /* the backend's own keys (gen-keys.gs) */
  vm.runInNewContext(b.slice(i, j + 2) + '\nthis.f = marksGenSet_;', C);
  site['data/gen/P-X.json'] = JSON.stringify({ q1: { html: 'Gradient?' } });
  C.f('P-X'); if (Object.keys(kept).length) out.push('a set read without its keys is kept (its questions would read "Can not be marked yet" until it expires)');
  site['data/gen/keys/P-X.json'] = JSON.stringify({ q1: { answer: '-4' } });
  C.f('P-X'); if (!Object.keys(kept).length) out.push('a whole set is never kept');
  site['data/gen/keys/P-X.json'] = JSON.stringify({ q1: { answer: '-5' } }); /* a deploy changed it */
  const r = C.f('P-X', true); if (!r.q1 || r.q1.answer !== '-5') out.push('a set asked afresh is not read again from the site (a deploy\'s change stays unmarked)');
  return out;
}
module.exports = { run, fail: 'a generated set can be kept without its keys', pass: 'a generated set kept only whole, read afresh when asked',
  breaks: [{ what: 'an empty set kept', p: 'keep' }, { what: 'fresh ignored', p: 'fresh' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('gen-set-keep: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('gen-set-keep: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
