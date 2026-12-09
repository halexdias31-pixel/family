
/* EACH ONE-OFF JOB'S PROOF (owner, 30 Nov): what its result must look like, read from the Ledger after it runs; '' when it holds, else
   what is wrong. The runner (setup.gs autoMigrate_) marks a job done only when its proof holds. */
function proofSessionLessons_() { const b = sessionWrong_(); return Object.keys(b).map(k => k + ': ' + b[k]).join('; '); }
/* EACH SESSION ROW'S LESSON AS IT MUST BE: on its learner's record, the weekdays its `days` names, the learners it names (a parent paying for
   named children is not a learner), and an online one's Meet link from its notes. { sid: what is wrong }. */
/* because: word:derive (a check the code runs by itself) */
function sessionWrong_() {
  const img = storeImg_(TAB.items, ['session']), people = readKind_('person').rows, bad = {};
  img.rows.filter(r => S(r.kind) === 'session').forEach(r => {
    let d = {}; try { d = JSON.parse(S(r.data_1) || '{}'); } catch (e) { d = {}; }
    const sid = S(d.session_id) || S(r.id), want = sessDays_(d.days).join(',');
    if (!sid || !want) return;
    const person = people.find(p => S(p.person_id) === S(d.person_id));
    if (!person) { bad[sid] = 'no person ' + S(d.person_id); return; }
    const who = sessLearners_(d, person);
    const holder = people.find(p => S(p.person_id) === who.ids[0]);
    const ls = holder && lessonsCellOf_(holder).find(x => S(x.fromSession) === sid);
    if (!ls) { bad[sid] = 'no lesson on its learner'; return; }
    const by = (/BYDAY=([A-Z,]+)/.exec(S(ls.rrule)) || ['', ''])[1], sort = v => v.slice().sort().join(',');
    if (sort(by.split(',')) !== sort(want.split(','))) bad[sid] = 'days ' + by + ', its row says ' + want;
    else if (sort((ls.learners || []).map(S)) !== sort(who.ids)) bad[sid] = 'learners ' + (ls.learners || []).join(',') + ', its row says ' + who.ids.join(',');
    else if (/online/i.test(S(d.place)) && sessMeet_(d.notes) && !S(ls.meet)) bad[sid] = 'no Meet link (its notes have one)';
  });
  return bad;
}
function proofNoAvailability_() {
  const t = readKind_('person');
  if (t.headers.indexOf('availability') !== -1) return 'the people headers still name availability';
  const n = t.rows.filter(r => Object.prototype.hasOwnProperty.call(r, 'availability')).length;
  return n ? n + ' person record(s) still have availability' : '';
}
function proofPlaceLead_() {
  const n = readKind_('person').rows.filter(r => /"lead"\s*:/.test(S(r.lessons)) || /"lead"\s*:/.test(S(r.todo))).length;
  return n ? n + ' person record(s) still hold a typed lead' : '';
}
function proofVenuePhotos_() {
  const outside = u => /^https?:\/\//i.test(u) && !/(?:drive|docs)\.google\.com|googleusercontent\.com/i.test(u);
  const n = (placesTab_().rows || []).filter(r => outside(S(r.photo))).length;
  return n ? n + ' venue photo(s) still point at an outside site' : '';
}
/* every PIN hashed, but a number cell of four or more digits, which hashes at its owner's sign-in (hashPins_) */
function proofPinsHashed_() {
  const n = readKind_('person').rows.filter(r => S(r.pin) && !authPinHashed_(r.pin) && !(typeof r.pin === 'number' && String(r.pin).length >= 4)).length;
  return n ? n + ' PIN(s) still plain' : '';
}
