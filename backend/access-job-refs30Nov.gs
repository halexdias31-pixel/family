
/* THE LEFTOVER COPIES (owner, 30 Nov): a lesson with a place keeps no `venue` (the place's name is worked out when shown); an online place
   named "Online (<learner>)" becomes "Online" with that learner's id; a receipt line whose value is exactly one person's name holds their id
   (`ref: 'people'`); an events-log actor or target that is no one's (or more than one person's) is emptied and noted as unmatched in its
   message, never guessed. Backup first; proof after; the backup goes 30 days after it is proven (backupsExpire_) and a re-run does nothing. */
const REFS_BACKUP = 'backup_refs_30nov';
function refsTodo_() {
  const todo = [], people = read(TAB.people).rows, isId = v => people.some(p => key(p.person_id) === key(v));
  people.forEach(r => {
    let c = null; try { c = JSON.parse(S(r.lessons)); } catch (e) { c = null; }
    if (!c) return;
    const lessons = Array.isArray(c.lessons) ? c.lessons : [], places = Array.isArray(c.places) ? c.places : [];
    const mine = allLessons_().map(x => x.ls);
    const bad = lessons.some(ls => S(ls.placeId) && S(ls.venue))
      || places.some(p => /^online \(/i.test(S(p.name)) && !S(p.learnerId) && mine.some(ls => S(ls.placeId) === S(p.id)));
    if (bad) todo.push({ lessonsOf: r, was: S(r.lessons) });
  });
  read(TAB.receipts).rows.forEach(r => {
    let lines = []; try { lines = JSON.parse(S(r.lines) || '[]'); } catch (e) { return; }
    if (lines.some(l => l && l.ref !== 'people' && typeof l.v === 'string' && personIdOf_(l.v) && !isId(l.v))) todo.push({ receipt: r, was: S(r.lines) });
  });
  read(TAB.events).rows.forEach(r => ['actor', 'target'].forEach(f => { if (S(r[f]) && !isId(r[f])) todo.push({ event: r, field: f, was: S(r[f]) }); }));
  return todo;
}
function refs30NovRun_() {
  clearCache();
  const todo = refsTodo_();
  if (!todo.length) return 'nothing to do';
  const ss = read(TAB.people).sheet.getParent(), bk = ss.getSheetByName(REFS_BACKUP) || ss.insertSheet(REFS_BACKUP);
  const rows = todo.map(x => x.lessonsOf ? ['lessons', S(x.lessonsOf.person_id), 'lessons', x.was] : x.receipt ? ['receipts', S(x.receipt.receipt_id), 'lines', x.was]
    : ['events', S(x.event.event_id), x.field, x.was]);
  const n0 = bk.getLastRow(), at = n0 ? n0 + 1 : 1, put = n0 ? rows : [['tab', 'id', 'field', 'was']].concat(rows);
  bk.getRange(at, 1, put.length, 4).setValues(put);
  const back = bk.getRange(at, 1, put.length, 4).getValues();
  if (!put.every((r, i) => r.every((c, j) => S(back[i][j]) === S(c)))) throw new Error('the backup did not read back - nothing changed');
  const lessonOf = {}; allLessons_().forEach(x => { if (S(x.ls.placeId)) lessonOf[S(x.ls.placeId)] = x.ls; });
  withWriteLock_(() => {
    clearCache();
    const tp = read(TAB.people), tr = read(TAB.receipts), te = read(TAB.events);
    todo.forEach(x => {
      if (x.lessonsOf) {
        const row = tp.rows.find(r => S(r.person_id) === S(x.lessonsOf.person_id)); let c = null; try { c = JSON.parse(S(row.lessons)); } catch (e) { return; }
        const lessons = (c.lessons || []).map(ls => (S(ls.placeId) && S(ls.venue) ? Object.assign({}, ls, { venue: '' }) : ls));
        const places = (c.places || []).map(p => { const ls = lessonOf[S(p.id)];
          return /^online \(/i.test(S(p.name)) && !S(p.learnerId) && ls ? Object.assign({}, p, { name: 'Online', learnerId: S(ls.learnerId) }) : p; });
        const why = lessonSave_(tp, row, lessons, places); if (why) throw new Error(why);
      } else if (x.receipt) {
        const lines = JSON.parse(x.was).map(l => (l && l.ref !== 'people' && typeof l.v === 'string' && personIdOf_(l.v) ? Object.assign({}, l, { v: personIdOf_(l.v), ref: 'people' }) : l));
        setCell(tr, tr.rows.find(r => S(r.receipt_id) === S(x.receipt.receipt_id)), 'lines', JSON.stringify(lines));
      } else {
        const r = te.rows.find(y => S(y.event_id) === S(x.event.event_id));
        setCells(te, r, { [x.field]: '', message: '[unmatched ' + x.field + ': ' + x.was + '] ' + S(r.message) });
        r.message = '[unmatched ' + x.field + ': ' + x.was + '] ' + S(r.message);
      }
    });
  }, { block: true, wait: 30000 });
  POST_WROTE = true;
  clearCache();
  return todo.length + ' copies made references (each old value in ' + REFS_BACKUP + ')';
}
