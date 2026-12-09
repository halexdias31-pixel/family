/* PROFILES SHARED BEFORE ROLES GO (owner, 9 Dec: every account is the same; a profile is a task about a person, seen only by those it is
   shared with). Before family and teaching stop opening a profile, each person's `shared_with` (a comma list of accounts, kinds.json person
   `sheet.owner`) is given everyone who sees it today and needs it: the owner's account (who made every account), the people on the other end
   of each family link (a parent their child, the child their parent), and, for a learner or payer of a lesson, its tutor. Nobody already on
   it is taken off. Each old value kept in backup_profile_share_9dec first; a re-run is "nothing to do". Proven by tools/checks/profile-share.js.
   because: should.safe+persons */
/* pure: { person id: [ids its profile must be shared with] }. people: [{ id, owner, only (an owner held elsewhere, not itself shared) }], links: [{ parent, child, state }], lessons: [{ tutor, learners, payer }]. */
function profileShareWantPure_(people, links, lessons) {
  const out = {}, add = (p, w) => { p = S(p); w = S(w); if (!p || !w || p === w || !out[p]) return; if (out[p].indexOf(w) < 0) out[p].push(w); };
  people.forEach(p => { if (S(p.id) && !p.only) out[S(p.id)] = []; });
  const owners = people.filter(p => p.owner).map(p => S(p.id));
  Object.keys(out).forEach(p => owners.forEach(o => add(p, o)));
  links.filter(l => ['accepted', 'asked'].indexOf(norm(l.state)) >= 0).forEach(l => { add(l.child, l.parent); add(l.parent, l.child); });
  lessons.forEach(ls => [].concat(ls.learners || [], ls.payer || []).forEach(p => add(p, ls.tutor)));
  Object.keys(out).forEach(p => out[p].sort());
  return out;
}
/* pure: the `shared_with` a person's row should hold: what it holds plus what is wanted, in order, nobody taken off. */
const profileShareCellPure_ = (have, want) => { const h = S(have).split(',').map(S).filter(Boolean); (want || []).forEach(w => { if (h.indexOf(w) < 0) h.push(w); }); return h.join(','); };
/* THE OWNER'S ACCOUNT BY ITS ADDRESS ALONE (ownerEmail_): the second run found nobody through isOwner_, whose rank test a tutor row fails. */
/* KIND-AGNOSTIC (9 Dec: the owner's account is a `tutor` row, which isOwner_'s rank test missed in a job): any row on the people store,
   person or tutor alike, whose address is the owner's (ownerEmail_) or whose `role` words name the owner. */
const profileShareIsOwner_ = r => { let e = ''; try { e = norm(ownerEmail_()); } catch (err) { e = ''; }
  return (!!e && norm(S(r && r.email)) === e) || S(r && r.role).split(',').map(norm).indexOf('owner') !== -1; };
function profileShareWant_() {
  /* EVERY ROW ON THE PEOPLE STORE (a tutor row rides on it); a tutor row is asked who it is, but only person rows are shared. */
  const people = readKind_('person').rows.filter(r => S(pidOf_(r))).map(r => ({ id: pidOf_(r), owner: profileShareIsOwner_(r), only: norm(S(r.kind)) === 'tutor' }));
  const links = readKind_('family_link').rows.map(f => ({ parent: parentIdOf_(f), child: childIdOf_(f), state: S(f.state) }));
  let lessons = [];
  try { lessons = allLessons_().map(x => ({ tutor: S(x.ls.tutorId), learners: [].concat(x.ls.learners || [], x.ls.learnerId || []).map(S), payer: S(x.ls.payerId) })); } catch (err) { /* no lessons */ }
  return profileShareWantPure_(people, links, lessons);
}
const profileShareJob_ = () => { const want = profileShareWant_(); return { parts: [
  { tab: TAB.people, from: t => t.rows.filter(r => want[pidOf_(r)] && profileShareCellPure_(r.shared_with, want[pidOf_(r)]) !== S(r.shared_with)),
    to: r => ({ shared_with: profileShareCellPure_(r.shared_with, want[pidOf_(r)]) }) }],
  said: l => l.length + ' profile(s) shared with the owner\'s account, their family links and their lessons\' tutors (each old value kept in the backup first)' }; };
/* PROVEN when every profile is shared with everyone it needs. */
function proofProfileShare_() {
  const want = profileShareWant_();
  const short = readKind_('person').rows.filter(r => want[pidOf_(r)] && profileShareCellPure_(r.shared_with, want[pidOf_(r)]) !== S(r.shared_with)).length;
  return short ? short + ' profile(s) not yet shared with everyone who needs them' : '';
}
