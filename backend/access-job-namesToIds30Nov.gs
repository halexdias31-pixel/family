
/* A NAME IN ONE PLACE (owner, 30 Nov: fixing one spelling took 17 cells): the rows that kept a copy of a person's name beside (or instead of)
   their id keep only the id; the name is worked out when read (personNameOf_). Family links' `child_typed` where the child is linked;
   receipts' old `person_name` (its person_id filled first when the name is exactly one person's); the events log's `actor` and `target`
   when they name exactly one person; session rows' `who` (their person_id says it) and `learners` as ids. A name nobody or two people
   have, and free text anybody typed (notes, messages, a booking's typed children), stay as they are. Backup first; proof after. */
function namesToIdsTodo_() {
  const todo = [], people = readKind_('person').rows;
  const one = v => { const id = personIdOf_(v); return id && people.some(p => S(p.person_id) === id) ? id : ''; };
  readKind_('family_link').rows.forEach(r => { if (S(r.child_id) && S(r.child_typed)) todo.push({ tab: TAB.family, r, field: 'child_typed', to: '' }); });
  readKind_('receipt').rows.forEach(r => { if (!S(r.person_name)) return;
    const id = S(r.person_id) || one(r.person_name);
    if (!id) return;
    if (!S(r.person_id)) todo.push({ tab: TAB.receipts, r, field: 'person_id', to: id });
    todo.push({ tab: TAB.receipts, r, field: 'person_name', to: '' }); });
  readKind_('booking_event').rows.forEach(r => ['actor', 'target'].forEach(f => { const v = S(r[f]); if (!v) return;
    const id = one(v); if (id && id !== v) todo.push({ tab: TAB.events, r, field: f, to: id }); }));
  storeImg_(TAB.items, ['session']).rows.filter(r => S(r.kind) === 'session').forEach(r => {
    let d = {}; try { d = JSON.parse(S(r.data_1) || '{}'); } catch (e) { return; }
    const person = people.find(p => S(p.person_id) === S(d.person_id));
    if (!person) return;
    const ids = S(d.learners) ? sessLearners_(d, person).ids : [];
    const want = S(d.learners) ? ids.join(', ') : '';
    if (S(d.who) || S(d.learners) !== want) todo.push({ item: r, d, set: { who: '', learners: want } });
  });
  return todo;
}
/* a migrate_ job: each tab's copies as their own part; a session row's fields live in its stored JSON cell. because: should.oneway */
const namesToIdsJob_ = () => {
  const todo = () => namesToIdsTodo_(), of = tab => () => todo().filter(x => x.tab === tab), set = tab => r => { const o = {}; of(tab)().filter(x => x.r === r || S(x.r._row) === S(r._row)).forEach(x => { o[x.field] = x.to; }); return o; };
  const rows = tab => () => of(tab)().map(x => x.r).filter((r, i, a) => a.indexOf(r) === i);
  return { said: l => l.length + ' row(s) with name copies replaced by ids or emptied', parts: [TAB.family, TAB.receipts, TAB.events].map(tab => ({ tab, from: rows(tab), to: set(tab) })).concat([ // because: persons (the owner reads what the job did; sheet rows count from the header, 1)
    { tab: TAB.items, kinds: ['session'], from: () => todo().filter(x => x.item).map(x => Object.assign(x.item, { _d: x.d, who: S(x.d.who), learners: S(x.d.learners) })),
      to: r => { const x = todo().find(y => y.item && S(y.item.id) === S(r.id)); return x ? x.set : {}; },
      write: (r, set) => { Object.assign(r._d, set); tabPut_(storeImg_(TAB.items, ['session']).sheet, r._row, 3, [[JSON.stringify(r._d)]]); return ''; } }]) }; // because: persons (the owner reads what the job did; sheet rows count from the header, 1)
};
function proofNamesToIds_() { const n = namesToIdsTodo_().length; return n ? n + ' name copies left' : ''; }
