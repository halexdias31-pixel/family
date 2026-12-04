#!/usr/bin/env node
/* @family. — tools/one-source.js ONE SETTINGS FILE, ONE WORD LIST (owner, 4 Dec): each kind of fact has one home —
   numbers and choices in data/settings/settings.json, shown words in data/settings/words.json, every change, tap, notice and job
   (the one log is the things/records job's). What still lives elsewhere is listed in KNOWN and may only shrink: a new settings file, a new
   email with its words typed in the .gs turns CI red. `--prove` plants one of each and fails unless
   all are caught. because: should.once (each word in one sense) */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const KNOWN = {
  /* other files named as settings or choices (only the one file may be) */
  settings: [],
  /* emails whose subject is typed in the .gs rather than read with text_() */
  words: [],
};
function walk(d, out) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    if (/^(node_modules|\.git|attic|docs|\.claude)$/.test(f.name)) continue;
    const p = path.join(d, f.name); f.isDirectory() ? walk(p, out) : out.push(path.relative(ROOT, p));
  } return out;
}
function scan(extra) {
  const files = walk(ROOT, []).concat(Object.keys(extra || {}));
  const read = f => (extra && f in extra) ? extra[f] : fs.readFileSync(path.join(ROOT, f), 'utf8');
  const found = { settings: new Set(), words: new Set() };
  for (const f of files) {
    if (/^(data|js|backend)\//.test(f) && /(^|\/)(settings|choices|config|keeper[-_]?settings)\.(json|js)$/i.test(f) && f !== 'data/settings/settings.json') found.settings.add(f);
    if (!/\.gs$/.test(f)) continue;
    const s = read(f);
    /* an email or alert whose words are typed in the .gs, not read with text_() from words.json */
    if (/(MailApp|GmailApp)\.sendEmail\([^,()\n]+,\s*['"`]/.test(s) || /\bnotify\([^,()]+(?:\([^()]*\))?,\s*['"`]/.test(s)
      || /alert_\([^;]*?\b(subject|title|body):\s*['"`][^'"`]*[A-Za-z]{2,} [A-Za-z]/.test(s)) found.words.add(f);
    /* a message the backend sends back to a person (error, message, note, hint, label, why …) typed in the .gs; one-off access jobs aside */
    if (!/^backend\/access-job-/.test(f) && /\b(error|message|msg|reason|said|note|hint|label|why):\s*'[^'\n]*[A-Za-z]{2,} [a-z]/.test(s)) found.words.add(f);
  }
  /* EVERY ENTRY OF THE ONE FILE IS WHOLE: value, unit, limits, because and uses (choices and sources cards each too) */
  const S = JSON.parse((extra && extra['data/settings/settings.json']) || read('data/settings/settings.json')), F = ['value', 'unit', 'limits', 'because', 'uses'];
  const entries = Object.keys(S).filter(k => k[0] !== '_' && k !== 'choices' && k !== 'sources').map(k => [k, S[k]])
    .concat(...['choices', 'sources'].map(g => Object.keys(S[g] || {}).filter(k => k[0] !== '_').map(k => [g + '.' + k, S[g][k]])));
  entries.forEach(([k, e]) => { const miss = F.filter(f => !e || typeof e !== 'object' || !(f in e) || e[f] == null || e[f] === '');
    if (miss.length) found.settings.add('settings.json ' + k + ' lacks ' + miss.join(', ')); });
  return Object.keys(found).flatMap(k => [...found[k]].filter(x => !KNOWN[k].includes(x)).map(x => k + ': ' + x));
}
{ // --prove always runs: a check that cannot fail proves nothing
  const S0 = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')); S0.planted = { value: 1 };
  const plants = { 'data/settings/settings.json': JSON.stringify(S0), 'data/settings/config.json': '{}', 'backend/zz-plant.gs': "MailApp.sendEmail(to, 'typed words', b);", 'backend/zz-plant2.gs': "notify(personDisplayName(r), 'Your PIN was changed', b, 'security');", 'backend/zz-plant3.gs': "alert_(null, 'keeper', { to: to, subject: 'a thing went wrong' });", 'backend/zz-plant4.gs': "return jsonOut({ error: 'That is not yours to change.' });" };
  const got = scan(plants);
  const want = ['settings: data/settings/config.json', 'settings: settings.json planted lacks unit, limits, because, uses', 'words: backend/zz-plant.gs', 'words: backend/zz-plant2.gs', 'words: backend/zz-plant3.gs', 'words: backend/zz-plant4.gs'];
  const missed = want.filter(w => !got.includes(w));
  if (missed.length) { console.error('one-source --prove: missed ' + missed.join(', ')); process.exit(1); }
  console.log('one-source --prove: every plant caught (' + want.length + ')');
}
const bad = scan();
if (bad.length) { console.error('one-source: a second home for a setting, a word:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('one-source: one settings file, one word list (' + Object.values(KNOWN).reduce((n, a) => n + a.length, 0) + ' older homes left)');
// @check (tools/check.js runs it in CI)
