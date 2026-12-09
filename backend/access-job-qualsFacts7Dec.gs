/* QUALIFICATIONS AS FACTS ON THE PERSON (owner-approved SSOT merge, 7 Dec; docs/derive.md): each qualifications row becomes a facts row
   { who: its person, what: "qualification", value: its columns as JSON }, in each person's order, then the old row is cut. A person who
   already has qualification facts (saved since the switch) keeps them and only their old rows are cut. Each person's list (core.gs qualsList_,
   which the form, the tutor card and teachesOf_ read) must be the same after, or the job stops with nothing changed. Backup first; a re-run is
   "nothing to do". Proven on a book() by tools/checks/quals-facts.js. because: should.once+should.safe */
function qualsFactsJob_() {
  const old = readKind_('qualification'), had = {};
  readKind_('fact').rows.forEach(x => { if (qualFactIs_(x.what)) had[S(x.who).trim()] = 1; });
  const pids = [...new Set(old.rows.map(x => S(x.person_id)).filter(Boolean))];
  const facts = {}; pids.filter(p => !had[p]).forEach(p => { facts[p] = qualFactRows_(p, old.rows.filter(x => S(x.person_id) === p)); });
  const at = {}, next = p => facts[p][(at[p] = (at[p] || 0) + 1) - 1]; /* each person's facts in their rows' order, as migrate_ makes them */
  /* THE SAME LIST, checked before anything is written. */
  pids.filter(p => !had[p]).forEach(p => { const rows = old.rows.filter(x => S(x.person_id) === p);
    if (JSON.stringify(qualsShape_(rows)) !== JSON.stringify(qualsShape_(facts[p].map(f => JSON.parse(f.value))))) throw new Error('a person\'s qualifications would read differently - nothing changed'); });
  return { parts: [
    { tab: TAB.qualifications, from: t => t.rows.filter(x => S(x.person_id) && !had[S(x.person_id)]), make: x => { addRow(readKind_('fact'), next(S(x.person_id))); clearCache(); return ''; } },
    { tab: TAB.qualifications, from: t => t.rows.filter(x => S(x.person_id)), to: () => null }],
    said: l => pids.length + ' person(s)\' qualifications now facts on the person (' + l.length + ' change(s))' };
}
function proofQualsFacts_() { const n = readKind_('qualification').rows.filter(x => S(x.person_id)).length; return n ? n + ' qualifications row(s) still on the old tab' : ''; }
