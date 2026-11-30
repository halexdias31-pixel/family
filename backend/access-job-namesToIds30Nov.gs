
/* A NAME IN ONE PLACE (owner, 30 Nov: fixing one spelling took 17 cells): the rows that kept a copy of a person's name beside (or instead of)
   their id keep only the id; the name is worked out when read (personNameOf_). Family links' `child_typed` where the child is linked;
   receipts' old `person_name` (its person_id filled first when the name is exactly one person's); the events log's `actor` and `target`
   when they name exactly one person; session rows' `who` (their person_id says it) and `learners` as ids. A name nobody or two people
   have, and free text anybody typed (notes, messages, a booking's typed children), stay as they are. Backup first; proof after. */
const NAMES_BACKUP = 'backup_names_30nov';
function namesToIdsTodo_() {
  const todo = [], people = read(TAB.people).rows;
  const one = v => { const id = personIdOf_(v); return id && people.some(p => S(p.person_id) === id) ? id : ''; };
  read(TAB.family).rows.forEach(r => { if (S(r.child_id) && S(r.child_typed)) todo.push({ tab: TAB.family, r, field: 'child_typed', to: '' }); });
  read(TAB.receipts).rows.forEach(r => { if (!S(r.person_name)) return;
    const id = S(r.person_id) || one(r.person_name);
    if (!id) return;
    if (!S(r.person_id)) todo.push({ tab: TAB.receipts, r, field: 'person_id', to: id });
    todo.push({ tab: TAB.receipts, r, field: 'person_name', to: '' }); });
  read(TAB.events).rows.forEach(r => ['actor', 'target'].forEach(f => { const v = S(r[f]); if (!v) return;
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
function namesToIds30NovRun_() {
  clearCache();
  const todo = namesToIdsTodo_();
  if (!todo.length) return 'nothing to do';
  const ss = read(TAB.people).sheet.getParent(), bk = ss.getSheetByName(NAMES_BACKUP) || ss.insertSheet(NAMES_BACKUP);
  const rows = [['tab', 'id', 'field', 'was']].concat([].concat(...todo.map(x => x.item
    ? Object.keys(x.set).map(f => ['session', S(x.item.id), f, S(x.d[f])])
    : [[x.tab, S(x.r[Object.keys(x.r).find(k => /_id$/.test(k))] || x.r._row), x.field, S(x.r[x.field])]])));
  const n0 = bk.getLastRow(), at = n0 ? n0 + 1 : 1, put = n0 ? rows.slice(1) : rows;
  bk.getRange(at, 1, put.length, 4).setValues(put);
  const back = bk.getRange(at, 1, put.length, 4).getValues();
  if (!put.every((r, i) => r.every((c, j) => S(back[i][j]) === S(c)))) throw new Error('the backup did not read back - nothing changed');
  withWriteLock_(() => {
    const tabs = {};
    todo.forEach(x => {
      if (x.item) { Object.assign(x.d, x.set); const it = storeImg_(TAB.items, ['session']).sheet; it.getRange(x.item._row, 3).setValue(JSON.stringify(x.d)); return; }
      const t = tabs[x.tab] || (tabs[x.tab] = read(x.tab));
      setCell(t, x.r, x.field, x.to);
    });
  }, { block: true, wait: 30000 });
  POST_WROTE = true;
  clearCache();
  return todo.length + ' name copies replaced by ids or emptied (each old value in ' + NAMES_BACKUP + ')';
}
function proofNamesToIds_() { const n = namesToIdsTodo_().length; return n ? n + ' name copies left' : ''; }
