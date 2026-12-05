/* FOUR NEW TASKS ON THE OWNER'S DOCKET (owner, 5 Dec): "Uni assignment" due 2027-01-07 23:59; "Pay bills" monthly on the 25th; "Pay rent"
   monthly on the last day of the month, and the one-off "Build the 3D printer (Prusa MK4S kit)" with no date (RFC 5545 BYMONTHDAY=-1: 28 or 29 February too; js/shared-time.js tickOccur_ MONTHLY). Added to his
   todo cell only, a task already there by its title left as it is; a migrate_ job, backup first; a re-run with all four there is "nothing
   to do". Proven on a book() by tools/checks/owner-add.js. because: keeper+word:time */
const OWNER_ADD_ = [
  { title: 'Uni assignment', date: '2027-01-07', time: '23:59' },
  { title: 'Pay bills', start: '2026-12-25T00:00', rrule: 'FREQ=MONTHLY;BYMONTHDAY=25' },
  { title: 'Pay rent', start: '2026-12-31T00:00', rrule: 'FREQ=MONTHLY;BYMONTHDAY=-1' },
  { title: 'Build the 3D printer (Prusa MK4S kit)' }];
const ownerAddTitles_ = got => [].concat(...((got && got.lists) || []).map(L => (L && Array.isArray(L.items) ? L.items : []))).map(x => String((x && x.title) || '').trim().toLowerCase());
/* pure: the cell with each missing task added to its first list, or null when all four are there. */
function ownerAddPure_(got) {
  const have = ownerAddTitles_(got), add = OWNER_ADD_.filter(x => have.indexOf(x.title.toLowerCase()) === -1);
  if (!add.length) return null;
  const L = ((got && got.lists) || []).find(l => l && Array.isArray(l.items));
  if (!L) throw new Error('the owner\'s todo has no list - nothing changed');
  add.forEach(x => L.items.push(Object.assign({}, x)));
  return got;
}
function proofOwnerAdd_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  const have = ownerAddTitles_(g); return OWNER_ADD_.every(x => have.indexOf(x.title.toLowerCase()) !== -1) ? '' : 'the four new tasks are not all on the owner\'s Docket yet'; }
const ownerAddJob_ = () => Object.assign(ownerTodoJob_(got => ownerAddPure_(got)), { said: l => l.length + ' todo cell given Uni assignment, Pay bills, Pay rent and Build the 3D printer' });
