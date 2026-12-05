/* ONE ONE-OFF ON THE OWNER'S DOCKET (owner, 5 Dec): "Compile car records", its note on the line under the title ("Gather every car record in
   one place: repairs and parts paid for, garage receipts, MOT, insurance, tax, service history, dates and costs."), no date: the same shape as
   the other one-offs (owner-tax-5dec's account deletions). Added to his todo cell only, at the end of its first list; already there, matched on
   its title's first line, it is left as it is. A migrate_ job, backup first; a re-run is "nothing to do". Proven on a book() by
   tools/checks/owner-car.js. because: keeper */
const OWNER_CAR_ = { title: 'Compile car records\nGather every car record in one place: repairs and parts paid for, garage receipts, MOT, insurance, tax, service history, dates and costs.' };
const ownerCarHead_ = t => String(t || '').split('\n')[0].trim().toLowerCase();
const ownerCarHas_ = got => [].concat(...((got && got.lists) || []).map(L => (L && Array.isArray(L.items) ? L.items : []))).some(x => ownerCarHead_(x && x.title) === ownerCarHead_(OWNER_CAR_.title));
/* pure: the cell with the task added to its first list, or null when it is there. */
function ownerCarPure_(got) {
  if (ownerCarHas_(got)) return null;
  const L = ((got && got.lists) || []).find(l => l && Array.isArray(l.items));
  if (!L) throw new Error('the owner\'s todo has no list - nothing changed');
  L.items.push(Object.assign({}, OWNER_CAR_));
  return got;
}
function proofOwnerCar_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return ownerCarHas_(g) ? '' : '"Compile car records" is not on the owner\'s Docket yet'; }
const ownerCarJob_ = () => Object.assign(ownerTodoJob_(got => ownerCarPure_(got)), { said: l => l.length + ' todo cell given "Compile car records"' });
