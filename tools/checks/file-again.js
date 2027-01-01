/* @family. — tools/checks/file-again.js A FILE'S FETCH THAT FAILS IS ASKED ONCE MORE AT ONCE (signed walk, 31 Dec, WebKit: slices cut as the service
   worker's context closed waited STORE_.retryMs, 5 s a screen). js/store.js getNow_ run in a sandbox: a file whose first fetch fails comes on the
   second, at once; a file that fails twice is no signal; a backend ask (a body) is never asked twice. Planted: the second ask taken out. because: should.now */
'use strict';
const vm = require('vm');
const PLANTS = { once: t => t.replace("(!again && !(o && o.body) ? getNow_(u + (u.indexOf('?') < 0 ? '?' : '&') + 'again=1', o, true) : Promise.reject(e))", 'Promise.reject(e)'), same: t => t.replace("getNow_(u + (u.indexOf('?') < 0 ? '?' : '&') + 'again=1', o, true)", 'getNow_(u, o, true)'), wait: t => t.replace('(again || (o && o.body) ? fetch(u, readCut_(o)) :', '(true ? fetch(u, readCut_(o)) :') };
function run(read, tracked, P0) { const plant = P0 && (P0.p || P0); let T = read("js/store.js"); if (plant) T = PLANTS[plant](T);
  const a = T.indexOf('const readCut_ = '), g = T.indexOf('const fileLate_ = '); if (a < 0 || g < 0 || T.indexOf('const getNow_ = ') < 0) return ['js/store.js: getNow_ or fileLate_ not found'];
  const rest = T.slice(T.indexOf('const getNow_ = ')), end = rest.indexOf('return null; });') + 'return null; });'.length;
  const src = T.slice(a, T.indexOf('\n', a)) + '\n' + T.slice(g, T.indexOf('\n', T.indexOf('\n', g) + 1)) + '\n' + rest.slice(0, end);
  /* A PROMISE THAT SETTLES AT ONCE (the sandbox runs in one call, as tools/checks/mixed-goes.js), and a clock moved by hand */
  class SP { constructor(ex) { this.s = 0; this.q = []; const go = (s, v) => { if (this.s) return; if (s === 1 && v && typeof v.then === 'function') { v.then(x => go(1, x), e => go(2, e)); return; } this.s = s; this.v = v; this.q.splice(0).forEach(f => f()); };
      try { ex(v => go(1, v), e => go(2, e)); } catch (e) { go(2, e); } }
    then(f, r) { return new SP((res, rej) => { const run = () => { const h = this.s === 1 ? f : r; if (!h) return (this.s === 1 ? res : rej)(this.v); try { res(h(this.v)); } catch (e) { rej(e); } }; if (this.s) run(); else this.q.push(run); }); }
    catch(r) { return this.then(null, r); } static reject(e) { return new SP((res, rej) => rej(e)); } static resolve(v) { return new SP(res => res(v)); } }
  const box = plan => { let n = 0; const timers = []; const B = { STORE: {}, STORE_: { readMs: 1, askMs: 1, retryMs: 1 }, AbortSignal: undefined, SAVE: undefined, Promise: SP, setTimeout: f => timers.push(f), clearTimeout: () => {},
    urls: [], fetch: u => { B.urls.push(u); const w = plan[n++] || 'ok'; return w === 'cut' ? SP.reject(new Error('cut')) : w === 'hang' ? new SP(() => {}) : SP.resolve({ ok: true, json: () => ({ ok: 1 }) }); } };
    vm.runInNewContext(src + '\nthis.getNow_ = getNow_;', B); return [B, () => n, () => timers.splice(0).forEach(f => f())]; };
  const got = p => { let v = 'pending'; p.then(x => { v = x; }); return () => v; }, out = [];
  const [b1] = box(['cut']), [b2] = box(['cut', 'cut']), [b3, n3] = box(['cut']), [b4, , tick4] = box(['hang']);
  const x1 = got(b1.getNow_('data/q/a.json')), x2 = got(b2.getNow_('data/q/a.json')); got(b3.getNow_('https://x/exec', { body: '{}' })); const x4 = got(b4.getNow_('data/q/a.json'));
  if (!(x1() && x1().ok)) out.push('a file whose first fetch failed was not asked again at once (' + JSON.stringify(x1()) + ')'); if (x2() !== null) out.push('a file that failed twice was not taken as no signal (' + JSON.stringify(x2()) + ')');
  if (n3() !== 1) out.push('a backend ask was asked ' + n3() + ' times');
  if (x4() !== 'pending') out.push('a hanging file was given up before its time'); tick4(); if (!(x4() && x4().ok)) out.push('a file whose first fetch hangs was not given up and asked again (' + JSON.stringify(x4()) + ')');
  if (b4.urls.length !== 2 || b4.urls[1] === b4.urls[0]) out.push('a hanging file was asked again under the same address (' + b4.urls.join(' , ') + '): its stuck fetch is joined'); else tick4();
  return out; }
module.exports = { run, fail: 'a file whose fetch failed once waits seconds to be asked again', pass: 'a file whose fetch failed is asked once more at once; a backend ask never twice', breaks: [{ what: 'the second ask taken out', p: 'once' }, { what: 'a hanging file waited on', p: 'wait' }, { what: 'asked again under the same address', p: 'same' }] };
