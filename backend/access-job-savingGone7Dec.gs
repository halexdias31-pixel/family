/* THE SAVING FEATURE GONE (owner-approved SSOT merge, 7 Dec): favourites, favourite links, the spotlight, the archive, work files, media,
   films, songs and reels are no longer kept. Their rows, in the items tab and in things (the move jobs things-<kind> had copied some, and
   failed live: a second copy, a backup tab already there, never proven), are cut by one migrate_ job, each row backed up whole first. The
   move jobs and the songs seed go with this job (store-things.gs itemsMove_, access-jobs.gs); their kinds' definitions follow once it is
   proven. A re-run is "nothing to do". Proven on a book() by tools/checks/saving-gone.js. because: should.once+should.safe */
const SAVING_KINDS_ = ['favourite', 'fav_link', 'spotlight', 'archive', 'work_file', 'media', 'film', 'song', 'reel'];
const savingRows_ = (tab, t) => (t.rows || []).filter(r => SAVING_KINDS_.indexOf(S(r.kind)) >= 0);
function savingGoneJob_() {
  const parts = [{ tab: TAB.things, kinds: SAVING_KINDS_, from: t => savingRows_(TAB.things, t), to: () => null }];
  if (tabSheet_(TAB.items)) parts.push({ tab: TAB.items, kinds: SAVING_KINDS_, from: t => savingRows_(TAB.items, t), to: () => null });
  return { parts, said: l => l.length + ' row(s) of the saving feature cut (each kept whole in the backup first)' };
}
function proofSavingGone_() {
  clearCache();
  const n = [TAB.things, TAB.items].filter(t => tabSheet_(t)).map(t => savingRows_(t, storeImg_(t, SAVING_KINDS_)).length).reduce((a, b) => a + b, 0);
  return n ? n + ' row(s) of the saving feature left' : '';
}
