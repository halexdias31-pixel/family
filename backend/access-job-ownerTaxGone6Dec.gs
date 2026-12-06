/* THE OWNER'S TAX ONE-OFFS GONE, 6 DEC (owner-taxgone-6dec): one migrate_ job on his todo cell alone, backup first. Three one-off tax tasks
   (Monzo statement, HSBC statements, PayPal activity) deleted from his Docket wherever they are: titles matched on their first line, trimmed,
   case and spaces aside, so a re-run is "nothing to do". Proven on a book() by tools/checks/owner-taxgone.js. because: owner */
const OWNER_TAXGONE_ = [
  'Tax: send Claude personal Monzo statement (6 Apr 2025 – 5 Apr 2026, and to date)',
  'Tax: get HSBC statements: Kinetic (closed, call HSBC) and personal (app/online), Apr 2024 – Apr 2026',
  'Tax: download PayPal activity (Apr 2024 – now) and send to Claude'];
const ownerTaxGoes_ = x => OWNER_TAXGONE_.some(t => ownerCarHead_(t) === ownerCarHead_(x && x.title));
/* pure: the cell changed, or null when already so. */
function ownerTaxGonePure_(got) {
  const all = ownerTaxDocsAll_(got);
  if (!all.length) throw new Error('the owner\'s todo has no list - nothing changed');
  const go = all.filter(a => ownerTaxGoes_(a.x));
  if (!go.length) return null;
  go.forEach(a => a.L.items.splice(a.L.items.indexOf(a.x), 1));
  return got;
}
const ownerTaxGoneDone_ = got => { const all = ownerTaxDocsAll_(got); return all.length > 0 && !all.some(a => ownerTaxGoes_(a.x)); };
function proofOwnerTaxGone_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return ownerTaxGoneDone_(g) ? '' : 'the owner\'s three tax one-offs (Monzo, HSBC, PayPal) are still on his Docket'; }
const ownerTaxGoneJob_ = () => Object.assign(ownerTodoJob_(got => ownerTaxGonePure_(got)), { said: l => l.length + ' todo cell changed (the Monzo, HSBC and PayPal tax one-offs deleted)' });
