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
const NIGHTLY = [{ fn: 'ledgerBackupNightly', hour: 2 }, { fn: 'namesScanNightly', hour: 4 }, { fn: 'quotaNightly', hour: 23 }];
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
  quotaUse_('fetches', files.length + 1);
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
  const t0 = Date.now();
  try { const out = fn(); quotaUse_('runMs', Date.now() - t0); props.deleteProperty('FAILED_' + id); props.setProperty('RAN_' + id, new Date().toISOString()); return out; }
  catch (err) { props.setProperty('FAILED_' + id, String((err && err.message) || err).slice(0, 300)); alarm_('nightly job ' + id + ' failed: ' + err); throw err; } // base: the FAILED_<id> length the setup card shows (setup.gs)
}

/* ---------- ALARMS (owner, 30 Nov): a backend exception, a failed time-trigger job, or a red workflow on main emails the owner only,
   batched: lines wait in ALARM_QUEUE and go at most once an hour (ALARM_SENT_AT); a one-shot `alarmFlush` trigger sends what waits. ---------- */
const ALARM_FLUSH = 'alarmFlush', ALARM_HOUR = 3600 * 1000;
function alarm_(what) {
  try {
    const props = PropertiesService.getScriptProperties();
    const q = JSON.parse(props.getProperty('ALARM_QUEUE') || '[]').slice(-49);
    q.push(Utilities.formatDate(new Date(), 'Europe/London', 'd MMM HH:mm') + '  ' + S(what).slice(0, 300)); // base: the FAILED_<id> length (setup.gs)
    props.setProperty('ALARM_QUEUE', JSON.stringify(q));
    const wait = Number(props.getProperty('ALARM_SENT_AT') || 0) + ALARM_HOUR - Date.now();
    if (wait <= 0) return alarmFlush();
    if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === ALARM_FLUSH))
      ScriptApp.newTrigger(ALARM_FLUSH).timeBased().after(wait + 60000).create();
  } catch (err) { Logger.log('alarm: ' + err + ' / ' + what); }
}
function alarmFlush() {
  const props = PropertiesService.getScriptProperties();
  try { ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === ALARM_FLUSH).forEach(t => ScriptApp.deleteTrigger(t)); } catch (err) { /* a spent one-shot */ }
  const q = JSON.parse(props.getProperty('ALARM_QUEUE') || '[]'), to = safetyOwner_();
  if (!q.length || !to) return null;
  MailApp.sendEmail(to, '@family. ' + q.length + ' thing' + (q.length === 1 ? '' : 's') + ' went wrong', q.join('\n') + '\n\nAt most one of these emails an hour.');
  props.setProperty('ALARM_SENT_AT', String(Date.now()));
  props.deleteProperty('ALARM_QUEUE');
  return q.length;
}
/* A RED WORKFLOW ON MAIN (checks.yml, pages.yml, apps-script.yml call `?alarm=ci&run=<run id>` from a failure step). No shared secret:
   the backend asks GitHub's public API whether that run is this repo's, on main, with a failed step, so a forged call alarms nothing.
   Each run alarms once (ALARM_RUNS). */
function alarmFromCi_(p) {
  const run = S(p.run).replace(/\D/g, '');
  if (!run) return { ok: false };
  const props = PropertiesService.getScriptProperties(), seen = JSON.parse(props.getProperty('ALARM_RUNS') || '[]');
  if (seen.indexOf(run) !== -1) return { ok: true, already: true };
  const get = path => JSON.parse(UrlFetchApp.fetch('https://api.github.com/repos/' + NAMES_REPO + '/actions/runs/' + run + path,
    { headers: { Accept: 'application/vnd.github+json' }, muteHttpExceptions: true }).getContentText() || '{}');
  quotaUse_('fetches', 2);
  const r = get(''), jobs = get('/jobs').jobs || [];
  const red = jobs.some(j => j.conclusion === 'failure' || (j.steps || []).some(s => s.conclusion === 'failure'));
  if (S(r.head_branch) !== 'main' || !red) return { ok: false };
  seen.push(run);
  props.setProperty('ALARM_RUNS', JSON.stringify(seen.slice(-30)));
  alarm_('GitHub: ' + S(r.name) + ' failed on main - ' + S(r.html_url));
  return { ok: true };
}

/* ---------- HOW CLOSE TO GOOGLE'S DAILY LIMITS (owner, 30 Nov) ----------
   Emails are Google's own count (MailApp's remaining quota). Trigger runtime and URL fetches are what this code counts itself
   (quotaUse_: the setup run, the nightly jobs, keep-warm pings, the names scan, the CI check), per London day, so the true use is a little
   higher. Cells are every cell of every Ledger tab against the 10 million cap. Limits: a free account 100 emails, 90 min, 20,000 fetches;
   Workspace 1,500, 6 h, 100,000 (told apart by the email quota). Written to QUOTA_REPORT late each day; `?quota=1` serves it. */
function quotaDay_() { return Utilities.formatDate(new Date(), 'Europe/London', 'yyyy-MM-dd'); }
function quotaUse_(kind, n) {
  try {
    const props = PropertiesService.getScriptProperties(), day = quotaDay_();
    let u = {}; try { u = JSON.parse(props.getProperty('QUOTA_USE') || '{}'); } catch (err) { u = {}; }
    if (u.day !== day) u = { day: day };
    u[kind] = (u[kind] || 0) + (Number(n) || 0);
    props.setProperty('QUOTA_USE', JSON.stringify(u));
  } catch (err) { /* counting must never break the job it counts */ }
}
function quotaNightly() { return nightlyJob_('quota', quotaReport_); }
function quotaReport_() {
  const props = PropertiesService.getScriptProperties();
  let u = {}; try { u = JSON.parse(props.getProperty('QUOTA_USE') || '{}'); } catch (err) { u = {}; }
  if (u.day !== quotaDay_()) u = {};
  const left = MailApp.getRemainingDailyQuota(), work = left > 100; // base: Google's free-account daily email quota
  const lim = work ? { emails: 1500, runMin: 360, fetches: 100000 } : { emails: 100, runMin: 90, fetches: 20000 };
  let cells = 0;
  SpreadsheetApp.openById(ledgerId_()).getSheets().forEach(sh => { cells += sh.getMaxRows() * sh.getMaxColumns(); });
  const pc = (a, b) => Math.round(1000 * a / b) / 10;
  const out = { day: quotaDay_(), workspace: work,
    emailsPct: pc(Math.max(0, lim.emails - left), lim.emails), runtimePct: pc((u.runMs || 0) / 60000, lim.runMin),
    fetchPct: pc(u.fetches || 0, lim.fetches), cellsPct: pc(cells, 1e7) };
  props.setProperty('QUOTA_REPORT', JSON.stringify(out));
  const high = Object.keys(out).filter(k => /Pct$/.test(k)).filter(k => out[k] >= 80); // base: the owner's 80% warning line (30 Nov)
  if (high.length) alarm_('near a Google limit: ' + high.map(k => k.replace('Pct', '') + ' ' + out[k] + '%').join(', '));
  return out;
}
