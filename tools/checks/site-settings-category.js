/* @family. — tools/checks/site-settings-category.js THE SITE'S SETTINGS TASK UNDER SETTINGS, PROVEN ON A BOOK() FIRST (owner, 13 Dec):
   backend/access-job-siteSettings13Dec.gs run through migrate_ on an in-memory Ledger: the settings task (settings.json siteTask) gains
   category Settings; any other task and every other detail unchanged; backup first; a re-run "nothing to do"; the proof holds. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const SITE = $('return SITE_TASK;');
  const person = ['PA', 'person', '"Made"', 'own', JSON.stringify(['PA']), '', JSON.stringify({ made_by: 'PB', person_id: 'PA' })];
  const task = [SITE, 'task', '"Site settings"', 'again', JSON.stringify([['PA']]), '', JSON.stringify({ notes: 'the site' })];
  const kept = ['T-2', 'task', '"Another"', 'again', JSON.stringify([['PB']]), '', JSON.stringify({ notes: 'mine' })];
  mk('things', [V().HEAD.things, person, task, kept]);
  mk('events_log', [V().HEAD.events_log]); mk('items', [V().HEAD.items]);
  if (plant && plant.pure) $('siteSettingsPure_ = ' + plant.pure + ';');
  const run = () => $('return migrate_(Object.assign({ id: "site-settings-category-13dec", backup: "backup_site_settings_13dec" }, siteSettingsJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const row = id => bk.tabs.things.v.slice(1).find(r => String(r[0]) === id) || [];
  const J = v => { try { return JSON.parse(v); } catch (e) { return null; } };
  if (JSON.stringify(row('PA')) !== JSON.stringify(person)) out.push('a person row changed: ' + JSON.stringify(row('PA')));
  const f = J(row(SITE)[6]) || {};
  if (f.category !== 'Settings') out.push('the settings task\'s category after the job: ' + JSON.stringify(f.category) + ' (' + row(SITE)[6] + ')');
  if (f.notes !== 'the site') out.push('another detail of the settings task changed: ' + JSON.stringify(f.notes));
  if (JSON.stringify(row('T-2')) !== JSON.stringify(kept)) out.push('another task changed: ' + JSON.stringify(row('T-2')));
  if (!bk.tabs.backup_site_settings_13dec || bk.tabs.backup_site_settings_13dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  { const pr = $('clearCache(); return proofSiteSettings_();'); if (pr !== '') out.push('the proof does not hold after the job: ' + pr); }
  return out;
}
module.exports = { fail: 'the site\'s settings task is not put under Settings by site-settings-category-13dec', pass: 'the settings task given category Settings on a book(), nothing else changed, backup first, re-run nothing to do',
  run: (text, tracked, plant) => faults(plant), breaks: [{ what: 'nothing changed', pure: 'd => null' }] };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('site-settings-category: ' + x));
  console.log('site-settings-category: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0);
}
