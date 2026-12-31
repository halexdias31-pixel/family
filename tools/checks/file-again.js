/* @family. — tools/checks/file-again.js A FILE'S FETCH THAT FAILS IS ASKED ONCE MORE AT ONCE (signed walk, 31 Dec, WebKit: slices cut as the service
   worker's context closed waited STORE_.retryMs, 5 s a screen). js/store.js getNow_ run in a sandbox: a file whose first fetch fails comes on the
   second, at once; a file that fails twice is no signal; a backend ask (a body) is never asked twice. Planted: the second ask taken out. because: should.now */
'use strict';
const vm = require('vm');
const PLANTS = { once: t => t.replace('(!again && !(o && o.body) ? getNow_(u, o, true) : Promise.reject(e))', 'Promise.reject(e)') };
function run(read, tracked, P0) { const plant = P0 && (P0.p || P0); let T = read("js/store.js"); if (plant) T = PLANTS[plant](T);
  const a = T.indexOf('const readCut_ = '), b = T.indexOf("\n", T.indexOf('const getNow_ = ')); if (a < 0 || b < 0) return ['js/store.js: getNow_ not found'];
  const rest = T.slice(T.indexOf('const getNow_ = ')), end = rest.indexOf('return null; });') + 'return null; });'.length;
  const src = T.slice(a, T.indexOf("\n", a)) + '\n' + rest.slice(0, end);
  /* synchronous thenables, so the sandbox settles in one call (as tools/checks/mixed-goes.js) */
  const S = v => ({ then: f => { try { const r = f ? f(v) : v; return r && r.then ? r : S(r); } catch (e) { return E(e); } }, catch: () => S(v) });
  const E = e => ({ then: () => E(e), catch: f => { try { const r = f(e); return r && r.then ? r : S(r); } catch (x) { return E(x); } } });
  const box = fails => { let n = 0; const B = { STORE: {}, STORE_: { readMs: 1, askMs: 1 }, AbortSignal: undefined, SAVE: undefined, Promise: { reject: E },
    fetch: () => (++n <= fails ? E(new Error('cut')) : S({ ok: true, json: () => ({ ok: 1 }) })) }; vm.runInNewContext(src + '\nthis.getNow_ = getNow_;', B); return [B, () => n]; };
  const got = p => { let v = 'pending'; p.then(x => { v = x; }); return v; }, out = [];
  const [b1] = box(1), [b2] = box(2), [b3, n3] = box(1);
  const x1 = got(b1.getNow_('data/q/a.json')), x2 = got(b2.getNow_('data/q/a.json')); got(b3.getNow_('https://x/exec', { body: '{}' }));
  if (!(x1 && x1.ok)) out.push('a file whose first fetch failed was not asked again at once (' + JSON.stringify(x1) + ')'); if (x2 !== null) out.push('a file that failed twice was not taken as no signal (' + JSON.stringify(x2) + ')');
  if (n3() !== 1) out.push('a backend ask was asked ' + n3() + ' times'); return out; }
module.exports = { run, fail: 'a file whose fetch failed once waits seconds to be asked again', pass: 'a file whose fetch failed is asked once more at once; a backend ask never twice', breaks: [{ what: 'the second ask taken out', p: 'once' }] };
