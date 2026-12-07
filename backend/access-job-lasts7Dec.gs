/* `runs` NAMED `lasts` ON THE OWNER'S DOCKET (refactor 3c, 7 Dec; docs/derive.md "One repeat format"): how long a thing keeps running by itself
   is `lasts` (minutes), never part of its repeat; each of his items holding `runs` gets the same number as `lasts`, `runs` dropped. The plan
   reads `lasts`, else `runs` (js/shared-time.js lasts_), so nothing he sees moves. Only his todo cell (backup first); a re-run is "nothing to
   do". Proven on a book() as cell and rows by tools/checks/lasts.js. because: word:name+should.safe */
function lastsPure_(got) {
  let n = 0;
  ((got && got.lists) || []).forEach(L => (L && Array.isArray(L.items) ? L.items : []).forEach(it => {
    if (!it || typeof it !== 'object' || !('runs' in it)) return;
    if (it.lasts == null || it.lasts === '') it.lasts = it.runs;
    delete it.runs; n++; }));
  return n ? got : null;
}
function proofLasts_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return [].concat(...((g && g.lists) || []).map(L => (L && L.items) || [])).some(it => it && typeof it === 'object' && 'runs' in it) ? 'an item still holds `runs`' : ''; }
const lastsJob_ = () => ({ parts: [ownerTodoJob_(got => lastsPure_(got))], said: l => l.length + ' change(s): the owner\'s `runs` named `lasts`' });
