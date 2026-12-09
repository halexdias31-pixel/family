/* @family. — nightly.gs THE NIGHT'S SAFETY JOBS (owner, 30 Nov: nothing waits on the owner; they run and tidy by themselves).
   Each job is a daily time trigger kept booked by the admin-load setup (setup.gs KEEP_BOOKED `nightly`), so no one installs anything. */

/* WHEN THE JOBS RUN (because: owner+persons): in the owner's night, the part of his day that holds rest (owner, 4 Dec: every person's day starts
   at 00:00; three equal parts, the night the first, 00:00–08:00). SHARED_SETTINGS.ownerDay holds the parts tools/owner-day.js derives from settings.json ownerDay.
   The jobs are spread evenly over that night in nightlyJobs_' order, each at the hour its share starts. */
const DAY_MS_ = 24 * 60 * 60 * 1000, DAY_MIN_ = 24 * 60;
/* because: should.once (every nightly job found by name, no hand list) */
function nightlyJobs_() { return Object.keys(globalThis).filter(k => /Nightly$/.test(k) && typeof globalThis[k] === 'function').sort(); } /* every top-level *Nightly function, A–Z (the backup first) */
/* because: owner (his night is one of his day parts, derived, never typed) */
/* the owner's settled way (data/settings/settings.json choices): choices:copy-time. because: owner */
function ownerNight_() {
  const N = SHARED_SETTINGS.ownerDay.night, m = x => +S(x).slice(0, 2) * 60 + +S(x).slice(3), end = m(N.starts), first = m(N.ends);
  return { end: end, len: (first - end + DAY_MIN_) % DAY_MIN_ || DAY_MIN_, first: first };
}
/* NOW AS A LOCAL ISO MINUTE in the site's zone, the one form a time is read in, a day and a part of it as each person has it (js/shared-when.js whenOf_). because: site.holds */
function localIso_() { return Utilities.formatDate(new Date(), SHARED_SETTINGS.tz, 'yyyy-MM-dd') + 'T' + Utilities.formatDate(new Date(), SHARED_SETTINGS.tz, 'HH:mm'); }
function nightlyKeepBooked_() {
  const night = ownerNight_(), props = PropertiesService.getScriptProperties(), out = [];
  const jobs = nightlyJobs_();
  jobs.forEach((fn, i) => {
    const hour = Math.floor(((night.end + Math.floor(i * night.len / jobs.length)) % DAY_MIN_) / 60);
    const mine = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === fn);
    if (mine.length === 1 && props.getProperty('NIGHT_AT_' + fn) === String(hour)) return;
    mine.forEach(t => ScriptApp.deleteTrigger(t));
    ScriptApp.newTrigger(fn).timeBased().everyDays(1).atHour(hour).create();
    props.setProperty('NIGHT_AT_' + fn, String(hour));
    out.push({ installed: fn, at: hour });
  });
  /* THE ALARM BATCH: an hourly trigger, the finest recurring granularity of an Apps Script hours trigger (everyHours(1)). */
  const fl = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === ALARM_FLUSH);
  if (fl.length !== 1) { fl.forEach(t => ScriptApp.deleteTrigger(t)); ScriptApp.newTrigger(ALARM_FLUSH).timeBased().everyHours(1).create(); out.push({ installed: ALARM_FLUSH }); }
  return out;
}

/* WHERE A NIGHTLY JOB'S MESSAGE GOES: only the owner, the account the script runs as. */
function safetyOwner_() {
  let a = '';
  try { a = S(Session.getEffectiveUser().getEmail()); } catch (err) { a = ''; }
  if (a.indexOf('@') < 1) { try { a = S(ownerEmail_()); } catch (err) { a = ''; } }
  return a;
}

/* ---------- NO REAL NAME IN THE PUBLIC REPO (owner, 30 Nov; replaces tools/no-names.js and its token) ----------
   The script has the names; it reads the public repo's tracked files (GitHub's public API, no token), and any word of three letters or more
   that is a person's first or last name is a hit, outside data/ and attic/ (outside text: books, hymns, boxers). A word in the English frequency list (data/word-freq.json) is an ordinary word (Rose, Will). A hit emails the owner file:line only, never the name. */
