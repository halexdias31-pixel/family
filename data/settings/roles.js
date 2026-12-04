/* THE ROLE HELPERS BOTH SIDES SHARE (one role check, owner 21 Nov): copied by tools/cards-gen.js into the SHARED block of js/core.js and
   backend/constants.gs, after SHARED_SETTINGS. Edit here, never there; tools/one-role.js fails the build on a twin anywhere else. Plain ES2017. */
const ROLES_ = SHARED_SETTINGS.roles;
const ROLE_IDS = Object.keys(ROLES_.ids);
const RANKS = ROLES_.ranks;
const ROLE_ALIASES = Object.fromEntries([].concat(...ROLE_IDS.map(r => (ROLES_.ids[r].aliases || []).map(a => [a, r]))));
const SEE_ROLES = ROLES_.see.roles;
const ROLE_THREE_ = ROLES_.see.words;
/* THE PERMISSION TIER A RANK HOLDS (actions.json `roles`); no rank is a guest. */
/* because: should.private+persons (who may see and do what) */
function rankTier_(rank) {
  const id = ROLE_IDS.find(r => ROLES_.ids[r].rank === rank);
  return id ? ROLES_.ids[id].tier : ROLES_.guest.tier;
}
/* A FIXED WORD (`roles.may`) for this tier, rank and owner-ness; undefined when the word is a permissions.json row instead. */
function mayWord_(what, tier, rank, isOwner) {
  const m = Object.prototype.hasOwnProperty.call(ROLES_.may, what) ? ROLES_.may[what] : null;
  if (!m) return undefined;
  let ok = m.rank ? !!rank && RANKS.indexOf(rank) >= RANKS.indexOf(m.rank)
    : m.tiers ? m.tiers.indexOf(tier) !== -1 : (m.notTiers || []).indexOf(tier) === -1;
  if (m.owner) ok = ok && !!isOwner;
  return ok;
}
/* A PERSON'S RANK FROM THEIR RELATIONS, NEVER A LABEL (owner, 3 Dec: relations, not roles): one who answers for the site (`keeper`), else
   one who has agreed to teach (`teaches`), else one who looks after a child (`cares`), else one a carer looks after, a child (`cared`), else
   one with no way to sign in (`signsIn` false), else an adult who signs in; each its role's rank, in `ids`' order of precedence. because: should.private+persons */
function relRank_(rel) {
  const by = f => ROLES_.ids[ROLE_IDS.find(r => ROLES_.ids[r].fact === f)].rank, x = rel || {};
  return x.keeper ? by('keeper') : x.teaches ? by('teacher') : x.cares ? by('carer') : x.cared ? by('child')
    : x.signsIn === false ? ROLES_.ids[ROLE_IDS.find(r => ROLES_.ids[r].signIn === false)].rank : ROLES_.ids[ROLES_.default].rank;
}
/* A PERSON'S ROLES FROM THEIR RELATIONS (owner, 3 Dec): each role whose fact holds, in `ids`' order; none means the default. because: persons */
function relRoles_(rel) {
  const x = rel || {}, by = f => ROLE_IDS.find(r => ROLES_.ids[r].fact === f), out = [];
  if (x.keeper) out.push(by('keeper'));
  if (x.teaches) out.push(by('teacher'));
  if (x.cares) out.push(by('carer'));
  if (x.cared && !x.cares && !x.teaches && !x.keeper) out.push(by('child'));
  if (x.signsIn === false && !out.length) out.push(ROLE_IDS.find(r => ROLES_.ids[r].signIn === false));
  return out.filter(Boolean);
}
/* THE ONE SET RULE (owner, 3 Dec; fact `should`): a person sees a thing only if they are in its set. `about`: the ids the thing is about or
   made by; `reach`: the viewer's relations as { id: [relation, ...] } (reachOf_), each named by its kind's see word: `self`, `family` (a
   carer of a child), `staff` (a teacher of one they teach); `via`: the see words the thing's set takes in. The keeper is in every set
   (answering for the site), said by the caller once. One check for every relation, both sides (tools/checks/one-set.json). because: should.private */
function reachOf_(self, cares, teaches) {
  const r = {}, put = (ids, how) => [].concat(ids || []).map(String).forEach(id => { if (id && (r[id] = r[id] || []).indexOf(how) === -1) r[id].push(how); });
  put(self, 'self'); put(cares, 'family'); put(teaches, 'staff');
  return r;
}
function inSet_(about, reach, via) {
  const rel = [].concat(via || []).map(w => String(w).trim().toLowerCase());
  return [].concat(about || []).map(String).some(id => ((reach || {})[id] || []).some(h => rel.indexOf(h) !== -1));
}
/* THE PART A VIEWER'S FIELDS SERVE (settings.json roles.serves), from their relations alone: the keeper, else one who teaches, else a child,
   else an adult (a carer or one who looks after themself); signed out, none. because: should.private */
const partOf_ = rel => !rel ? '' : rel.keeper ? 'admin' : rel.teaches ? 'tutor' : rel.child ? 'student' : 'client';
