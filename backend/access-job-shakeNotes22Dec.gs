/* SHAKE MEASURE, 22 DEC (shake-notes-22dec; owner, 22 Dec: "2 liters of milk divided by 3 and 180 grams of powder divided by 3"): the
   owner's repeating shake task (every 8 hours) gets its notes set to the new measure, through the one Docket write (store-docket.gs
   docketWrite_, by position); every other detail and every task's place kept. Proof: the shake task's notes read the new measure.
   because: should.once+should.safe */
const SHAKE_NOTES_ = 'Each shake (3 a day, every 8 hours): a third of a 2-litre bottle of whole milk (about 670 ml), a third of 180 g of powder (60 g; about the 130 line on the shaker), about 11 g peanut butter (a third of 32 g) and 13 to 33 g oats (a third of 40 to 100 g).\nA day: 2 L whole milk, 180 g powder, 32 g peanut butter, 40 to 100 g oats.';
const shakeIs_ = it => !!it && typeof it === 'object' && (S(it.id) === 'food-shake' || /shake/i.test(S(it.title)));
function shakePure_(it) { if (!shakeIs_(it) || S(it.notes) === SHAKE_NOTES_) return it; const o = Object.assign({}, it); o.notes = SHAKE_NOTES_; return o; }
function shakeLeft_() {
  const all = docketAll_(docketImg_());
  return Object.keys(all).filter(pid => all[pid].head && all[pid].rows.some(x => { const t = docketTaskOf_(x.d); return shakeIs_(t) && S(t.notes) !== SHAKE_NOTES_; }))
    .map(pid => ({ id: pid, person_id: pid, todo: docketCellOf_(all[pid].head.d, all[pid].rows.map(x => x.d)) }));
}
function shakeMake_(r) {
  const was = cellOf_(r.todo); if (!was || !Array.isArray(was.lists)) return 'not a Docket';
  const want = JSON.parse(JSON.stringify(was));
  want.lists.forEach(L => { if (L && Array.isArray(L.tasks)) L.tasks = L.tasks.map(shakePure_); });
  withWriteLock_(() => { docketWrite_(r.person_id, JSON.stringify(want)); }, { block: true });
  clearCache();
  const b = docketAll_(docketImg_())[r.person_id];
  if (!b || !b.head) return 'the Docket is gone';
  const after = cellOf_(docketCellOf_(b.head.d, b.rows.map(x => x.d)));
  return after && docketSameCell_(JSON.stringify(after), JSON.stringify(want)) ? '' : 'the Docket did not read the same after';
}
function proofShakeNotes_() { clearCache(); const n = shakeLeft_().length; return n ? n + ' Docket(s) still hold the old shake notes' : ''; }
const shakeNotesJob_ = () => ({ parts: [{ tab: 'dockets', read: () => ({ headers: ['person_id', 'todo'], rows: shakeLeft_() }), from: t => t.rows, make: shakeMake_ }],
  said: list => list.length + ' Docket(s): the shake task notes set to the new measure (2 L milk and 180 g powder a day, split in three); every task kept (backup first)' });