const NAMES_REPO = 'halexdias31-pixel/family';
function namesScanNightly() { return nightlyJob_('names-scan', namesScan_); }
function namesScan_() {
  const names = {};
  readKind_('person').rows.forEach(r => [r[colName_('firstName')], r[colName_('lastName')]].forEach(v =>
    S(v).toLowerCase().split(/[^a-zà-ɏ]+/).forEach(w => { if (w.length >= 3) names[w] = 1; })));
  const tree = JSON.parse(UrlFetchApp.fetch(GITHUB_API_REPO_ + '/git/trees/main?recursive=1',
    { headers: { Accept: 'application/vnd.github+json' } }).getContentText());
  const files = (tree.tree || []).filter(t => t.type === 'blob' && !/^(data|attic|node_modules)\//.test(t.path)
    && /\.(js|gs|md|html|css|json|yml|txt)$/.test(t.path)).map(t => t.path);
  const hits = [];
  {
    const part = files;
    UrlFetchApp.fetchAll(part.map(f => ({ url: GITHUB_RAW_REPO_ + '/main/' + f.split('/').map(encodeURIComponent).join('/'),
      muteHttpExceptions: true }))).forEach((res, k) => {
      if (res.getResponseCode() !== 200) return;
      res.getContentText().split('\n').forEach((l, n) => (l.toLowerCase().match(/[a-zà-ɏ]{3,}/g) || []).forEach(w => {
        if (names[w]) hits.push([w, part[k] + ':' + (n + 1)]);
      }));
    });
  }
  quotaUse_('fetches', files.length + 2);
  /* AN ORDINARY WORD is one in the English frequency list (data/word-freq.json, tools/word-freq.js): a name that is also a common word passes. */
  const freq = {}; (JSON.parse(UrlFetchApp.fetch(GITHUB_RAW_REPO_ + '/main/data/word-freq.json').getContentText()).words || [])
    .forEach(w => { freq[S(w).toLowerCase()] = 1; });
  const bad = hits.filter(h => !freq[h[0]]).map(h => h[1]);
  if (bad.length) {
    const to = safetyOwner_();
    if (to) alert_(null, 'owner', { to: to, name: null, email: () => ({ subject: text_('mail-name-found-subject', { brand: BRAND_NAME }), lines: emailLines_(text_('mail-name-found-body', { where: bad.join('\n') })) }) }); // because: should.private (the owner) // the owner's alarm, its words as before. because: should.private
  }
  return { files: files.length, hits: bad.length };
}

/* ---------- THE WHOLE LEDGER, COPIED EVERY NIGHT (owner, 30 Nov) ----------
   Into one Drive folder the script makes itself (BACKUP_FOLDER_ID), named by date; the last safety.keepDays kept (settings.json), older copies binned by this job. */
function ledgerBackupNightly() { return nightlyJob_('ledger-backup', ledgerBackup_); }
/* because: owner (a copy of all it has of persons, made in each of his nights, which only the owner can see; the last copies, the number his fact safety.keepDays) */
function ledgerBackup_() {
  const props = PropertiesService.getScriptProperties();
  let folder = null;
  try { folder = DriveApp.getFolderById(S(props.getProperty('BACKUP_FOLDER_ID'))); if (folder.isTrashed()) folder = null; } catch (err) { folder = null; }
  if (!folder) { folder = DriveApp.createFolder('@family. Ledger backups'); props.setProperty('BACKUP_FOLDER_ID', folder.getId()); }
  const day = Utilities.formatDate(new Date(), SHARED_SETTINGS.tz, 'yyyy-MM-dd'), name = 'Ledger ' + day;
  if (!folder.getFilesByName(name).hasNext()) DriveApp.getFileById(ledgerId_()).makeCopy(name, folder);
  const all = [], it = folder.getFiles();
  while (it.hasNext()) { const f = it.next(); if (/^Ledger \d{4}-\d{2}-\d{2}$/.test(f.getName())) all.push(f); }
  all.sort((a, b) => b.getName() < a.getName() ? -1 : 1);
  /* the owner's settled way (data/settings/settings.json choices): choices:copies. because: owner */
  const binned = all.slice(SHARED_SETTINGS.safety.keepDays);
  binned.forEach(f => f.setTrashed(true));
  return { copy: name, kept: Math.min(all.length, SHARED_SETTINGS.safety.keepDays), binned: binned.length };
}

