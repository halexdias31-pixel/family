/* THE OWNER'S DATABASE-PROVIDER ONE-OFF, 6 DEC (owner-dbprovider-6dec): one migrate_ job on his todo cell alone, backup first. One one-off task
   added to his Docket only if missing: titles matched on their first line, trimmed, case and spaces aside, so a re-run is "nothing to do".
   Proven on a book() by tools/checks/owner-dbprovider.js. because: keeper */
const OWNER_DBPROVIDER_ADD_ = [
  { title: 'Site: switch database provider (Google Sheets → e.g. Cloudflare D1), after the refactor' }
];
/* pure: the cell changed, or null when already so. */
function ownerDbProviderPure_(got) {
  const all = ownerTaxDocsAll_(got), H = ownerCarHead_;
  if (!all.length) throw new Error('the owner\'s todo has no list - nothing changed');
  const have = {}; all.forEach(a => { have[H(a.x && a.x.title)] = true; });
  const add = OWNER_DBPROVIDER_ADD_.filter(t => !have[H(t.title)]);
  if (!add.length) return null;
  add.forEach(t => all[0].L.items.push(Object.assign({}, t)));
  return got;
}
const ownerDbProviderDone_ = got => { const all = ownerTaxDocsAll_(got), H = ownerCarHead_;
  return OWNER_DBPROVIDER_ADD_.every(t => all.some(a => H(a.x && a.x.title) === H(t.title))); };
function proofOwnerDbProvider_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return ownerDbProviderDone_(g) ? '' : 'the owner\'s database-provider one-off (6 Dec) is not on his Docket yet'; }
const ownerDbProviderJob_ = () => Object.assign(ownerTodoJob_(got => ownerDbProviderPure_(got)), { said: l => l.length + ' todo cell changed (the database-provider one-off added)' });
