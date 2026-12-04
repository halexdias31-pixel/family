#!/usr/bin/env node
/* @family. — tools/one-source.js ONE SETTINGS FILE, ONE WORD LIST, ONE LOG (owner, 4 Dec): each kind of fact has one home —
   numbers and choices in data/settings/settings.json, shown words in data/settings/words.json, every change, tap, notice and job
   result in the events_log tab. What still lives elsewhere is listed in KNOWN and may only shrink: a new settings file, a new
   email with its words typed in the .gs, or a new separate log/backup tab turns CI red. `--prove` plants one of each and fails unless
   all are caught. Old tabs stay readable; nothing is deleted. because: should (once, at its source) */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const KNOWN = {
  /* other files named as settings or choices (only the one file may be) */
  settings: ['data/settings/choices.json'],
  /* emails whose subject is typed in the .gs rather than read with text_() */
  words: ['backend/nightly.gs'],
  /* separate log tabs kept from before the one log (readable, never deleted; new writes go to events_log) */
  log: ['backup_docket_copies_30nov', 'backup_docket_cycle_1dec', 'backup_docket_inbox', 'backup_docket_one_rule_30nov',
    'backup_names_30nov', 'backup_options_30nov', 'backup_people_availability_30nov', 'backup_people_profile_30nov',
    'backup_place_lead_29nov', 'backup_reading_plans_30nov', 'backup_refs_30nov', 'backup_sessions_lessons_29nov',
    'backup_terms_foods_1dec', 'backup_venue_photos_30nov', 'backup_booking_stages_3dec', 'backup_booking_inbox',
    'backup_docket_flat_3dec', 'backup_docket_typed_3dec', 'backup_keeper_day_3dec', 'backup_money_agreement_3dec',
    'backup_options_focus_3dec', 'backup_people_role_3dec', 'backup_people_role_carer_3dec', 'digest_log', 'health_log', 'lens_log', 'lib_log'],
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
  const found = { settings: new Set(), words: new Set(), log: new Set() };
  for (const f of files) {
    if (/^(data|js|backend)\//.test(f) && /(^|\/)(settings|choices|config|keeper[-_]?settings)\.(json|js)$/i.test(f) && f !== 'data/settings/settings.json') found.settings.add(f);
    if (!/\.gs$/.test(f)) continue;
    const s = read(f);
    if (/(MailApp|GmailApp)\.sendEmail\([^,()\n]+,\s*'/.test(s)) found.words.add(f);
    for (const m of s.matchAll(/['"]((?:backup|alarm|log)_[a-z0-9_]+|[a-z0-9_]+_log)['"]/g)) if (m[1] !== 'events_log') found.log.add(m[1]);
  }
  return Object.keys(found).flatMap(k => [...found[k]].filter(x => !KNOWN[k].includes(x)).map(x => k + ': ' + x));
}
{ // --prove always runs: a check that cannot fail proves nothing
  const plants = { 'data/settings/config.json': '{}', 'backend/zz-plant.gs': "MailApp.sendEmail(to, 'typed words', b); sh('backup_new_tab');" };
  const got = scan(plants);
  const want = ['settings: data/settings/config.json', 'words: backend/zz-plant.gs', 'log: backup_new_tab'];
  const missed = want.filter(w => !got.includes(w));
  if (missed.length) { console.error('one-source --prove: missed ' + missed.join(', ')); process.exit(1); }
  console.log('one-source --prove: every plant caught (' + want.length + ')');
}
const bad = scan();
if (bad.length) { console.error('one-source: a second home for a setting, a word or a log:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('one-source: one settings file, one word list, one log (' + Object.values(KNOWN).reduce((n, a) => n + a.length, 0) + ' older homes left)');
// @check (tools/check.js runs it in CI)