/* ONE NIGHTLY JOB, RUN: its failure kept in FAILED_<id> (the setup card shows it), cleared when it works. */
function nightlyJob_(id, fn) {
  const props = PropertiesService.getScriptProperties();
  const t0 = Date.now();
  try { const out = fn(); quotaUse_('runMs', Date.now() - t0); props.deleteProperty('FAILED_' + id); props.setProperty('RAN_' + id, new Date().toISOString()); return out; }
  catch (err) { props.setProperty('FAILED_' + id, String((err && err.message) || err)); alarm_('nightly job ' + id + ' failed: ' + err); throw err; }
}

/* ---------- ALARMS (owner, 30 Nov): a backend exception, a failed time-trigger job, or a red workflow on main emails the owner only,
   batched: lines wait in ALARM_QUEUE and the hourly `alarmFlush` trigger (booked in nightlyKeepBooked_) sends what waits, so at most one
   email an hour. The queue keeps its newest lines that fit one script property (settings.json safety.google.propertyValueBytes). ---------- */
const ALARM_FLUSH = 'alarmFlush';
function fitProperty_(list) {
  const cap = SHARED_SETTINGS.safety.google.propertyValueBytes;
  while (list.length && Utilities.newBlob(JSON.stringify(list)).getBytes().length > cap) list.shift();
  return JSON.stringify(list);
}
function alarm_(what) {
  try {
    const props = PropertiesService.getScriptProperties(), q = JSON.parse(props.getProperty('ALARM_QUEUE') || '[]');
    q.push(Utilities.formatDate(new Date(), SHARED_SETTINGS.tz, 'yyyy-MM-dd HH:mm') + '  ' + S(what));
    props.setProperty('ALARM_QUEUE', fitProperty_(q));
  } catch (err) { Logger.log('alarm: ' + err + ' / ' + what); }
}
function alarmFlush() {
  try { quotaToday_(); } catch (err) { /* the hourly look at today's pace must not stop the batch */ }
  /* THE ADMIN-LOAD JOBS, EACH HOUR BY THEMSELVES (owner, 3 Dec: nothing waits on his page load): the one-off jobs (autoMigrate_, each
     backup-first and self-expiring as on a load) and the keep-booked ones (the docket and booking inboxes) run here too. because: should.once */
  try { setupWork_(); } catch (err) { Logger.log('hourly setup: ' + err); } // because: should.once (a failed run says why by itself)
  const props = PropertiesService.getScriptProperties(), q = JSON.parse(props.getProperty('ALARM_QUEUE') || '[]'), to = safetyOwner_();
  if (!q.length || !to) return null;
  if (!alert_(null, 'owner', { to: to, name: null, email: () => ({ subject: text_(q.length === 1 ? 'mail-alarm-subject-one' : 'mail-alarm-subject-many', { brand: BRAND_NAME, n: q.length }), lines: emailLines_(text_('mail-alarm-body', { list: q.join('\n') })) }) }).email) return null; // the owner's alarm, its words as before. because: should.private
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
  const get = path => JSON.parse(UrlFetchApp.fetch(GITHUB_API_REPO_ + '/actions/runs/' + run + path,
    { headers: { Accept: 'application/vnd.github+json' }, muteHttpExceptions: true }).getContentText() || '{}');
  quotaUse_('fetches', 2);
  const r = get(''), jobs = get('/jobs').jobs || [];
  const red = jobs.some(j => j.conclusion === 'failure' || (j.steps || []).some(s => s.conclusion === 'failure'));
  if (S(r.head_branch) !== 'main' || !red) return { ok: false };
  seen.push(run);
  props.setProperty('ALARM_RUNS', fitProperty_(seen));
  alarm_('GitHub: ' + S(r.name) + ' failed on main - ' + S(r.html_url));
  return { ok: true };
}

/* ---------- HOW CLOSE TO GOOGLE'S DAILY LIMITS (owner, 30 Nov) ----------
   Emails are Google's own count (MailApp's remaining quota). Trigger runtime and URL fetches are what this code counts itself
   (quotaUse_: the setup run, the nightly jobs, keep-warm pings, the names scan, the CI check), per London day, so the true use is a little
   higher. Cells are every cell of every Ledger tab. The limits are Google's published ones (settings.json safety.google), the account's
   kind told apart by the email quota: more left than a consumer account's whole day is Workspace. Run in the owner's night, it reports
   the day just ended (QUOTA_USE keeps today and yesterday); `?quota=1` serves QUOTA_REPORT. */
