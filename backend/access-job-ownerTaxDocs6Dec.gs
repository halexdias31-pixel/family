/* THE OWNER'S TAX PAPERS, 6 DEC (owner-taxdocs-6dec): one migrate_ job on his todo cell alone, backup first. The Info dump tool idea gains "tax
   (income, costs, statements)" (its first line retitled, any note under it kept); two one-off tax tasks added (HSBC statements, PayPal activity).
   Titles are matched on their first line, trimmed, case and spaces aside; whatever is already in place is left, so a re-run is "nothing to do".
   Proven on a book() by tools/checks/owner-taxdocs.js. because: keeper */
const OWNER_TAXDOCS_OLD_ = 'Tool: Info dump: lecture summariser, uni overview, outside-organisation info and notepad in one';
const OWNER_TAXDOCS_NEW_ = 'Tool: Info dump: lecture summariser, uni overview, outside-organisation info, notepad and tax (income, costs, statements) in one';
const OWNER_TAXDOCS_ADD_ = [
  { title: 'Tax: get HSBC statements: Kinetic (closed, call HSBC) and personal (app/online), Apr 2024 – Apr 2026' },
  { title: 'Tax: download PayPal activity (Apr 2024 – now) and send to Claude' }];
const ownerTaxDocsAll_ = got => [].concat(...((got && got.lists) || []).map(L => (L && Array.isArray(L.items) ? L.items.map(x => ({ L, x })) : [])));
/* pure: the cell changed, or null when already so. */
function ownerTaxDocsPure_(got) {
  const all = ownerTaxDocsAll_(got), H = ownerCarHead_;
  if (!all.length) throw new Error('the owner\'s todo has no list - nothing changed');
  const before = JSON.stringify(got);
  all.filter(a => a.x && H(a.x.title) === H(OWNER_TAXDOCS_OLD_)).forEach(a => {
    const rest = String(a.x.title).replace(/^\s+/, '').split(/\r?\n/).slice(1); a.x.title = [OWNER_TAXDOCS_NEW_].concat(rest).join('\n'); });
  const have = all.map(a => H(a.x && a.x.title));
  OWNER_TAXDOCS_ADD_.filter(x => have.indexOf(H(x.title)) === -1).forEach(x => all[0].L.items.push(Object.assign({}, x)));
  return JSON.stringify(got) === before ? null : got;
}
const ownerTaxDocsDone_ = got => { const h = ownerTaxDocsAll_(got).map(a => ownerCarHead_(a.x && a.x.title));
  return h.indexOf(ownerCarHead_(OWNER_TAXDOCS_OLD_)) === -1 && [OWNER_TAXDOCS_NEW_].concat(OWNER_TAXDOCS_ADD_.map(x => x.title)).every(t => h.indexOf(ownerCarHead_(t)) !== -1); };
function proofOwnerTaxDocs_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return ownerTaxDocsDone_(g) ? '' : 'the owner\'s 6 Dec tax tasks (Info dump with tax, HSBC statements, PayPal activity) are not in place yet'; }
const ownerTaxDocsJob_ = () => Object.assign(ownerTodoJob_(got => ownerTaxDocsPure_(got)), { said: l => l.length + ' todo cell changed (Info dump gains tax; HSBC statements and PayPal activity added)' });
