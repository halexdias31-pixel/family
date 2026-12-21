/* SPIRIT, ONE TASK (owner, 21 Dec: "Bible reading should be put into prayers ... change the word prayers so that it encompasses all of it"):
   the eleven prayers, the Bible reading and the Church Fathers reading become one repeating task, Spirit (every 8 hours, its length the sum
   of theirs), whose notes hold each part in order: each prayer's whole title (its name and text exactly), then the Bible reading line and
   its notes, then the Church Fathers line and its notes; the parts then go, named by title (store-docket.gs: no task lost unasked). And
   Clean up (owner, 21 Dec), its own 10-minute task every 8 hours, after Tidy and trash. Waits for docket-restore-21dec (Writings is one of
   the parts). Through the one Docket write; his whole Docket in the backup first. Proof: Spirit once with every part's text in its notes, no
   part left, Clean up once. because: should.safe */
const SPIRIT_PRAYERS_ = ['icon-corner', 'opening-trisagion', 'the-trisagion-hymn', 'prayer-to-the-all-holy-trinity', 'the-lord-s-prayer', 'the-creed',
  'prayer-of-saint-basil-the-great', 'prayer-of-saint-antiochus-to-the-lord-je', 'intercession', 'prayer-to-the-guardian-angel', 'prayer-to-the-all-holy-theotokos'];
const SPIRIT_BIBLE_ = 'reading-bible-year', SPIRIT_FATHERS_ = 'reading-fathers';
const SPIRIT_LINES_ = { bible: 'Bible reading: about a third of a chapter (Bible in a year order)', fathers: 'Church Fathers: one short reading' };
const spiritParts_ = () => SPIRIT_PRAYERS_.concat([SPIRIT_BIBLE_, SPIRIT_FATHERS_]);
function spiritNotes_(by) {
  const nt = x => S(x && x.notes);
  return SPIRIT_PRAYERS_.map(id => S(by[id].title)).concat([SPIRIT_LINES_.bible + '\n' + nt(by[SPIRIT_BIBLE_]), SPIRIT_LINES_.fathers + '\n' + nt(by[SPIRIT_FATHERS_])]).join('\n\n');
}
function spiritCount_(got, title) { return cellTasks_(got).filter(x => x && titleKey_(x.title) === titleKey_(title)).length; }
function spiritLeft_() {
  if (typeof proofDocketRestore_ === 'function' && proofDocketRestore_()) return []; /* the restore first */
  const now = docketRestoreNow_(); if (!now) return [];
  const got = cellOf_(now.todo), ids = cellTasks_(got).map(x => S(x && x.id));
  const parts = spiritParts_().some(id => ids.indexOf(id) >= 0), clean = !spiritCount_(got, 'Clean up');
  return parts || clean ? [{ id: now.pid, person_id: now.pid, todo: now.todo }] : [];
}
function spiritMake_(r) {
  const got = cellOf_(r.todo); if (!got || !Array.isArray(got.lists)) return 'not a Docket';
  const n0 = cellTasks_(got).length, pairs = cellPairs_(got), by = {}, drop = [];
  pairs.forEach(p => { if (p.x && spiritParts_().indexOf(S(p.x.id)) >= 0 && !by[S(p.x.id)]) by[S(p.x.id)] = p.x; });
  const have = spiritParts_().filter(id => by[id]);
  let added = 0;
  if (have.length) {
    if (have.length !== spiritParts_().length) return 'only ' + have.length + ' of ' + spiritParts_().length + ' parts found: nothing changed';
    const first = by[SPIRIT_PRAYERS_[0]], at = pairs.find(p => p.x === first);
    const spirit = { id: 'spirit', title: 'Spirit', made_by: first.made_by, length: spiritParts_().reduce((n, id) => n + (Number(by[id].length) || 0), 0),
      repeat: { every: 8, unit: 'hour' }, people: first.people, notes: spiritNotes_(by) };
    at.L.tasks.splice(at.L.tasks.indexOf(first), 0, spirit); added++;
    spiritParts_().forEach(id => { const x = by[id]; drop.push(titleHead_(x.title)); got.lists.forEach(L => { if (L && Array.isArray(L.tasks)) { const i = L.tasks.indexOf(x); if (i >= 0) L.tasks.splice(i, 1); } }); });
  }
  if (!spiritCount_(got, 'Clean up')) {
    const p = cellPairs_(got).find(q => q.x && titleKey_(q.x.title) === titleKey_('Tidy and trash'));
    const c = { id: 'clean-up', title: 'Clean up', made_by: r.person_id, length: 10, repeat: { every: 8, unit: 'hour' }, people: [r.person_id] };
    if (p) p.L.tasks.splice(p.L.tasks.indexOf(p.x) + 1, 0, c); else got.lists.filter(L => L && Array.isArray(L.tasks)).pop().tasks.push(c);
    added++;
  }
  DOCKET_DROPS_ = drop;
  try { withWriteLock_(() => { docketWrite_(r.person_id, JSON.stringify(got)); }, { block: true }); } finally { DOCKET_DROPS_ = null; }
  const back = cellOf_((docketRestoreNow_() || {}).todo);
  if (!back) return 'the Docket is gone';
  const want = n0 + added - drop.length;
  if (cellTasks_(back).length !== want) return 'count after ' + cellTasks_(back).length + ', want ' + want;
  return proofSpirit_();
}
function proofSpirit_() {
  const now = docketRestoreNow_(); if (!now) return 'no owner Docket';
  const got = cellOf_(now.todo), ts = cellTasks_(got), sp = ts.filter(x => x && S(x.id) === 'spirit');
  if (sp.length !== 1) return sp.length + ' Spirit task(s)';
  const n = S(sp[0].notes), left = ts.filter(x => x && spiritParts_().indexOf(S(x.id)) >= 0).length;
  const missing = [SPIRIT_LINES_.bible, SPIRIT_LINES_.fathers, 'Icon corner', 'Prayer to the All-Holy Theotokos', 'Didache'].filter(s => n.indexOf(s) < 0).length;
  if (left) return left + ' part(s) still a task of their own';
  if (missing) return missing + ' part(s) missing from Spirit';
  return spiritCount_(got, 'Clean up') === 1 ? '' : 'Clean up is not there exactly once';
}
const spiritJob_ = () => ({ parts: [{ tab: 'dockets', read: () => ({ headers: ['person_id', 'todo'], rows: spiritLeft_() }), from: t => t.rows, make: spiritMake_ }],
  said: list => list.length + " owner's Docket: the prayers and readings made one task, Spirit, and Clean up added (his whole Docket in the backup first)" });
