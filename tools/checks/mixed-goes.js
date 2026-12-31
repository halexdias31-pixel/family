/* @family. — tools/checks/mixed-goes.js A PAGE WHOSE BUNDLE REFUSED TO RUN GOES TO THE LIVE VERSION AT ONCE (WebKit walk, 31 Dec, mid-deploy:
   a bundle under a page of another stamp stopped at its seal, tools/build-stamp.js; index.html's versionCheck_ waited for the person's next tap
   to swap, so three screens stood blank 30 s each, and its own `typeof WAIT` threw on the bundle's unset name). Run, not read: index.html's
   version script in a sandbox whose stamp.txt says a newer stamp, a bundle of that stamp reporting in, the WAIT and learnInk_ names unset as a
   refused bundle leaves them (reading them throws): the page goes to ?v=<new> with no tap; with an answer typed and unsent it waits.
   Planted: the swap waits for a tap again. because: should.now */
'use strict';
const vm = require('vm');
const PLANTS = { tap: t => t.replace("if (mixed && !unsent()) { swap(t ? addr(['v=' + t]) : u, t); return; }", '') };
function script(html) { const a = html.indexOf('var STALE_N_'), e = html.indexOf("})();\n  versionCheck_('');", a), b = e + 5; return a < 0 || e < 0 ? null : html.slice(a, b); }
/* a promise that settles at once, so the rule runs synchronously as tools/ci.js asks */
const S = v => (v && v.__s ? v : { __s: 1, then(f) { try { return S(f ? f(v) : v); } catch (e) { return E(e); } }, catch() { return this; } });
const E = e => ({ __s: 1, then() { return this; }, catch(g) { return S(g(e)); } });
function once(src, typed) {
  const went = [], NEW = 'bbbbbbbbbbbb', OLD = 'aaaaaaaaaaaa', box = { value: typed ? 'an answer' : '', dataset: {} };
  const ctx = { BUILD_STAMP: OLD, location: { search: '', pathname: '/', hash: '#type=Task', protocol: 'https:', replace: u => went.push(u) },
    document: { querySelectorAll: () => [box], getElementById: () => null, addEventListener: () => {} }, sessionStorage: { getItem: () => '', setItem: () => {} },
    fetch: u => S({ ok: true, text: () => S(/^stamp/.test(u) ? NEW : "var BUILD_STAMP = '" + NEW + "';") }), wordOf_: w => w, setTimeout: () => 0 };
  ctx.window = ctx;
  vm.createContext(ctx);
  /* the names a refused bundle leaves unset: reading them throws, as a TDZ binding does */
  vm.runInContext("Object.defineProperty(this, 'WAIT', { get() { throw new ReferenceError(\"Cannot access 'WAIT' before initialization\"); } }); Object.defineProperty(this, 'learnInk_', { get() { throw new ReferenceError('unset'); } });", ctx);
  vm.runInContext(src + "\nversionCheck_('" + NEW + "');", ctx);
  return went;
}
function run(read, tracked, plant) {
  let src = script(read('index.html')); if (!src) return ['index.html holds no version script'];
  if (plant && plant.p && PLANTS[plant.p]) src = PLANTS[plant.p](src);
  let r; try { r = [once(src, false), once(src, true)]; } catch (e) { return ['the version script threw: ' + e.message]; }
  const f = []; if (!(r[0].length === 1 && /[?&]v=bbbbbbbbbbbb/.test(r[0][0]))) f.push('a page whose bundle refused to run did not go to the live version at once (went: ' + JSON.stringify(r[0]) + ')');
  if (r[1].length) f.push('a page with an answer typed and unsent was swapped under it'); return f; }
module.exports = { fail: 'a page whose bundle refused to run waits for a tap', pass: 'a page whose bundle refused to run goes to the live version at once, never over an unsent answer', run, breaks: [{ what: 'the swap waits for a tap again', p: 'tap' }] };
