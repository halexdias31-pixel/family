/* @family. — tools/checks/one-change.js ONE SAFE CHANGE (owner, 4 Dec: one way for each kind of work; a new thing of that kind is data, not new
   code). Every one-off job's backup, read-back and expiry is backend/access-migrate.gs migrate_'s, and setup.gs backupsExpire_'s: no
   backend/access-job-*.gs file makes, appends to, reads or deletes a sheet tab of its own, names a backup_ tab, or counts its own days to expire.
   tools/check.js proves it catches each break below first. because: should.oneway+should.safe */
'use strict';
const OWN = [[/\binsertSheet\(/, 'makes a tab'], [/\bappendRow\(/, 'appends a row'], [/\bgetSheetByName\(/, 'opens a tab by name'],
  [/\bdeleteSheet\(/, 'deletes a tab'], [/['"`]backup_\w*/, 'names a backup_ tab'], [/\bkeepDays\b|\bbackupsExpire_\b/, 'counts its own expiry']];
module.exports = {
  files: f => /^backend\/access-job-[\w-]+\.gs$/.test(f) && !/access-job-(booking|docket)Inbox\.gs$/.test(f), /* the two inboxes are not one-off jobs: the things store job owns them (owner, 4 Dec) */
  scan: (f, text) => [].concat(...text.split('\n').map((l, i) => OWN.filter(([re]) => re.test(l)).map(([, why]) => f + ':' + (i + 1) + ' ' + why + ' (use migrate_)'))),
  breaks: [['backend/access-job-x.gs', "const bk = ss.getSheetByName(B) || ss.insertSheet(B);"], ['backend/access-job-x.gs', "bk.appendRow([new Date(), was]);"],
    ['backend/access-job-x.gs', "const X_BACKUP = 'backup_x_4dec';"], ['backend/access-job-x.gs', "if (Date.now() - at > SHARED_SETTINGS.safety.keepDays) ss.deleteSheet(sh);"]],
  clean: [['backend/access-job-x.gs', "const xJob_ = () => ({ tab: TAB.people, from: t => t.rows, to: r => ({ role: roleCell_(rolesOf(r)) }) });"]],
  fail: 'a one-off job with its own backup or expiry code',
  pass: 'every one-off job backs up and expires through migrate_'
};
