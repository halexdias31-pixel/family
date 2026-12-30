/* @family. — tools/checks/scheme-split.js A PAPER'S MARK SCHEMES ASKED A FEW A CALL (30 Dec: live deploys red three runs in four on "its Mark
   scheme opened to nothing": a card on screen asks its scheme with its words, so a paper's 34 schemes went in one call, 27 s cold and past the
   site's minute under load, and the cut call drew nothing). Schemes are asked schemePerCall a call (data/settings/settings.json), the calls
   side by side; planted. because: should.now */
'use strict';
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const PLANTS = ['whole', 'flood', 'once'];
function faults(plant) {
  const out = []; let learn = R('js/learn.js');
  if (plant === 'whole') learn = learn.replace("per = all.some(t => papers[t] || /\\|/.test(t)) ? SHARED_SETTINGS.storeLimits.schemePerCall : SHARED_SETTINGS.storeLimits.libPerCall;", 'per = SHARED_SETTINGS.storeLimits.libPerCall;');
  if (plant === 'flood') learn = learn.replace('for (let k = 0; k < Math.min(LEARN_SCHEME_ASK_.inFlight, calls.length); k++) lane();', 'calls.forEach(() => lane());');
  if (plant === 'once') learn = learn.replace('if (w || n + 1 >= LEARN_SCHEME_ASK_.tries) { got(ids, w); return; }', '{ got(ids, w); return; }');
  { const L = JSON.parse(R('data/settings/settings.json')).storeLimits.value;
    if (!(L.schemeInFlight > 0 && L.schemeInFlight <= 4) || !(L.schemeTries >= 2) || !(L.schemeAgainMs > 0)) out.push('a page\'s mark-scheme calls have no cap or no second try: ' + JSON.stringify([L.schemeInFlight, L.schemeTries, L.schemeAgainMs]));
    if (!/for \(let k = 0; k < Math\.min\(LEARN_SCHEME_ASK_\.inFlight, calls\.length\); k\+\+\) lane\(\);/.test(learn)) out.push("a page's mark schemes are asked all at once, not LEARN_SCHEME_ASK_.inFlight calls at a time (live: a deploy's eight papers right after a backend push)");
    if (!/if \(w \|\| n \+ 1 >= LEARN_SCHEME_ASK_\.tries\) \{ got\(ids, w\); return; \}/.test(learn)) out.push('a mark-scheme call that came back with nothing is not asked again'); }
  const lim = JSON.parse(R('data/settings/settings.json')).storeLimits.value;
  if (!(lim.schemePerCall > 0 && lim.schemePerCall <= 10)) out.push('schemePerCall is not a few (' + lim.schemePerCall + ')');
  const m = /const all = ask\.filter\(t => t\.split\(':'\)\[0\] === pre\), (per = [^;]+);/.exec(learn);
  if (!m) return out.concat(['js/learn.js no longer splits its asks a call']);
  const SHARED_SETTINGS = { storeLimits: lim }, papers = { 'q:A|Mark scheme': 'P-A' };
  const per = (all => { let per; eval(m[1]); return per; })(Array.from({ length: 34 }, (_, i) => 'q:Q' + i + '|Mark scheme'));
  if (per > lim.schemePerCall) out.push("a paper's 34 mark schemes are asked " + per + ' a call, not ' + lim.schemePerCall + ' (live: 27 s cold, cut at a minute under load)');
  return out;
}
module.exports = { fail: "a paper's mark schemes are asked in one heavy call that a slow backend outruns", pass: 'mark schemes are asked a few a call, side by side',
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: p + ' planted', p })) };
if (require.main === module) { const f = faults(); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  if (f.length) { console.error(f.join('\n')); process.exit(1); } console.log('scheme-split: ok'); }
