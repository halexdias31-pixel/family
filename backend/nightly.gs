/* @family. — nightly.gs THE NIGHT'S SAFETY JOBS (owner, 30 Nov: nothing waits on the owner; they run and tidy by themselves).
   Each job is a daily time trigger kept booked by the admin-load setup (setup.gs KEEP_BOOKED `nightly`), so no one installs anything. */

/* A JOB AT AN HOUR, kept to exactly one daily trigger; null when it already is. */
function dailyKeepBooked_(fn, hour) {
  const mine = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === fn);
  if (mine.length === 1) return null;
  mine.forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger(fn).timeBased().everyDays(1).atHour(hour).create();
  return { installed: fn, at: hour };
}
const NIGHTLY = [{ fn: 'ledgerBackupNightly', hour: 2 }, { fn: 'namesScanNightly', hour: 4 }];
function nightlyKeepBooked_() { return NIGHTLY.map(j => dailyKeepBooked_(j.fn, j.hour)).filter(Boolean); }

/* WHERE A NIGHTLY JOB'S MESSAGE GOES: only the owner, the account the script runs as. */
function safetyOwner_() {
  let a = '';
  try { a = S(Session.getEffectiveUser().getEmail()); } catch (err) { a = ''; }
  if (a.indexOf('@') < 1) { try { a = S(ownerEmail_()); } catch (err) { a = ''; } }
  return a;
}

/* ---------- NO REAL NAME IN THE PUBLIC REPO (owner, 30 Nov; replaces tools/no-names.js and its token) ----------
   The script has the names; it reads the public repo's tracked files (GitHub's public API, no token), and any word of three letters or more
   that is a person's first or last name is a hit, outside data/ and attic/ (outside text: books, hymns, boxers). A word used 20 times or more
   in the repo is an ordinary word (Rose, Will). A hit emails the owner file:line only, never the name. */
const NAMES_REPO = 'halexdias31-pixel/family', NAMES_COMMON = 20;
function namesScanNightly() { return nightlyJob_('names-scan', namesScan_); }
function namesScan_() {
  const names = {};
  read(TAB.people).rows.forEach(r => [r.first_name, r.last_name].forEach(v =>
    S(v).toLowerCase().split(/[^a-zà-ɏ]+/).forEach(w => { if (w.length >= 3) names[w] = 1; })));
  const tree = JSON.parse(UrlFetchApp.fetch('https://api.github.com/repos/' + NAMES_REPO + '/git/trees/main?recursive=1',
    { headers: { Accept: 'application/vnd.github+json' } }).getContentText());
  const files = (tree.tree || []).filter(t => t.type === 'blob' && !/^(data|attic|node_modules)\//.test(t.path)
    && /\.(js|gs|md|html|css|json|yml|txt)$/.test(t.path)).map(t => t.path);
  const hits = [], count = {};
  for (let i = 0; i < files.length; i += 40) {
    const part = files.slice(i, i + 40);
    UrlFetchApp.fetchAll(part.map(f => ({ url: 'https://raw.githubusercontent.com/' + NAMES_REPO + '/main/' + f.split('/').map(encodeURIComponent).join('/'),
      muteHttpExceptions: true }))).forEach((res, k) => {
      if (res.getResponseCode() !== 200) return;
      res.getContentText().split('\n').forEach((l, n) => (l.toLowerCase().match(/[a-zà-ɏ]{3,}/g) || []).forEach(w => {
        count[w] = (count[w] || 0) + 1;
        if (names[w]) hits.push([w, part[k] + ':' + (n + 1)]);
      }));
    });
  }
  const bad = hits.filter(h => count[h[0]] < NAMES_COMMON).map(h => h[1]);
  if (bad.length) {
    const to = safetyOwner_();
    if (to) MailApp.sendEmail(to, '@family. a real name is in the public repo', 'A person\'s name was found at:\n\n' + bad.join('\n')
      + '\n\nThe names are not shown here. Take each out at the source.');
  }
  return { files: files.length, hits: bad.length };
}

/* ---------- THE WHOLE LEDGER, COPIED EVERY NIGHT (owner, 30 Nov) ----------
   Into one Drive folder the script makes itself (BACKUP_FOLDER_ID), named by date; the last 30 kept, older copies binned by this job. */
const LEDGER_COPIES_KEPT = 30;
function ledgerBackupNightly() { return nightlyJob_('ledger-backup', ledgerBackup_); }
function ledgerBackup_() {
  const props = PropertiesService.getScriptProperties();
  let folder = null;
  try { folder = DriveApp.getFolderById(S(props.getProperty('BACKUP_FOLDER_ID'))); if (folder.isTrashed()) folder = null; } catch (err) { folder = null; }
  if (!folder) { folder = DriveApp.createFolder('@family. Ledger backups'); props.setProperty('BACKUP_FOLDER_ID', folder.getId()); }
  const day = Utilities.formatDate(new Date(), 'Europe/London', 'yyyy-MM-dd'), name = 'Ledger ' + day;
  if (!folder.getFilesByName(name).hasNext()) DriveApp.getFileById(ledgerId_()).makeCopy(name, folder);
  const all = [], it = folder.getFiles();
  while (it.hasNext()) { const f = it.next(); if (/^Ledger \d{4}-\d{2}-\d{2}$/.test(f.getName())) all.push(f); }
  all.sort((a, b) => b.getName() < a.getName() ? -1 : 1);
  const binned = all.slice(LEDGER_COPIES_KEPT);
  binned.forEach(f => f.setTrashed(true));
  return { copy: name, kept: Math.min(all.length, LEDGER_COPIES_KEPT), binned: binned.length };
}

/* ONE NIGHTLY JOB, RUN: its failure kept in FAILED_<id> (the setup card shows it), cleared when it works. */
function nightlyJob_(id, fn) {
  const props = PropertiesService.getScriptProperties();
  try { const out = fn(); props.deleteProperty('FAILED_' + id); props.setProperty('RAN_' + id, new Date().toISOString()); return out; }
  catch (err) { props.setProperty('FAILED_' + id, String((err && err.message) || err).slice(0, 300)); throw err; } // base: the FAILED_<id> length the setup card shows (setup.gs)
}
