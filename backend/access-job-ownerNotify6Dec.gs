/* THE OWNER'S NOTIFICATIONS ONE-OFF, 6 DEC (owner-notify-6dec): one migrate_ job on his todo cell alone, backup first. Two one-off tasks
   added to his Docket only if missing: titles matched on their first line, trimmed, case and spaces aside, so a re-run is "nothing to do".
   Proven on a book() by tools/checks/owner-notify.js. because: keeper */
const OWNER_NOTIFY_ADD_ = [
  { title: 'Site: Docket notifications on the Home Screen app (a ping before timed tasks, e.g. alarms/reminders)' },
  { title: 'Reorganise my Google Drive' }
];
/* pure: the cell changed, or null when already so. */
function ownerNotifyPure_(got) {
  const all = ownerTaxDocsAll_(got), H = ownerCarHead_;
  if (!all.length) throw new Error('the owner\'s todo has no list - nothing changed');
  const have = {}; all.forEach(a => { have[H(a.x && a.x.title)] = true; });
  const add = OWNER_NOTIFY_ADD_.filter(t => !have[H(t.title)]);
  if (!add.length) return null;
  add.forEach(t => all[0].L.items.push(Object.assign({}, t)));
  return got;
}
const ownerNotifyDone_ = got => { const all = ownerTaxDocsAll_(got), H = ownerCarHead_;
  return OWNER_NOTIFY_ADD_.every(t => all.some(a => H(a.x && a.x.title) === H(t.title))); };
function proofOwnerNotify_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return ownerNotifyDone_(g) ? '' : 'the owner\'s notifications one-off (6 Dec) is not on his Docket yet'; }
const ownerNotifyJob_ = () => Object.assign(ownerTodoJob_(got => ownerNotifyPure_(got)), { said: l => l.length + ' todo cell changed (the notifications and Drive one-offs added)' });
