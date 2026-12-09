/* `runs` -> `lasts` AND `time` -> `at` FOR EVERYONE (refactor 3c/3d, 7 Dec): lasts-7dec and at-7dec moved the owner's Docket only; these do
   every other person's, with the same pure edits (lastsPure_, atPure_), so 3j can drop the readers' fallbacks (lasts_, atOf_). Each person's
   row is backed up whole first; a cell that is not a Docket is left; a re-run is "nothing to do". Proven on a book() by
   tools/checks/fields-all.js. because: should.once+should.safe */
const fieldsAllCell_ = r => { try { const g = JSON.parse(S(r.todo)); return g && typeof g === 'object' && Array.isArray(g.lists) ? g : null; } catch (e) { return null; } };
function fieldsAllJob_(pure) {
  return { tab: TAB.people, from: t => t.rows.filter(r => S(r.person_id) && (g => g && pure(JSON.parse(JSON.stringify(g))))(fieldsAllCell_(r))),
    to: r => ({ todo: JSON.stringify(pure(fieldsAllCell_(r))) }), said: l => l.length + " person(s)' Docket changed" };
}
const fieldsAllLeft_ = f => readKind_('person').rows.filter(r => { const g = fieldsAllCell_(r); return g && [].concat(...g.lists.map(L => (L && Array.isArray(L.items) ? L.items : []))).some(x => x && typeof x === 'object' && f in x); }).length;
function proofLastsAll_() { const n = fieldsAllLeft_('runs'); return n ? n + ' person(s) still hold `runs`' : ''; }
function proofAtAll_() { const n = fieldsAllLeft_('time'); return n ? n + ' person(s) still hold `time`' : ''; }
