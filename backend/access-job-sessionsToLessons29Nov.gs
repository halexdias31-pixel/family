/* because: word:derive (session rows moved onto lessons, said once, oldest row first) */
/* a migrate_ job: each session row not yet a lesson is backed up whole, then made a lesson by the site's own path; the rows stay. */
const sessionsToLessonsJob_ = () => ({ tab: TAB.items, kinds: ['session'], said: l => l.length + ' lesson(s) from the session rows (the rows kept)',
  from: img => { if (!img.sheet) throw new Error('no items tab'); const moved = {};
    read(TAB.people).rows.forEach(r => lessonsCellOf_(r).forEach(ls => { if (S(ls.fromSession)) moved[S(ls.fromSession)] = true; }));
    return img.rows.filter(r => S(r.kind) === 'session' && S(r.id) !== STORE_MARK).sort((a, b) => a._row - b._row).filter(r => !moved[sessRowData_(r).sid]); }, // because: persons (the keeper reads what the job did; sheet rows count from the header, 1)
  make: r => sessionToLesson_(sessRowData_(r)) });
function sessRowData_(r) { let d = {}; try { d = JSON.parse(S(r.data_1) || '{}'); } catch (e) { d = {}; } const o = {}; Object.keys(d).forEach(k => { o[k] = storeCell_(d[k]); });
  return { d: o, sid: S(o.session_id) || S(r.id) || String(r._row) }; }
/* ONE SESSION ROW AS A LESSON: '' or why not. */
function sessionToLesson_({ d, sid }) {
  const owner = read(TAB.people).rows.find(r => isOwner_(r));
  if (!owner) throw new Error('no owner found');
  const me = findPerson('', S(owner.person_id));
  const no = why => why;
  const learner = findPerson('', S(d.person_id));
  if (!learner) return no('no person ' + S(d.person_id));
  const who = sessLearners_(d, learner), payer = who.payer, more = who.ids.slice(1);
  const days = sessDays_(d.days);
  const a = sessHm_(d.start), b = sessHm_(d.end);
  if (!days.length || !a || !b) return no('its days or times could not be read');
  const minutes = (+b.slice(0, 2) * 60 + +b.slice(3)) - (+a.slice(0, 2) * 60 + +a.slice(3));
  const order = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], base = Date.parse(SESS_LESSONS_FROM + 'T00:00Z');
  let first = '';
  for (let i = 0; i < 7 && !first; i++) { const day = new Date(base + i * 864e5); if (days.indexOf(order[day.getUTCDay()]) >= 0) first = day.toISOString().slice(0, ISO_DAY_LEN); } // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
  const end = d.last_date ? lsDay_(d.last_date) : '';
  /* ITS PLACE, a private record in the owner's lessons cell (as postPlaceSave_ keeps one); an Online one named with its learner, each its own Meet link. */
  const online = /online/i.test(S(d.place)), meet = online ? sessMeet_(d.notes) : '';
  let placeId = '';
  if (S(d.place) || S(d.address)) {
    /* AN ONLINE PLACE is "Online" for one learner (`learnerId`); its shown name is worked out (placeNameOf_). */
    const name = (online ? 'Online' : (S(d.place).trim() || S(d.address).trim())).slice(0, 80);
    const why = withWriteLock_(() => {
      clearCache();
      const t = read(TAB.people), row = t.rows.find(r => S(r.person_id) === S(me.person_id));
      let c = null; try { c = JSON.parse(S(row && row.lessons)); } catch (e) { c = null; }
      const list = c && Array.isArray(c.places) ? c.places : [];
      const was = online ? list.find(p => S(p.learnerId) === who.ids[0] && /^online/i.test(S(p.name))) || null : placeFindPure_(list, '', name);
      const pc = (/[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}/i.exec(S(d.address)) || [''])[0];
      const p = { id: was ? S(was.id) : newId_('PL-'), name, learnerId: online ? who.ids[0] : undefined,
        address: online ? '' : S(d.address).slice(0, 160), postcode: pc.toUpperCase().slice(0, 10), meet };
      placeId = p.id;
      return lessonSave_(t, row, lessonsCellOf_(row), list.filter(x => x !== was).concat([p]));
    }, { wait: 10000, busy: () => 'busy' });
    if (why) return no('its place: ' + why);
  }
  const it = { id: 'L-S-' + sid, fromSession: sid, start: first + 'T' + a, rrule: 'FREQ=WEEKLY;BYDAY=' + days.join(','), rdate: [] };
  const body = { learnerId: who.ids[0], learnerIds: more, payerId: S(payer.person_id), tutorId: S(me.person_id), minutes, end,
    through: S(d.through), placeId, room: S(d.room), subject: S(d.subject), level: S(d.level) };
  clearCache();
  const got = lessonShape_(me, body, it, { standing: true });
  if (got.error) return no(got.error);
  /* THE BOOKING'S PAID TICK (the invoice's, lessonMoneyPure_). */
  if (TRUE_(d.paid)) got.ls.paid = { invoice: lsDay_(new Date()) };
  const saved = lessonKeep_(got);
  if (!saved || !saved.id) { let e = 'not saved'; try { e = JSON.parse(saved.getContent()).error || e; } catch (x) { e = 'not saved'; } return no(e); }
  return '';
}
