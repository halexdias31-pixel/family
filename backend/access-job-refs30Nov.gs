
/* THE LEFTOVER COPIES (owner, 30 Nov): a lesson with a place keeps no `venue` (the place's name is worked out when shown); an online place
   named "Online (<learner>)" becomes "Online" with that learner's id; a receipt line whose value is exactly one person's name holds their id
   (`ref: 'people'`); an events-log actor or target that is no one's (or more than one person's) is emptied and noted as unmatched in its
   message, never guessed. A migrate_ job (access-migrate.gs); a re-run does nothing. */
function refsTodo_() {
  const todo = [], people = readKind_('person').rows, isId = v => people.some(p => key(p.person_id) === key(v));
  people.forEach(r => {
    let c = null; try { c = JSON.parse(S(r.lessons)); } catch (e) { c = null; }
    if (!c) return;
    const lessons = Array.isArray(c.lessons) ? c.lessons : [], places = Array.isArray(c.places) ? c.places : [];
    const mine = allLessons_().map(x => x.ls);
    const bad = lessons.some(ls => S(ls.placeId) && S(ls.venue))
      || places.some(p => /^online \(/i.test(S(p.name)) && !S(p.learnerId) && mine.some(ls => S(ls.placeId) === S(p.id)));
    if (bad) todo.push({ lessonsOf: r, was: S(r.lessons) });
  });
  readKind_('receipt').rows.forEach(r => {
    let lines = []; try { lines = JSON.parse(S(r.lines) || '[]'); } catch (e) { return; }
    if (lines.some(l => l && l.ref !== 'people' && typeof l.v === 'string' && personIdOf_(l.v) && !isId(l.v))) todo.push({ receipt: r, was: S(r.lines) });
  });
  readKind_('booking_event').rows.forEach(r => ['actor', 'target'].forEach(f => { if (S(r[f]) && !isId(r[f])) todo.push({ event: r, field: f, was: S(r[f]) }); }));
  return todo;
}
/* a migrate_ job: the lessons cells (through lessonSave_), the receipts' lines, the events' unmatched names. because: should.oneway */
const refs30NovJob_ = () => {
  const todo = () => refsTodo_();
  return { said: l => l.length + ' row(s) of copies made references', parts: [
    { tab: TAB.people, from: () => todo().filter(x => x.lessonsOf).map(x => x.lessonsOf),
      to: r => { const lessonOf = {}; allLessons_().forEach(x => { if (S(x.ls.placeId)) lessonOf[S(x.ls.placeId)] = x.ls; });
        let c = null; try { c = JSON.parse(S(r.lessons)); } catch (e) { return {}; }
        const lessons = (c.lessons || []).map(ls => (S(ls.placeId) && S(ls.venue) ? Object.assign({}, ls, { venue: '' }) : ls));
        const places = (c.places || []).map(p => { const ls = lessonOf[S(p.id)];
          return /^online \(/i.test(S(p.name)) && !S(p.learnerId) && ls ? Object.assign({}, p, { name: 'Online', learnerId: S(ls.learnerId) }) : p; });
        return { lessons: JSON.stringify(Object.assign({}, c, { lessons, places })) }; },
      write: (r, set, t) => { const c = JSON.parse(set.lessons); return lessonSave_(t, r, c.lessons, c.places); } },
    { tab: TAB.receipts, from: () => todo().filter(x => x.receipt).map(x => x.receipt),
      to: r => ({ lines: JSON.stringify(JSON.parse(S(r.lines)).map(l => (l && l.ref !== 'people' && typeof l.v === 'string' && personIdOf_(l.v) ? Object.assign({}, l, { v: personIdOf_(l.v), ref: 'people' }) : l))) }) },
    { tab: TAB.events, from: () => todo().filter(x => x.event).map(x => x.event).filter((r, i, a) => a.indexOf(r) === i),
      to: r => { const o = {}; let m = S(r.message); todo().filter(x => x.event && S(x.event.event_id) === S(r.event_id)).forEach(x => { o[x.field] = ''; m = '[unmatched ' + x.field + ': ' + x.was + '] ' + m; }); // because: persons (the owner reads what the job did; sheet rows count from the header, 1)
        o.message = m; return o; } }] };
};
