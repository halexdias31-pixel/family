/* @family. — backend/weekly.gs THE WEEKLY EMAIL, REBUILT ON THE ONE CORE (owner, 13 Dec: queued, sending switched off). For each person, what
   is theirs this week: their tasks due in the next seven days (their own Docket's and every task they may see by the one set rule,
   items.gs sharedTasksOf_), each occurrence by the one occurrence reader (js/shared-time.js tickOccur_), and the tasks others shared with
   them. Sent through the one mail door (people.gs mailSend_), which refuses while settings.json mail.send is false: nothing goes out. No
   trigger is installed; the owner runs weeklyEmailAll by hand once he switches mail on. Proven by tools/checks/weekly-email.js. § */

/* ONE PERSON'S WEEK, pure: their tasks, now (London's 'YYYY-MM-DD HH:MM'), their id; { due: [{ title, at }], shared: [title] }. */
function weeklyOf_(tasks, now, pid) {
  const lo = tickMin_(S(now).replace(' ', 'T')), hi = lo + 7 * TICK_DAY_MIN, name = x => S(x && x.title).split('\n')[0];
  const due = [];
  (tasks || []).forEach(x => { if (!x || !name(x)) return; tickOccur_(x, lo, hi).forEach(m => { if (m >= lo && m < hi) due.push({ title: name(x), at: m }); }); });
  due.sort((a, b) => a.at - b.at || (a.title < b.title ? -1 : 1));
  const shared = (tasks || []).filter(x => x && x.sharedId && S(x[colName_('madeBy')]) && S(x[colName_('madeBy')]) !== S(pid)).map(name).filter(Boolean);
  return { due, shared: shared.filter((t, i) => shared.indexOf(t) === i) };
}
/* THE WEEK AS AN EMAIL: plain HTML with the site's own link (never a redirect), or null when there is nothing to say. */
function weeklyMail_(w, to) {
  if (!w || (!w.due.length && !w.shared.length)) return null;
  const esc = t => S(t).replace(/[<>&"]/g, c => '&#' + c.charCodeAt(0) + ';'), day = m => new Date(m * 6e4).toISOString().slice(0, ISO_MIN_LEN).replace('T', ' ');
  const list = xs => '<ul>' + xs.map(t => '<li>' + t + '</li>').join('') + '</ul>';
  const html = (w.due.length ? '<h3>' + esc(text_('weekly-due')) + '</h3>' + list(w.due.map(d => esc(day(d.at)) + ' · ' + esc(d.title))) : '')
    + (w.shared.length ? '<h3>' + esc(text_('weekly-shared')) + '</h3>' + list(w.shared.map(esc)) : '')
    + '<p><a href="' + SITE_URL + '">' + esc(SITE_URL) + '</a></p>';
  return { to, subject: text_('weekly-subject'), htmlBody: html, body: html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() };
}
/* EVERY PERSON WITH AN EMAIL AND THE WEEKLY EMAIL WANTED (their `weeklyEmail` not false): their week, through the one mail door. Returns how
   many the door took (0 while mail is off). Run by hand by the owner; never on a trigger. */
function weeklyEmailAll() {
  const now = tzNow_('yyyy-MM-dd HH:mm');
  let sent = 0;
  readKind_('person').rows.forEach(p => {
    if (!S(p.email) || S(p.weeklyEmail) === 'false' || p.weeklyEmail === false) return;
    const tasks = docketTasksOf_(p).concat(sharedTasksOf_(taskViewer_(p))), m = weeklyMail_(weeklyOf_(tasks, now, pidOf_(p)), S(p.email));
    if (m && mailSend_(m)) sent++;
  });
  return sent;
}
