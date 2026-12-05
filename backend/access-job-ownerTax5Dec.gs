/* TWO SELF ASSESSMENT TASKS ON THE OWNER'S DOCKET (owner, 5 Dec): "Self Assessment: file 2025/26 tax return and pay (HMRC online)" due
   2027-01-31 23:59, and "Self Assessment: gather 2025/26 income and costs (Apr 2025–Apr 2026)" with no date. Added to his todo cell only;
   a task already there, matched on its title's first line, is left as it is; a migrate_ job, backup first; a re-run is "nothing to do".
   Proven on a book() by tools/checks/owner-tax.js. because: keeper+word:time */
const OWNER_TAX_ = [
  { title: 'Self Assessment: file 2025/26 tax return and pay (HMRC online)', date: '2027-01-31', time: '23:59' },
  { title: 'Self Assessment: gather 2025/26 income and costs (Apr 2025–Apr 2026)' }];
const ownerTaxHead_ = t => String(t || '').split('\n')[0].trim().toLowerCase();
const ownerTaxHeads_ = got => [].concat(...((got && got.lists) || []).map(L => (L && Array.isArray(L.items) ? L.items : []))).map(x => ownerTaxHead_(x && x.title));
/* pure: the cell with each missing task added to its first list, or null when both are there. */
function ownerTaxPure_(got) {
  const have = ownerTaxHeads_(got), add = OWNER_TAX_.filter(x => have.indexOf(ownerTaxHead_(x.title)) === -1);
  if (!add.length) return null;
  const L = ((got && got.lists) || []).find(l => l && Array.isArray(l.items));
  if (!L) throw new Error('the owner\'s todo has no list - nothing changed');
  add.forEach(x => L.items.push(Object.assign({}, x)));
  return got;
}
function proofOwnerTax_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  const have = ownerTaxHeads_(g); return OWNER_TAX_.every(x => have.indexOf(ownerTaxHead_(x.title)) !== -1) ? '' : 'the two Self Assessment tasks are not both on the owner\'s Docket yet'; }
const ownerTaxJob_ = () => Object.assign(ownerTodoJob_(got => ownerTaxPure_(got)), { said: l => l.length + ' todo cell given the two Self Assessment tasks' });
