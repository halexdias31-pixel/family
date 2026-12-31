/* @family. — tools/checks/miss-again.js A FILE THAT DID NOT COME IS ASKED AGAIN A FEW TIMES, THEN SAID (31 Dec: a shelf or a lazy group that
   never came was asked again every 2 s for ever, repainting each time; a page never settled and no one was told). js/store.js missAgain_ in a
   vm with a made-up clock: a key that keeps missing is asked again STORE_.missTries times, then missed (missedNow_ names it, a paint says it) and
   asked no more; missRetry_ (the failure tag's tap) asks it again; missGot_ clears it. And across js/, no timer asks a file again by itself
   (a setTimeout that calls askDone_) outside missAgain_. Planted: the tries unbounded; the shelf's own timer back. because: should.now+persons */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), R = path.join(__dirname, '../..');
const PLANTS = { forever: t => t.replace('if (++m.n <= STORE_.missTries)', 'if (++m.n || true)'),
  timer: t => t.replace("missAgain_('shelf:' + n, () => { askDone_('shelf:' + n); paint(); });", "setTimeout(() => { askDone_('shelf:' + n); paint(); }, 2000);") };
function run(read, tracked, plant) {
  const p = plant && plant.p, rd = f => { const t = fs.readFileSync(path.join(R, f), 'utf8'); return p && PLANTS[p] ? PLANTS[p](t) : t; }, out = [];
  const st = rd('js/store.js'), a = st.indexOf('const STORE_ = {'), b = st.indexOf('const missRetry_');
  if (a < 0 || b < 0) return ['js/store.js has no STORE_ or missAgain_'];
  const code = st.slice(a, st.indexOf('\n', b)), T = []; let paints = 0;
  const S = { setTimeout: f => { T.push(f); return T.length; }, clearTimeout: () => {}, paint: () => { paints++; } };
  vm.createContext(S); vm.runInContext(code + ';this.A = missAgain_; this.G = missGot_; this.N = missedNow_; this.R = missRetry_; this.K = STORE_.missTries;', S);
  let asked = 0; const again = () => { asked++; S.A('f', again); };
  S.A('f', again); for (let i = 0; i < 20 && T.length; i++) T.shift()();
  if (asked !== S.K) out.push('a file that keeps missing was asked again ' + asked + ' times, not ' + S.K + ' and then said (js/store.js missAgain_)');
  if (S.N().join() !== 'f' || !paints) out.push('a file whose tries are spent is not said (missedNow_, a paint)');
  S.R(); if (asked !== S.K + 1) out.push('the failure tag\'s tap does not ask the missed file again (missRetry_)');
  S.G('f'); if (S.N().length) out.push('a file that came is still said as missed (missGot_)');
  fs.readdirSync(path.join(R, 'js')).filter(f => /\.js$/.test(f) && f !== 'settings.js').forEach(f => {
    const t = f === 'learn.js' ? rd('js/learn.js') : fs.readFileSync(path.join(R, 'js', f), 'utf8');
    t.split('\n').filter(l => !/Tries\b/.test(l)).forEach(l => (l.match(/setTimeout\(\(\) => \{[^}]*askDone_\(/g) || []).forEach(m => out.push('js/' + f + ' asks a file again on its own timer, unbounded: ' + m.slice(0, 60) + ' (use missAgain_)'))); }); /* (a timer bounded by its own tries on its line, then said, is one: learn.js's marking, storeLimits.markAgainTries) */
  return out;
}
module.exports = { run, fail: 'a file that did not come is asked again for ever, or its failure never said', pass: 'a missed file is asked again a few times, then said, and asked again on a tap',
  breaks: [{ what: 'the tries unbounded', p: 'forever' }, { what: 'the shelf\'s own timer back', p: 'timer' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('miss-again: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
