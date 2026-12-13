/* @family. — tools/checks/weekly-email.js THE WEEKLY EMAIL, REBUILT AND SHUT (owner, 13 Dec: unified on the one core, sending off). In the
   backend's own scope (tools/lib/backend-vm.js): a made-up person's week (backend/weekly.gs weeklyOf_) holds their task due in the next seven
   days and not the one due next month, and lists the task another person shared with them but not their own; the email names both with the
   site's own link; weeklyEmailAll, run over made-up people while settings.json mail.send is false, sends nothing.
   Planted: the week made ten weeks long; one's own tasks listed as shared; the mail door skipped. because: owner+should.once */
'use strict';
const PLANTS = {
  long: ['backend/weekly.gs', 'hi = lo + 7 * TICK_DAY_MIN', 'hi = lo + 70 * TICK_DAY_MIN'],
  own: ['backend/weekly.gs', "&& S(x[colName_('madeBy')]) !== S(pid)", ''],
  door: ['backend/weekly.gs', 'if (m && mailSend_(m)) sent++;', 'if (m) { MailApp.sendEmail(m); sent++; }'],
};
function run(read, tracked, plant) {
  const fs = require('fs'), path = require('path'), os = require('os'), P = PLANTS[plant && plant.p];
  let dir;
  let tmp;
  if (P) { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'weekly-')); dir = path.join(tmp, 'backend'); fs.mkdirSync(dir); fs.symlinkSync(path.join(__dirname, '../../js'), path.join(tmp, 'js'));
    const src = path.join(__dirname, '../../backend'); fs.readdirSync(src).forEach(f => fs.copyFileSync(path.join(src, f), path.join(dir, f)));
    fs.writeFileSync(path.join(dir, path.basename(P[0])), fs.readFileSync(path.join(dir, path.basename(P[0])), 'utf8').replace(P[1], P[2])); }
  const sent = [], out = [];
  const B = require('../lib/backend-vm.js').load({ dir, google: { MailApp: { sendEmail: o => { sent.push(o); }, getRemainingDailyQuota: () => 100 } } });
  const items = JSON.stringify([{ id: 'a', title: 'Made-up soon', when: '2026-12-15T10:00' }, { id: 'b', title: 'Made-up later', when: '2027-01-30T10:00' },
    { id: 'shared-c', sharedId: 'c', title: 'Made-up from a friend', when: '2026-12-16T09:00', made_by: 'P2' }, { id: 'shared-d', sharedId: 'd', title: 'Made-up mine', made_by: 'P1' }]);
  const w = B.$('weeklyOf_(' + items + ', "2026-12-13 09:00", "P1")'), due = w.due.map(d => d.title), shared = w.shared;
  if (due.indexOf('Made-up soon') === -1 || due.indexOf('Made-up from a friend') === -1) out.push('the week does not hold what is due in it: ' + JSON.stringify(due));
  if (due.indexOf('Made-up later') !== -1) out.push('the week holds a task due next month');
  if (shared.join() !== 'Made-up from a friend') out.push('shared with them is not only what another person shared: ' + JSON.stringify(shared));
  const m = B.$('weeklyMail_(weeklyOf_(' + items + ', "2026-12-13 09:00", "P1"), "made@example.invalid")');
  if (!m || !/Made-up soon/.test(m.htmlBody) || m.htmlBody.indexOf('href="' + B.$('SITE_URL') + '"') === -1 || /google\.com\/url/.test(m.htmlBody)) out.push('the email does not name the week with the site\'s own link');
  B.$('readKind_ = () => ({ rows: [{ person_id: "P1", email: "made@example.invalid" }] }); docketItemsOf_ = () => ' + items + '; itemSharedTasks_ = () => []; itemViewer_ = r => ({ row: r, id: r.person_id });');
  B.$('weeklyEmailAll()');
  if (sent.length) out.push('the weekly email was sent while mail is switched off');
  if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
  return out;
}
module.exports = { fail: 'the weekly email is not the week on the one core, or it sends',
  pass: 'each person\'s week: due in seven days and shared by others, with the site\'s own link; nothing sent while mail is off',
  run, breaks: [{ what: 'the week ten weeks long', p: 'long' }, { what: 'one\'s own tasks listed as shared', p: 'own' }, { what: 'the mail door skipped', p: 'door' }] };
if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = run(read); f.forEach(x => console.error('weekly-email: ' + x));
  const caught = module.exports.breaks.every(b => run(read, null, b).length > 0); if (!caught) console.error('weekly-email: a planted break was not caught');
  console.log('weekly-email: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
