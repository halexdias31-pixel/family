/* THE OWNER'S READING TASK GETS AN ID, 7 DEC (owner-reading-id-7dec): his reading task (the item whose tracks name his plans) had no id, so
   its plan cards were keyed by its title (js/shared-time.js tickEach_: the title's slug and the plan); a new title would have lost his place.
   It is given the stable id `reading` (refused if another item holds it), and each of its ticks is moved to the new key
   (habit:docket:<slug>-<plan>@… -> habit:docket:reading-<plan>@…), so his place is unchanged. One migrate_ job on his todo cell and his tick
   rows, backup first; a re-run is "nothing to do". Proven on a book() by tools/checks/owner-reading-id.js. because: owner+should.safe */
const OWNER_READING_ID_ = 'reading';
const ownerReadingTask_ = got => { const ids = OWNER_READING_.plans.map(w => w.id), all = ownerTaxDocsAll_(got);
  return all.map(a => a.x).find(x => x && Array.isArray(x.tracks) && x.tracks.some(t => ids.some(id => String(t).slice(-id.length - 1) === '=' + id))) || null; };
/* the key prefix its plan cards had (by title) and have (by id). */
const ownerReadingOld_ = x => 'habit:docket:' + tickSlug_(String(x.title || '').split('\n')[0]) + '-';
function ownerReadingNew_() { return 'habit:docket:' + OWNER_READING_ID_ + '-'; }
/* pure: the cell changed, or null when it already has its id. */
function ownerReadingIdPure_(got) {
  const x = ownerReadingTask_(got);
  if (!x) throw new Error('the owner\'s todo has no reading task - nothing changed');
  if (x.id != null) return null;
  if (ownerTaxDocsAll_(got).some(a => a.x && String(a.x.id) === OWNER_READING_ID_)) throw new Error('another item already has the id ' + OWNER_READING_ID_ + ' - nothing changed');
  x.id = OWNER_READING_ID_;
  return got;
}
const ownerReadingIdJob_ = () => {
  const me = ownerReadingMe_(), x = ownerReadingTask_(ownerReadingCell_()), old = x && x.id == null ? ownerReadingOld_(x) : null, pid = me ? S(me.person_id) : '';
  return { parts: [ownerTodoJob_(got => ownerReadingIdPure_(got)),
    /* each tick row known by its own press id (migrateKey_ would take the person's id, the same on all his rows). */
    { tab: TAB.submissions, read: () => { const t = read(TAB.submissions); (t.rows || []).forEach(r => { if (S(r.event_id)) Object.defineProperty(r, 'id', { value: S(r.event_id), enumerable: false, configurable: true }); }); return t; }, from: t => (old ? t.rows.filter(r => S(r.person_id) === pid && S(r.key).indexOf(old) === 0) : []), to: r => ({ key: ownerReadingNew_() + S(r.key).slice(old.length) }) }],
    said: l => 'his reading task given the id ' + OWNER_READING_ID_ + '; ' + Math.max(0, l.length - 1) + ' tick(s) moved to its new key' };
};
function proofOwnerReadingId_() { const x = ownerReadingTask_(ownerReadingCell_()); return x && x.id != null ? '' : 'the owner\'s reading task has no id yet'; }
