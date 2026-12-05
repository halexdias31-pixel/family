/* TWO TASKS ON THE OWNER'S DOCKET (owner, 5 Dec), each its note on the line under the title: "Compile car records", a one-off with no date
   (the shape of owner-tax-5dec's account deletions); and "Prep next week's lessons", 60 minutes, every 8 hours: `every: 1`, one part of his
   day (his cycle `keeper`, three 8-hour parts; kinds.json repeatRule `8h` is the unit `part`), the shape of his other 8-hourly tasks. Added to
   his todo cell only, at the end of its first list; one already there, matched on its title's first line, is left as it is. A migrate_ job, backup first; a re-run is "nothing to do". Proven on a book() by
   tools/checks/owner-car.js. because: keeper */
const OWNER_CAR_ = [
  { title: 'Compile car records\nGather every car record in one place: repairs and parts paid for, garage receipts, MOT, insurance, tax, service history, dates and costs.' },
  { title: 'Prep next week\'s lessons\nFor each lesson next week: what we\'ll cover, questions or papers to set, print anything needed.', every: 1, minutes: 60 }];
const ownerCarHead_ = t => String(t || '').split('\n')[0].trim().toLowerCase();
const ownerCarHeads_ = got => [].concat(...((got && got.lists) || []).map(L => (L && Array.isArray(L.items) ? L.items : []))).map(x => ownerCarHead_(x && x.title));
const ownerCarHas_ = got => { const have = ownerCarHeads_(got); return OWNER_CAR_.every(x => have.indexOf(ownerCarHead_(x.title)) !== -1); };
/* pure: the cell with each missing task added to its first list, or null when both are there. */
function ownerCarPure_(got) {
  const have = ownerCarHeads_(got), add = OWNER_CAR_.filter(x => have.indexOf(ownerCarHead_(x.title)) === -1);
  if (!add.length) return null;
  const L = ((got && got.lists) || []).find(l => l && Array.isArray(l.items));
  if (!L) throw new Error('the owner\'s todo has no list - nothing changed');
  add.forEach(x => L.items.push(Object.assign({}, x)));
  return got;
}
function proofOwnerCar_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return ownerCarHas_(g) ? '' : '"Compile car records" and "Prep next week\'s lessons" are not both on the owner\'s Docket yet'; }
const ownerCarJob_ = () => Object.assign(ownerTodoJob_(got => ownerCarPure_(got)), { said: l => l.length + ' todo cell given "Compile car records" and "Prep next week\'s lessons"' });
