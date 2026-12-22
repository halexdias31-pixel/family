/* FILMS NO TOPIC USES MADE INACTIVE, 22 DEC (films-inactive-22dec; owner, 22 Dec: "a film, video or reel is a record and stays only if a
   topic needs it ... films no topic uses are made inactive, not deleted"). A video is derived from its Drive file (videos-drive.gs); being
   inactive is one row in the Ledger tab `videos_inactive` (videos-drive.gs videosInactive_, which stays when this job is cut) (its file id, its title, when): the file itself is never moved, renamed or deleted,
   and videosFor_ sends no inactive one. Recoverable: delete its row from that tab and the film is back. A film a topic uses (its file id in
   filmTopicUses_; no topic names a film yet, data/topics.json and the webs, so every film goes) stays active. Each video's whole derived
   row is in the backup first. Proof: every video no topic uses has its row in the tab. tools/checks/films-inactive.js.
   because: should.once+should.safe */
const VIDEOS_INACTIVE_HEAD_ = ['file_id', 'title', 'made_inactive'];
/* THE FILES A TOPIC USES (a topic that needs a film would name its Drive file id): none yet, so every video goes. */
function filmTopicUses_() { return []; }
/* PURE: the videos to make inactive, of these rows, given the ids already inactive and the ids a topic uses. */
const filmsUnusedPure_ = (rows, off, used) => (rows || []).filter(r => r && S(r.file) && !off.has(S(r.file)) && (used || []).indexOf(S(r.file)) === -1);
function filmsInactiveLeft_() { return filmsUnusedPure_(videosAll_(), videosInactive_(), filmTopicUses_()); }
function filmsInactiveMake_(r) {
  const sh = tabSheet_(VIDEOS_INACTIVE_TAB_, VIDEOS_INACTIVE_HEAD_);
  if (!videosInactive_().has(S(r.file))) withWriteLock_(() => { tabPut_(sh, sh.getLastRow() + 1, 1, [[S(r.file), S(r.title), new Date(Date.now()).toISOString()]], true); }, { block: true });
  return videosInactive_().has(S(r.file)) ? '' : 'its row did not read back';
}
function proofFilmsInactive_() { clearCache(); const n = filmsInactiveLeft_().length; return n ? n + ' video(s) no topic uses are still active' : ''; }
const filmsInactiveJob_ = () => ({ parts: [{ tab: VIDEOS_INACTIVE_TAB_, read: () => ({ headers: ['id', 'file', 'title', 'videoType', 'videoYear', 'see'], rows: filmsInactiveLeft_() }), from: t => t.rows, make: filmsInactiveMake_ }],
  said: list => list.length + ' film(s) and video(s) no topic uses made inactive (each a row in videos_inactive; the files untouched; delete a row to bring one back)' });
