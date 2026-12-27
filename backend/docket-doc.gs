/* @family. — backend/docket-doc.gs THE OWNER'S TASKS AS A GOOGLE DOC FOR GEMINI (owner, 22 Dec: Gemini reads Docs in his Drive, so it can read
   his tasks). A VIEW, NEVER A STORE: the Docket (store-docket.gs) is the one source of truth; the Doc "My tasks" is rewritten from it after
   every Docket write (docketWrite_) and on each setup run (KEEP_BOOKED 'docket-doc'), and never read back. Rewritten only when its text
   (the stamp line aside) changed (DOCKET_DOC_SUM). Its id lives only in Script Properties (DOCKET_DOC_ID); an existing Doc titled exactly
   "My tasks" owned by this account is adopted once (and found again if the stored one is deleted), else one is made. Private: never shared. Written through the Drive API with the existing
   drive scope (urlFetch_ with ScriptApp.getOAuthToken; a plain-text upload converted to a Doc), so no new OAuth scope. tools/checks/docket-doc.js.
   because: owner */
const DOCKET_DOC_ = { title: 'My tasks', idKey: 'DOCKET_DOC_ID', sumKey: 'DOCKET_DOC_SUM', mime: 'application/vnd.google-apps.document', up: 'https://www.googleapis.com/upload/drive/v3/files', week: 168, fnv: [0x811c9dc5, 0x01000193, 16777619, 2246822519], radix: 36, errMax: 200, httpOk: 300, days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], byday: ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], say: { intro: 'This is a read-only copy of my task list from my website, in the order I should do them (earliest due first). "Due" is when the next one is due; "Repeats" says how often a task comes back.', stamp: 'Last updated: ', zone: ' (UK time)', hour: 'Every hour', hours: 'Every %n hours', regular: 'Daily, weekly and monthly', once: 'One-offs', none: '(none)', untitled: '(untitled)' } };
/* a wall-clock minute (tickMin_) said "Tue 22 Dec 2026, 14:00" (no time when it is midnight of a bare date). */
function docketDocWhen_(m, timed) {
  if (m == null) return '';
  const d = new Date(m * 6e4), p = n => ('0' + n).slice(-2);
  return DOCKET_DOC_.days[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + DOCKET_DOC_.months[d.getUTCMonth()] + ' ' + d.getUTCFullYear() + (timed || m % TICK_DAY_MIN ? ', ' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()) : '');
}
const docketDocLen_ = n => { const h = Math.floor(n / 60), m = n % 60; return [h ? h + (h === 1 ? ' hour' : ' hours') : '', m ? m + (m === 1 ? ' minute' : ' minutes') : ''].filter(Boolean).join(' ') || '0 minutes'; };
/* HOW OFTEN, IN WORDS: "every 8 hours", "daily", "every 2 days", "weekly", "weekly on Mon, Thu", "monthly", "yearly"; '' for a one-off. */
function docketDocRepeat_(x) {
  const r = repeatRead_(x);
  if (!r) return '';
  if (r.hours) { const h = r.hours, n = (k, one, many) => (h / k === 1 ? one : 'every ' + h / k + ' ' + many);
    return h % DOCKET_DOC_.week === 0 ? n(DOCKET_DOC_.week, 'weekly', 'weeks') : h % 24 === 0 ? n(24, 'daily', 'days') : h === 1 ? 'every hour' : 'every ' + h + ' hours'; }
  const R = repeatRule_(x), k = +(R.INTERVAL || 1), by = R.BYDAY ? ' on ' + R.BYDAY.split(',').map(c => DOCKET_DOC_.days[DOCKET_DOC_.byday.indexOf(c.slice(-2))] || c).join(', ') : R.BYMONTHDAY ? ' on day ' + R.BYMONTHDAY : '';
  const w = { WEEKLY: ['weekly', 'weeks'], MONTHLY: ['monthly', 'months'], YEARLY: ['yearly', 'years'], DAILY: ['daily', 'days'] }[R.FREQ] || ['repeating', 'times'];
  return (k > 1 ? 'every ' + k + ' ' + w[1] : w[0]) + by;
}
/* GONE FROM THE VIEW: deleted, past its end, or a one-off ticked done (done forever; a repeat's tick is only its occurrence's). */
function docketDocGone_(x, now, tried) {
  if (!x || typeof x !== 'object' || S(x[DELETED_F]) || tickEnded_(x, now)) return true;
  if (tickRep_(x) || rruleOf_(x)) return false;
  const k = tickKey_(x, 'docket', S(x.id) || titleHead_(x.title), now, tried || [], true, null);
  return !!k && (tried || []).map(S).indexOf(k) >= 0;
}
/* PURE: the Doc's text from the tasks, London's now ('YYYY-MM-DDTHH:MM') and the kept tick keys. { stamp, body }: the body is everything but
   the "Last updated" line, so an unchanged Docket gives the same body. Each group in the site's order (tickSiteOrder_, by due time). */
