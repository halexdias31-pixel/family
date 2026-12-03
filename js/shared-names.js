/* @family. — js/shared-names.js NAMES AND LEVEL ORDER: a piece of the code both sides run (js/shared.js says how; backend/files.json takes js/shared*.js by the glob). because: should (least work: time spent on work that helps nobody is taken from what should asks) */
/* ---------- from js/data.js ---------- */
/* ---------- A NAME PRINTED ABOVE ITS OWN HANDLE DOES NOT SAY THE HANDLE TOO § */
function nameBesideHandle_(name, handle) {
  const n = String(name || ''), h = String(handle || '').replace(/^@/, '');
  if (!h) return n;
  const tail = ' (@' + h + ')';
  return n.slice(-tail.length).toLowerCase() === tail.toLowerCase() ? n.slice(0, -tail.length) : n;
}
/* A LESSON'S HEADING, worked out on each read, never stored: who learns, and what; an id is never what a card is called. The backend titles
   each lesson it sends with it (post-booking.gs); the front end works the same out from a row that comes without one. because: persons (a person means things by marks: proper names) */
const lessonHeading_ = (learner, subject) => [learner, subject].map(s => String(s == null ? '' : s).trim()).filter(Boolean).join(' — ');
/* NAMES (owner, 8 Nov): § */
/* A NAME TYPED IN LOWER CASE ("fin") IS STILL SHOWN WITH ITS CAPITAL; a handle keeps its own case. */
const capFirst_ = s => (/^@/.test(String(s || '')) ? String(s) : String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1));
const nameKid_ = p => {
  const rs = [].concat(p.roles || [], p.role || [], p.type || []).map(r => String(r).toLowerCase());
  return p.kid === true || p.child === true || rs.some(r => r === 'kid' || r === 'child' || r === 'student');
};
function fmtName_(person, style) {
  const p = person && typeof person === 'object' ? person : { name: person };
  const first = String(p.first_name || p.firstName || '').trim(), last = String(p.last_name || p.lastName || '').trim();
  const full = nameBesideHandle_(String(p.name || p.title || (first + ' ' + last)).trim(), p.handle);
  const w = full.split(/\s+/).filter(Boolean);
  if (style === 'first') return capFirst_(first || (/[@(]/.test(full) ? full : w[0] || ''));
  if (style === 'full' && !nameKid_(p)) return capFirst_(full);
  /* FIRST NAME AND AN INITIAL FOR EVERY VIEWER, admins too (owner, 9 Nov); a style that is not a word is a viewer, kept for old callers. */
  if (first && last) return capFirst_(first) + ' ' + last.charAt(0).toUpperCase() + '.';
  if (w.length < 2 || /[@(]/.test(full)) return capFirst_(full);
  return capFirst_(w[0]) + ' ' + w[w.length - 1].charAt(0).toUpperCase() + '.';
}
function qualLevel_(v) {
  const t = String(v == null ? '' : v).trim(), k = x => String(x).toLowerCase().replace(/[^a-z0-9+]/g, '');
  if (!t) return '';
  const Q = SHARED_SETTINGS.levels.quals, want = k(t);
  const inList = Q.list.find(x => k(x) === want);
  if (inList) return inList;
  const say = Object.keys(Q.says).find(x => k(x) === want);
  if (say) return Q.says[say];
  const lib = SHARED_SETTINGS.levels.list.find(l => k(l.level) === want || (l.says || []).some(x => k(x) === want));
  return lib && Q.list.indexOf(lib.level) >= 0 ? lib.level : t;
}
/* ITS PLACE, HIGHEST FIRST; a level off the list goes last. */
/* because: world:isced (levels in their ladder order) */
function qualRank_(v) {
  const i = SHARED_SETTINGS.levels.quals.list.indexOf(qualLevel_(v));
  return i < 0 ? 999 : i;
}
