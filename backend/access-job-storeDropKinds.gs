/* A migrate_ JOB THAT DELETES STORED ROWS of these kinds (picked by `pick`), each backed up whole and read back first, each kept as a record
   too; no tab deleted. because: should.oneway+should.safe */
const storeDropJob_ = (kinds, pick) => ({ tab: TAB.items, kinds, said: l => l.length + ' row(s) deleted from items',
  from: t => { if (!t.sheet) throw new Error('no items tab'); return t.rows.filter(r => kinds.indexOf(S(r.kind)) !== -1 && (!pick || (S(r.id) !== STORE_MARK && pick(r)))); },
  to: () => null });