function docketDocText_(tasks, now, tried) {
  const T = (tasks || []).filter(x => x && typeof x === 'object'), groups = {};
  tickSiteOrder_(T, now).forEach(i => {
    const x = T[i];
    if (docketDocGone_(x, now, tried)) return;
    const r = repeatRead_(x), g = !r ? 'once' : r.hours && r.hours < 24 ? 'h' + r.hours : 'regular';
    if (!groups[g]) groups[g] = [];
    const due = tickAtOn_(x, tickDueOfNow_(x, now)), dl = tickMin_(x.deadline), len = taskLen_(x), rep = docketDocRepeat_(x);
    const note = [x.note, x.notes].filter(v => S(v).trim()).map(v => S(v).trim().replace(/\s*\n\s*/g, ' ')).join(' ');
    const rest = S(x.title).split('\n').slice(1).join(' ').trim();
    const lines = ['- ' + (titleHead_(x.title) || DOCKET_DOC_.say.untitled)];
    if (rep) lines.push('  Repeats: ' + rep);
    if (due != null) lines.push('  Due: ' + docketDocWhen_(due, whenTimed_(whenRead_(x).start || '') || !!atOf_(x)));
    if (dl != null) lines.push('  Deadline: ' + docketDocWhen_(dl, /T\d\d:\d\d/.test(S(x.deadline))));
    if (len) lines.push('  Length: ' + docketDocLen_(Math.round(len)));
    if (rest) lines.push('  Details: ' + rest);
    if (note) lines.push('  Notes: ' + note);
    groups[g].push(lines.join('\n'));
  });
  const W = DOCKET_DOC_.say, parts = [DOCKET_DOC_.title, W.intro];
  /* "Every 8 hours" (each hourly period its own heading, shortest first), then daily/weekly/monthly, then one-offs. */
  const hk = Object.keys(groups).filter(g => g.charAt(0) === 'h').sort((a, b) => +a.slice(1) - +b.slice(1));
  hk.forEach(g => parts.push((g === 'h1' ? W.hour : W.hours.replace('%n', g.slice(1))) + '\n' + groups[g].join('\n')));
  ['regular', 'once'].forEach(g => parts.push(W[g] + '\n' + ((groups[g] || []).length ? groups[g].join('\n') : W.none)));
  return { stamp: W.stamp + docketDocWhen_(tickMin_(now), true) + W.zone, body: parts.join('\n\n') };
}
const docketDocJoin_ = t => t.body.replace('\n\n', '\n' + t.stamp + '\n\n') + '\n';
/* PURE: what to do given the text and the last body written: 'skip' when the body is the same. */
const docketDocNeed_ = (t, lastSum) => (lastSum && lastSum === docketDocSum_(t.body) ? 'skip' : 'write');
/* PURE: a short sum of the body (two FNV-1a passes and its length), kept to tell an unchanged Docket. */
const docketDocSum_ = s => { const F = DOCKET_DOC_.fnv; let a = F[0], b = F[1]; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, F[2]) >>> 0; b = Math.imul(b ^ c, F[3]) >>> 0; } return s.length + '-' + a.toString(DOCKET_DOC_.radix) + '-' + b.toString(DOCKET_DOC_.radix); };
function docketDocFetch_(url, o) {
  const r = urlFetch_(url, Object.assign({ muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } }, o || {}));
  if (r.getResponseCode() >= DOCKET_DOC_.httpOk) throw new Error('docket doc: drive ' + r.getResponseCode() + ' ' + S(r.getContentText()).slice(0, DOCKET_DOC_.errMax));
  return JSON.parse(r.getContentText() || '{}');
}
/* THE DOC'S ID: the stored one, else an existing "My tasks" this account owns (adopted once), else a new one; never shared. */
function docketDocId_(props, stale) {
  const had = S(props.getProperty(DOCKET_DOC_.idKey));
  if (had && !stale) return had;
  const q = "name = '" + DOCKET_DOC_.title + "' and mimeType = '" + DOCKET_DOC_.mime + "' and 'me' in owners and trashed = false";
  const got = (docketDocFetch_(DRIVE_FILES_API + '?q=' + encodeURIComponent(q) + '&orderBy=createdTime').files || []).filter(f => f.id !== had)[0];
  const id = got ? got.id : docketDocFetch_(DRIVE_FILES_API, { method: 'post', contentType: 'application/json', payload: JSON.stringify({ name: DOCKET_DOC_.title, mimeType: DOCKET_DOC_.mime }) }).id;
  props.setProperty(DOCKET_DOC_.idKey, id); props.deleteProperty(DOCKET_DOC_.sumKey);
  return id;
}
/* REWRITE THE DOC FROM THE OWNER'S DOCKET (never throws; returns what it did). */
function docketDocSync_() {
  try {
    const plan = docketPlanOf_(true);
    if (!plan) return 'no owner';
    const lists = plan.got && Array.isArray(plan.got.lists) ? plan.got.lists : [], tasks = [].concat(...lists.map(L => (L && Array.isArray(L.tasks) ? L.tasks : [])));
    const props = PropertiesService.getScriptProperties(), t = docketDocText_(tasks, localIso_(), plan.tried);
    if (docketDocNeed_(t, S(props.getProperty(DOCKET_DOC_.sumKey))) === 'skip') return 'unchanged';
    const put = id => docketDocFetch_(DOCKET_DOC_.up + '/' + id + '?uploadType=media', { method: 'patch', contentType: 'text/plain; charset=utf-8', payload: docketDocJoin_(t) });
    /* the stored Doc gone (deleted by hand): found again by title, else made, once */
    try { put(docketDocId_(props)); } catch (e) { put(docketDocId_(props, true)); }
    props.setProperty(DOCKET_DOC_.sumKey, docketDocSum_(t.body));
    return 'written';
  } catch (err) { try { console.error('docket doc: ' + err); } catch (e) { /* no console */ } return 'failed: ' + err; }
}
/* AFTER A DOCKET WRITE: only the owner's Docket is mirrored. ANYONE ELSE'S WRITE READS NO PEOPLE (instant feel, 27 Dec: live, every task add
   re-read the whole people tab after its write, 1 s under the docket lock, to learn it was not the owner's): the site's holders are asked
   first (siteHolders_, the settings task alone, asked before the write). tools/checks/docket-lazy-tried.js. because: should.now */
/* the site's holders, asked BEFORE a write while the tasks are still read (live, 27 Dec: asked after it, the write's clearCache made it
   re-read the whole tasks tab, 1 s under the docket lock); [] if they cannot be read. */
function docketDocOwners_() { try { return siteHolders_().slice(); } catch (err) { return []; } }
function docketDocAfter_(pid, owners) {
  try { if ((owners || siteHolders_()).indexOf(key(pid)) === -1) return; const me = siteHolderRow_(); if (me && pidOf_(me) === pid) docketDocSync_(); } catch (err) { /* a view never fails a write */ }
}
