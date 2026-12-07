/* `time` NAMED `at` ON THE OWNER'S DOCKET (refactor 3d, 7 Dec; owner-approved: `start` stays an event's moment, `date` a one-off's due day,
   the time of day is `at`): each of his items holding `time` gets the same HH:MM as `at`, `time` dropped. The site reads `at`, else `time`
   (js/shared-time.js atOf_), so nothing he sees moves. Only his todo cell (backup first); a re-run is "nothing to do". Proven on a book() as
   cell and rows by tools/checks/at-field.js. because: word:name+should.safe */
function atPure_(got) {
  let n = 0;
  ((got && got.lists) || []).forEach(L => (L && Array.isArray(L.items) ? L.items : []).forEach(it => {
    if (!it || typeof it !== 'object' || !('time' in it)) return;
    if (it.at == null || it.at === '') it.at = it.time;
    delete it.time; n++; }));
  return n ? got : null;
}
function proofAt_() { const me = ownerOf_(read(TAB.people).rows); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return [].concat(...((g && g.lists) || []).map(L => (L && L.items) || [])).some(it => it && typeof it === 'object' && 'time' in it) ? 'an item still holds `time`' : ''; }
const atJob_ = () => ({ parts: [ownerTodoJob_(got => atPure_(got))], said: l => l.length + ' change(s): the owner\'s `time` named `at`' });