function quotaDay_(ago) { return Utilities.formatDate(new Date(Date.now() - (ago || 0) * DAY_MS_), SHARED_SETTINGS.tz, 'yyyy-MM-dd'); }
function quotaUse_(kind, n) {
  try {
    const props = PropertiesService.getScriptProperties(), day = quotaDay_(), keep = [day, quotaDay_(1)];
    let u = {}; try { u = JSON.parse(props.getProperty('QUOTA_USE') || '{}'); } catch (err) { u = {}; }
    Object.keys(u).forEach(k => { if (keep.indexOf(k) === -1) delete u[k]; });
    u[day] = u[day] || {};
    u[day][kind] = (u[day][kind] || 0) + (Number(n) || 0);
    props.setProperty('QUOTA_USE', JSON.stringify(u));
  } catch (err) { /* counting must never break the job it counts */ }
}
function quotaNightly() { return nightlyJob_('quota', quotaReport_); }
/* A LIMIT IS IN DANGER when the day's use so far, at the rate it has gone, would pass it by the day's end: use x (whole day / time gone).
   Checked each hour (alarmFlush) for today, once an alarm per limit a day (QUOTA_WARNED); the night's report for the day just ended,
   whose projection is its whole use. Cells are no daily limit: the cap is passed or not. */
function quotaShares_(day, gone) {
  const G = SHARED_SETTINGS.safety.google;
  let u = {}; try { u = JSON.parse(PropertiesService.getScriptProperties().getProperty('QUOTA_USE') || '{}')[day] || {}; } catch (err) { u = {}; }
  const left = MailApp.getRemainingDailyQuota(), work = left > G.consumer.emails, lim = work ? G.workspace : G.consumer;
  const pace = used => used / Math.max(gone, Number.MIN_VALUE);
  return { day: day, workspace: work, emails: pace((lim.emails - left) / lim.emails), runtime: pace((u.runMs || 0) / 60000 / lim.triggerMinutes),
    fetches: pace((u.fetches || 0) / lim.urlFetches) };
}
function quotaWarn_(out) {
  const props = PropertiesService.getScriptProperties(), done = JSON.parse(props.getProperty('QUOTA_WARNED') || '[]');
  const high = Object.keys(out).filter(k => typeof out[k] === 'number' && out[k] > 1 && done.indexOf(out.day + k) === -1);
  if (!high.length) return;
  props.setProperty('QUOTA_WARNED', fitProperty_(done.concat(high.map(k => out.day + k))));
  alarm_('at today\'s rate a Google limit is passed by the day\'s end: ' + high.map(k => k + ' ' + Math.round(out[k] * 100) + '% of it').join(', '));
}
function quotaToday_() {
  const now = new Date(), start = new Date(Utilities.formatDate(now, SHARED_SETTINGS.tz, "yyyy-MM-dd'T00:00:00XXX")).getTime();
  quotaWarn_(quotaShares_(quotaDay_(), (now.getTime() - start) / DAY_MS_));
}
function quotaReport_() {
  /* THE OWNER'S DAY, not the machine's hour (one time model, js/shared-when.js): before his first part it is still his day before. because: owner+site.holds */
  const day = ownerWhen_(localIso_()).day !== localIso_().slice(0, ISO_DAY_LEN) ? quotaDay_(1) : quotaDay_();
  const out = quotaShares_(day, 1);
  let cells = 0;
  SpreadsheetApp.openById(ledgerId_()).getSheets().forEach(sh => { cells += sh.getMaxRows() * sh.getMaxColumns(); });
  out.cells = cells / SHARED_SETTINGS.safety.google.sheetCells;
  PropertiesService.getScriptProperties().setProperty('QUOTA_REPORT', JSON.stringify(out));
  quotaWarn_(out);
  return out;
}

/* THE REPOSITORY'S TWO GITHUB ADDRESSES, said once: its API and its raw files. */
const GITHUB_API_REPO_ = 'https://api.github.com/repos/' + NAMES_REPO, GITHUB_RAW_REPO_ = 'https://raw.githubusercontent.com/' + NAMES_REPO;
