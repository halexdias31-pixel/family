/* THE SITE'S SETTINGS ARE A TASK (owner, 11 Dec: no account is special; the owner's powers come from the site's settings task being shared
   with him, never from checking his email). One ordinary task, id settings.json `siteTask`, made by the owner's account (found this once by
   its address, the last time anything reads it); whoever it is made by or shared with holds the site's settings (people.gs holdsSite_).
   migrate_ backs up the owner's person row whole before the task is made, through the site's own save; a re-run is "nothing to do".
   tools/checks/owner-ratchet.js. because: should.once+should.safe */
const siteTaskHas_ = () => readKind_('task').rows.some(r => S(r.task_id) === SITE_TASK);
function siteTaskJob_() {
  return { parts: [{ tab: TAB.people, read: () => readKind_('person'),
    from: t => { if (siteTaskHas_()) return [];
      const me = (t.rows || []).filter(profileShareIsOwner_);
      if (me.length !== 1) throw new Error((me.length ? 'two accounts' : 'no account') + ' found for the owner - nothing changed');
      return me; },
    make: r => { if (siteTaskHas_()) return '';
      /* THE SITE'S OWN SAVE, as the owner (itemWrite_ stamps made_by with the writer's account). */
      const o = itemWrite_({ kind: 'task', item: { task_id: SITE_TASK, title: 'Site settings',
        notes: 'Whoever this task is shared with holds the site\'s settings (owner, 11 Dec: no account is special).' } }, itemViewer_(r));
      clearCache(); return o && o.error ? S(o.error) : siteTaskHas_() ? '' : 'the settings task did not read back'; } }],
    said: l => (l.length ? 'the site\'s settings task made, made by the owner\'s account' : 'nothing to do') };
}
/* PROOF: '' when the settings task exists and names its maker, else why. */
function proofSiteTask_() {
  const r = readKind_('task').rows.find(x => S(x.task_id) === SITE_TASK);
  return !r ? 'there is no settings task' : S(r.made_by) ? '' : 'the settings task names no maker';
}
