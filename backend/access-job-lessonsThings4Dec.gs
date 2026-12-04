/* LESSONS, PLACES AND AGREEMENTS MOVED INTO THINGS (owner, 4 Dec; store-lessons.gs). The old place, each person's `lessons` cell
   ({ v, lessons, places, routes }), is read here only: by this move and by the older jobs that once rewrote it. Each lesson in a cell becomes
   a lesson thing (and its agreement thing), each kept place a place thing whose set is the person who kept it; a things row already the
   same is left, a missing one added, a different one (the cell changed before the switch) set again, the old row in the backup tab first.
   Proven when every cell's lesson and place reads back from things the same; only then are they read there, and from
   then the move finds nothing to do. No cell is changed or deleted. because: site.holds+should.safe */
function lessonsCellAll_(r) { let c = null; try { c = JSON.parse(S(r && r.lessons)); } catch (e) { c = null; } return c && typeof c === 'object' ? c : {}; }
function lessonsCellOf_(r) { const c = lessonsCellAll_(r); return Array.isArray(c.lessons) ? c.lessons : []; }
/* THE OLD CELL'S ONE WRITE, until the switch (and for the older jobs). */
function lessonSave_(t, row, list, places, routes) {
  let had = null; try { had = JSON.parse(S(row && row.lessons)); } catch (e) { had = null; }
  /* A PLACE'S OLD TYPED `lead` IS DROPPED (owner, 29 Nov: worked out, never typed); the cached route minutes (`routes`) are kept. */
  const keep = (places || (had && Array.isArray(had.places) ? had.places : [])).map(p => { const o = Object.assign({}, p); delete o.lead; return o; });
  const way = routes || (had && had.routes && typeof had.routes === 'object' ? had.routes : null);
  const cell = JSON.stringify(Object.assign({ v: 1, lessons: list }, keep.length ? { places: keep } : {}, way && Object.keys(way).length ? { routes: way } : {}));
  if (cell.length > LESSONS_CELL_MAX) return 'That would be more lessons than one account holds.';
  /* THE STORING PART is the one store step (items.gs itemPut_, kinds.json cells.lessons). */
  return itemPut_('lessons', row, { lessons: cell });
}
/* EVERY THINGS ROW THE CELLS SAY, first copy of an id winning: [{ c (cells), was (the lesson or place), of }]. */
function lessonsWanted_() {
  const out = [], seen = {};
  read(TAB.people).rows.forEach(r => {
    const c = lessonsCellAll_(r);
    (Array.isArray(c.lessons) ? c.lessons : []).forEach(ls => lessonThingsPure_(ls, lessonSetOf_(ls)).forEach(x => { const k = x.kind + ':' + x.id; if (!seen[k]) { seen[k] = 1; out.push({ c: x, was: ls }); } }));
    (Array.isArray(c.places) ? c.places : []).forEach(p => { const x = placeThingPure_(p, r.person_id), k = 'place:' + x.id; if (!seen[k]) { seen[k] = 1; out.push({ c: x, was: p }); } });
  });
  return out;
}
const LESSONS_CELLS_ = () => THINGS_COLS.slice(2); // because: site.holds (a thing's parts after its id and kind)
const lessonsHeld_ = (t, c) => t.rows.find(r => S(r.kind) === c.kind && S(r.id) === c.id);
/* '' when every cell's lesson, agreement and place reads back from things the same; else what differs. */
function proofLessonsThings_() {
  clearCache();
  const img = storeImg_(TAB.things, LESSON_KINDS), bad = [];
  const ag = {}; img.rows.filter(r => S(r.kind) === 'agreement').forEach(a => { ag[S(a.id)] = a; });
  read(TAB.people).rows.forEach(r => {
    const c = lessonsCellAll_(r);
    (Array.isArray(c.lessons) ? c.lessons : []).forEach(ls => { const h = lessonsHeld_(img, { kind: 'lesson', id: S(ls.id) });
      if (!h || !sameDeepPure_(lessonJoinPure_(h, ag[agreementIdOf_(ls.id)] || null), ls)) bad.push('lesson ' + S(ls.id)); }); // because: should.safe (the proof's words the keeper reads)
    (Array.isArray(c.places) ? c.places : []).forEach(p => { const h = lessonsHeld_(img, { kind: 'place', id: S(p.id) }), o = Object.assign({}, p); delete o.lead;
      if (!h || !sameDeepPure_(placeJoinPure_(h), o)) bad.push('place ' + S(p.id)); }); // because: should.safe (the proof's words the keeper reads)
  });
  return bad.length ? bad.length + ' not the same in things: ' + bad.slice(0, 5).join(', ') : ''; // because: should.safe+persons (the keeper reads a few at once)
}
const LESSONS_BUF_ = [];
const lessonsThingsJob_ = () => {
  /* PROVEN, NOTHING MORE TO DO: things is where they are read and written now, the cells stale. */
  let moved = true; try { moved = !!PropertiesService.getScriptProperties().getProperty('PROVEN_lessons-things-4dec'); } catch (e) { moved = true; }
  const want = moved ? [] : lessonsWanted_();
  return { parts: [
    { tab: TAB.things, kinds: LESSON_KINDS, from: t => want.filter(w => !lessonsHeld_(t, w.c)).map(w => Object.assign({}, w.c)),
      make: r => { LESSONS_BUF_.push(r); return ''; } },
    { tab: TAB.things, kinds: LESSON_KINDS, from: t => want.map(w => ({ w, h: lessonsHeld_(t, w.c) })).filter(x => x.h && LESSONS_CELLS_().some(k => S(x.h[k]) !== S(x.w.c[k]))).map(x => x.h),
      to: row => { const w = want.find(x => x.c.kind === S(row.kind) && x.c.id === S(row.id)); const o = {}; LESSONS_CELLS_().forEach(k => { o[k] = w.c[k]; }); return o; } }],
    said: l => { const rows = LESSONS_BUF_.splice(0);
      if (rows.length) { const sh = thingsSheet_(), H = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim());
        sh.getRange(sh.getLastRow() + 1, 1, rows.length, H.length).setNumberFormat('@').setValues(rows.map(r => H.map(h => (r[h] === undefined ? '' : r[h]))));
        POST_WROTE = true; clearCache(); }
      return rows.length + ' lesson, agreement and place thing(s) added, ' + (l.length - rows.length) + ' set again (every lessons cell kept)'; } };
};
