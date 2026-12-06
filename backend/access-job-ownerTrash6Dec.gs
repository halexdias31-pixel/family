/* THE OWNER'S TRASH, 6 DEC (owner-trash-6dec): one migrate_ job on his todo cell alone, backup first. "Clear bins" renamed "Throw trash away";
   only the first line of its title changes (any note lines kept), every 8 hours, 5 min, home and every other field as they were. Matched on the
   first line, trimmed, case and spaces aside; a cell with no "Clear bins" left is "nothing to do". Proven on a book() by tools/checks/owner-trash.js.
   because: owner */
const OWNER_TRASH_ = { from: 'Clear bins', to: 'Throw trash away' };
const ownerTrashHead_ = t => String(t == null ? '' : t).replace(/^\s+/, '').split(/\r?\n/)[0].trim().replace(/\s+/g, ' ').toLowerCase();
const ownerTrashAll_ = got => [].concat(...((got && got.lists) || []).map(L => (L && Array.isArray(L.items) ? L.items.map(x => ({ L, x })) : [])));
/* pure: the cell changed, or null when already so. */
function ownerTrashPure_(got) {
  const all = ownerTrashAll_(got);
  if (!all.length) throw new Error('the owner\'s todo has no list - nothing changed');
  const old = all.filter(a => a.x && ownerTrashHead_(a.x.title) === ownerTrashHead_(OWNER_TRASH_.from));
  if (!old.length) return null;
  old.forEach(a => { const lines = String(a.x.title).replace(/^\s+/, '').split(/\r?\n/); lines[0] = OWNER_TRASH_.to; a.x.title = lines.join('\n'); });
  return got;
}
const ownerTrashDone_ = got => { const all = ownerTrashAll_(got);
  return !!all.length && !all.some(a => a.x && ownerTrashHead_(a.x.title) === ownerTrashHead_(OWNER_TRASH_.from)); };
function proofOwnerTrash_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return ownerTrashDone_(g) ? '' : 'the owner\'s "Clear bins" is not yet "Throw trash away"'; }
const ownerTrashJob_ = () => Object.assign(ownerTodoJob_(got => ownerTrashPure_(got)), { said: l => l.length + ' todo cell changed ("Clear bins" renamed "Throw trash away")' });
