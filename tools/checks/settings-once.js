/* @family. — tools/checks/settings-once.js THE SETTINGS ARE READ, NEVER COPIED (owner: one settings file). data/settings/settings.json reaches
   each side as ONE generated module (tools/cards-gen.js: js/settings.js, backend/00-gen-settings.gs), built on deploy and never committed. So no
   tracked js/*.js or backend/*.gs defines SHARED_SETTINGS or carries a SHARED block, nor defines WORDS_FILE or carries a WORDS block (data/settings/words.json, same module), and a settings value (a string of 12 or more characters)
   is never typed as a literal in one. A RATCHET: the literals already typed (KNOWN, each a name the code looks up, not yet moved) may only go;
   a new one fails, and one that went must leave KNOWN too. because: should.once */
'use strict';
const KNOWN = [
  'js/core-price.js: card_fee_fixed', 'js/core-price.js: card_fee_pct', 'js/core-price.js: extra_subject_share',
  'js/core-price.js: hours_per_session', 'js/core-price.js: waitlist_extra_seat'];
const SKIP = new Set(['_about', 'sources', 'choices', 'says', 'why']);
function faults(read, tracked, plant) {
  const out = [], S = JSON.parse(read('data/settings/settings.json')), vals = new Set();
  (function walk(v) {
    if (typeof v === 'string') { if (v.length >= 12 && !/^https?:/.test(v)) vals.add(v); return; }
    if (v && typeof v === 'object') Object.keys(v).forEach(k => { if (!SKIP.has(k)) walk(v[k]); });
  })(Object.fromEntries(Object.entries(S).filter(([k, e]) => !(e && e.site === false) && k !== 'words'))); /* the words: read through text_, held once by the ssot word rule */ /* a BUILD-ONLY entry (site: false) never reaches the code (tools/checks/build-only.js), so nothing there could read it instead */
  const got = new Set();
  tracked.filter(f => /^(js\/[^/]+\.js|backend\/[^/]+\.gs)$/.test(f)).forEach(f => {
    let s = read(f);
    if (plant && plant.file === f) s += plant.add;
    if (/\bSHARED_SETTINGS\s*=[^=]|\/\* SHARED:BEGIN/.test(s)) out.push(f + ' keeps a copy of the settings (SHARED_SETTINGS); read the generated module instead');
    if (/\bWORDS_FILE\s*=[^=]|\/\* WORDS:BEGIN/.test(s)) out.push(f + ' keeps a copy of the words (WORDS_FILE); read the generated module instead');
    vals.forEach(v => { const q = JSON.stringify(v).slice(1, -1); if (s.indexOf("'" + q + "'") !== -1 || s.indexOf('"' + q + '"') !== -1) got.add(f + ': ' + v); });
  });
  got.forEach(h => { if (KNOWN.indexOf(h) === -1) out.push(h + ' is a settings.json value typed again; read SHARED_SETTINGS'); });
  KNOWN.forEach(h => { if (!got.has(h)) out.push(h + ' is gone: take it out of KNOWN (tools/checks/settings-once.js), so it cannot come back'); });
  return out;
}
module.exports = { fail: 'a settings value is copied or typed outside data/settings/settings.json',
  pass: 'each side reads the one settings module built from settings.json; no value typed again',
  run: (read, tracked, plant) => faults(read, tracked, plant),
  breaks: [{ what: 'the settings copied into core.js', file: 'js/core.js', add: '\nconst SHARED_SETTINGS = {};\n' },
    { what: 'the words copied into core.js', file: 'js/core.js', add: '\nconst WORDS_FILE = {};\n' },
    { what: 'a settings value typed in the backend', file: 'backend/constants.gs', add: "\nconst TZ_ = 'Europe/London';\n" }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const tr = require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(Boolean);
  const f = module.exports.run(R, tr, null); f.forEach(x => console.error('settings-once: ' + x)); console.log('settings-once: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
