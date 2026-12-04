/* A migrate_ JOB THAT DELETES STORED ROWS of these kinds (picked by `pick`), each backed up whole and read back first, each kept as a record
   too; no tab deleted. */
const storeDropJob_ = (kinds, pick) => ({ tab: TAB.items, kinds, said: l => l.length + ' row(s) deleted from items',
  from: t => { if (!t.sheet) throw new Error('no items tab'); return t.rows.filter(r => kinds.indexOf(S(r.kind)) !== -1 && (!pick || (S(r.id) !== STORE_MARK && pick(r)))); }, // because: persons (the keeper reads what the job did; sheet rows count from the header, 1)
  to: () => null });
