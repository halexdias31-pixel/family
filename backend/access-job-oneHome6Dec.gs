/* ONE HOME PER SETTING (refactor round 1 b, 6 Dec): a setting lives in one place. The school calendar is a world fact kept in settings.json
   (SHARED_SETTINGS.calendar); its old config overrides were read by no code. The job (access-jobs.gs one-home-6dec) removes them through
   migrate_ (backup first); proven on a book() by tools/checks/one-home.js. because: should.once */
function oneHomeGone_(k) { return k === 'holiday_starts' || /^exam_[a-z0-9]+_start$/.test(k); }
function oneHomeJob_() {
  return { tab: TAB.config, from: t => t.rows.filter(r => oneHomeGone_(S(r.key).trim())), to: () => null,
    said: l => l.length + ' calendar override row(s) removed' };
}
function proofOneHome_() { return readKind_('setting').rows.map(r => S(r.key).trim()).filter(oneHomeGone_).join(', '); }
