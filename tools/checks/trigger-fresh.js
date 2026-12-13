/* @family. — tools/checks/trigger-fresh.js A TRIGGER IS ITS OWN REQUEST (stability refactor: no request state in globals): Apps Script runs a
   time or edit trigger on an instance that may just have answered a doGet/doPost, so every handler a trigger names (ScriptApp.newTrigger's
   word, said literally or through a constant or list, and every *Nightly job) begins by putting the globals back (core.gs requestFresh_),
   itself or through the one function it hands to. Planted: keepWarm without it; the nightly job runner without it. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
function bodyOf(src, fn) { const i = src.search(new RegExp('\\nfunction ' + fn + '\\(')); if (i < 0) return null;
  const line = src.slice(i + 1, src.indexOf('\n', i + 1)); return /\}\s*$/.test(line) ? line : src.slice(i + 1, src.indexOf('\n}', i + 1)); }
function faults(plant) {
  const dir = path.join(ROOT, 'backend');
  let src = '\n' + fs.readdirSync(dir).filter(f => f.endsWith('.gs')).sort().map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  if (plant && plant.drop) { if (src.indexOf(plant.drop) < 0) return ['plant not found: ' + plant.drop]; src = src.replace(plant.drop, plant.put || ''); }
  const consts = {}; let m; const cre = /^const\s+([A-Z_]+)\s*=\s*(\[[^\]]*\]|'[^']*')/gm;
  while ((m = cre.exec(src))) consts[m[1]] = (m[2].match(/'([^']*)'/g) || []).map(x => x.slice(1, -1));
  const handlers = new Set(), tre = /ScriptApp\.newTrigger\(\s*('([^']*)'|[A-Z_]+|fn)\s*\)/g;
  while ((m = tre.exec(src))) { if (m[2]) handlers.add(m[2]); else if (consts[m[1]]) consts[m[1]].forEach(h => handlers.add(h)); }
  consts.DAILY_JOBS && consts.DAILY_JOBS.forEach(h => handlers.add(h));
  (src.match(/^function (\w+Nightly)\(/gm) || []).forEach(l => handlers.add(l.slice(9, -1)));
  const out = [];
  if (handlers.size < 8) out.push('only ' + handlers.size + ' trigger handlers found; the reading of ScriptApp.newTrigger has gone stale');
  const fresh = (fn, depth) => { const b = bodyOf(src, fn); if (b == null) return null;
    if (b.indexOf('requestFresh_' + '()') !== -1) return true; if (!depth) return false;
    const calls = (b.replace(/^[^{]*\{/, '').match(/\b([A-Za-z_]\w*)\(/g) || []).map(c => c.slice(0, -1)).filter(c => c !== fn);
    return calls.some(c => fresh(c, depth - 1) === true); };
  [...handlers].sort().forEach(h => { const r = fresh(h, 1);
    if (r === null) out.push('trigger handler `' + h + '` has no function in backend/');
    else if (!r) out.push('trigger handler `' + h + '` does not begin with requestFresh_(), so it runs on whatever the last request left in the globals'); });
  return out;
}
module.exports = { fail: 'a trigger runs on the globals an earlier request left', pass: 'every trigger handler starts from requestFresh_()',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'keepWarm without requestFresh_', drop: 'function keepWarm() { requestFresh_(); ', put: 'function keepWarm() { ' },
    { what: 'the nightly job runner without requestFresh_', drop: 'function nightlyJob_(id, fn) {\n  requestFresh_();\n', put: 'function nightlyJob_(id, fn) {\n' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('trigger-fresh: ' + x)); console.log('trigger-fresh: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
