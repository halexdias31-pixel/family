/* NOTICES LIVE IN THE DOCKET (owner, 4 Dec): a notice is a shared task in the person's list, no separate notifications place. Each alert row
   kept before then is made the same notice as people.gs alert_ now makes: a task of the same id, its set the same person, in their `notices`
   list, its words the title and body of the alert, its day the day of the alert. The alert rows stay (nothing deleted). A migrate_ job (access-migrate.gs).
   because: should.oneway+site.holds */
/* the alert rows with no task of their id yet. */
function noticesTasksTodo_() {
  const have = {}; itemRows_('task').forEach(it => { have[it.id] = true; });
  return itemRows_('alert').filter(it => !have[it.id]).map(it => Object.assign({}, it.data, { id: it.id, _d: it.data }));
}
function proofNoticesTasks_() { const n = noticesTasksTodo_().length; return n ? n + ' alert(s) not yet a task in a notices list' : ''; }
const noticesTasksJob_ = () => ({ tab: TAB.things, from: () => noticesTasksTodo_(), said: l => l.length + ' alert(s) made notices in their person\'s list',
  make: r => { const d = r._d || {}, at = d.at instanceof Date ? d.at : new Date(d.at || Date.now());
    itemPut_('task', null, { task_id: r.id, person_id: S(d.person_id), list: NOTICE_LIST_, title: S(d.title), notes: S(d.body),
      due: Utilities.formatDate(isNaN(at) ? new Date() : at, SHARED_SETTINGS.tz, 'yyyy-MM-dd') });
    return ''; } });
