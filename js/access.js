/* @family. — js/access.js THE ONE ACCESS RULE (owner, 1 Dec: "make it all derived"; docs/root-plan.md). What a viewer may see is decided here
   and nowhere else: whether they are signed in or the owner (`may_`, js/store.js), the permissions rows (`can_`), each kind's `see` (kinds.json).
   The backend's gate is the real guard (it never sends a child's data to anyone but the child, parents, tutors, admins); this only decides
   what is drawn of what was sent. because: should.private+world+persons (what is known about a person is theirs; keep helping: the site must last, so it pays for itself and obeys the law) */

const kindSee_ = k => ((KINDS_()[k] || {}).see || {});
/* A DETAIL THAT OPENS ITS ROW (owner, 10 Dec: everything is a task or a person): the first detail with an `audience` or an `end` whose detail the
   row holds (kinds.json: a person's `teaches`, a place's `bestRate`), whatever its kind; it says who the row opens to, the end its details serve and
   its prices' (`moneyEnd`). One rule keyed on a detail, never a kind. */
const detailRule_ = x => { if (!x || typeof TASK_KINDS !== 'object') return null; const h = v => v != null && v !== '' && !(Array.isArray(v) && !v.length);
  return (TASK_KINDS.steps || []).find(f => (f.audience || f.end != null) && h(x[f.detail])) || null; };
/* SHARED WITH THE GUEST ACCOUNT (data/settings/schema.json `sees`: public = shared with the guest; its token, `sees.guest`, read from the
   schema the build carries, never restated). because: should.once */
const guestShared_ = x => { const g = ((typeof TASK_KINDS === 'object' && TASK_KINDS.schema) || {}).guest; return !!(x && g && [].concat(x.sharedWith || x.shared_with || []).indexOf(g) !== -1); };
/* WHO A KIND OPENS TO: its `see.who` (or its find entry's), else its `audience` (both from data/settings/schema.json sees.audience, laid on by the build). No typed group says it (owner, 1 Dec). */
const kindWho_ = x => { const m = x && typeof kindMap_ === 'function' && kindMap_()[x.kind], K = m ? KINDS_()[m.kind] : defOf_(x || {});
  if (guestShared_(x)) return ['anyone']; /* a row shared with the guest account is public (data/settings/schema.json sees.guest: chess) */
  const D = detailRule_(x); if (D && D.audience) return [].concat(D.audience); /* a detail's audience (detailRule_: a listed profile, anyone) */
  if (!K) return []; const who = (m && m.who) || (K.see || {}).who; return who ? String(who).split(',').map(w => w.trim()) : [].concat(K.audience || []); };
/* A ROLE MAY READ A RECORD when its kind opens to that role, or a permissions row opens the kind (`item` <kind>:read), or — the Library's
   one row — it is a library row (its activity a library's, kinds.json `library`); never a kind with an audience of its own (a question, a child's answer), nor one that names its own set (a person's films: one library, each task in its set). because: should.private */
/* A LIBRARY ROW FOLDED INTO TASK (step 3a: a task carrying a library `activity`) opens as the library does, not as a person's task. */
const readable_ = (role, x) => !!x && (kindWho_(x).indexOf(role) !== -1 || guestMay_(x.kind, role)
  || (!!x.activity && typeof LIBS_ === 'function' && !!LIBS_()[x.activity] && guestMay_('library', role))
  || (guestMay_('library', role) && !kindWho_(x).length && typeof libAct_ === 'function' && !!(LIBS_()[libAct_(x)] || {}).library));
/* MAY A GUEST READ THIS (a kind, or the library): its one permissions row, `item` <what>:read for `anyone`. */
const guestMay_ = (what, role = 'anyone') => typeof can_ === 'function' && can_(role, 'item', what + ':read');
/* THE DETAILS A VIEWER CANNOT SEE (kinds.json `see.hide.admin` unless the admin; prices are hidden from nobody, owner 9 Dec). */
/* because: word:shows (details a viewer's role may not see) */
const roleHides_ = (admin, u = USER) => seeHides_({ admin }, typeof may_ === 'function' && may_('site', u));
/* because: word:shows (details a viewer's role may not see) */
const kindHides_ = (k, u = USER) => { const h = kindSee_(k).hide || {}; return roleHides_(h.admin, u); };
/* A ROW AS THE VIEWER MAY SEE IT: a copy without those details, so no drawer can print one. */
const seenRow_ = (r, k) => { const hide = kindHides_(k); if (!r || !hide.length) return r; const o = Object.assign({}, r); hide.forEach(f => { delete o[f]; }); return o; };
/* AND ONLY A DETAIL THEIR PART SERVES (js/shared.js partSees_; the backend's taskShape_ is the guard): its end from TASK_KINDS.fieldEnd;
   a party (the viewer's own id named in the row) sees it whole. because: word:shows */
/* THE VIEWER'S PART (owner, 9 Dec: no roles, every account the same): the owner (`admin`, sent all), else a `member`, signed out none (the guest's). */
const viewerPart_ = (u = USER) => !u ? '' : typeof may_ === 'function' && may_('site', u) ? 'admin' : 'member';
const detailServes_ = (x, f, u = USER) => { const K = (typeof TASK_KINDS === 'object' && TASK_KINDS) || {}, a = typeof libAct_ === 'function' ? libAct_(x || {}) : (x || {}).kind, k = (K.endOf || {})[a] != null ? a : (x || {}).kind;
  const D = detailRule_(x), spec = { end: D && D.end != null ? D.end /* a detail serves its own end (detailRule_: a public profile, teaching) */ : (K.endOf || {})[k] || '', fieldEnd: (K.fieldEnd || {})[k] || {}, moneyEnd: D && D.moneyEnd ? D.moneyEnd /* and its prices as it says (a public price: offer) */ : (K.moneyEnd || {})[k] || '' }, ids = myIds_(u); /* every id a signed-in viewer carries, personId too (owner, 22 Dec: everybody on a task sees all its money) */
  return partyTo_(x, ids) || guestShared_(x) /* A PUBLIC ROW IS PUBLIC WHOLE (owner, 26 Dec: posts are public): the backend sends a row shared with the guest with only its public details (get-posts.gs, get-people.gs) */ || partSees_(viewerPart_(u), detailEnd_(spec, f)); };
/* WITHIN WHAT THEIR CARERS ALLOW (persons: a child chooses within what those who look after them allow): the viewer's `allows` (Find's own
   choices a carer kept, backend postChildAllows_) — a record that answers one of those questions with no allowed value is not drawn; one that
   does not answer it is. None is no limit. because: persons (a person notices only so much at once) */
const allowedFor_ = (x, u = USER) => { const a = u && Array.isArray(u.allows) ? u.allows : [];
  if (!a.length || typeof detailOwn_ !== 'function') return true;
  const by = {}; a.forEach(c => { (by[c.detail] = by[c.detail] || []).push(spellKey_(c.value)); });
  return Object.keys(by).every(f => { const own = detailOwn_(detailDef_(f), x); return !own.length || own.some(v => by[f].indexOf(spellKey_(v)) !== -1); }); };
/* MAY THIS VIEWER SEE IT: a record, or (with `field`) one of its details. Signed in, every record the backend sent is theirs to see; signed out,
   only what a row opens to `anyone` — a guest is never handed anybody's own data. */
/* THE SITE'S OWN ACCOUNT (owner, 9 Dec: no roles, every account the same): the person row the data marks as the site's (the backend's
   holdsSite_, said to whoever holds the site's settings task by its sign-in reply's `site`, else a tutor row's), by its account id; `$site` in a built task's
   `madeBy` (kinds.json tasks: the owner.json ideas) is that account. Another viewer is not told it, and sees none of them. */
const siteAccount_ = (v = typeof USER === 'object' && USER) => { const u = v, t = ((typeof DATA === 'object' && DATA && DATA.tutors) || []).find(r => r && r.site === true);
  return String((u && u.site === true && (u.personId || u.person_id || u.id)) || (t && (t.personId || t.person_id)) || ''); };
/* ONE'S OWN IDS and A ROW'S MAKER: said once, read everywhere. */
const myIds_ = u => [(u || {}).personId, (u || {}).person_id, (u || {}).id].filter(Boolean).map(String);
const makerId_ = (x, u) => { const raw = String((x && (x.made_by || x.madeBy)) || ''); return raw === '$site' ? siteAccount_(u === undefined ? USER : u) : raw; }; /* the viewer asked of (sees_'s `u`), else the one signed in */
/* MADE BY YOU, OR SHARED WITH YOU (owner, 9 Dec: who sees a task is decided only by the task): a task that says who made it is seen by that
   account, and by those it is shared with (a shared task reaches only its members), never by a role. */
const madeSeen_ = (x, u) => { const me = myIds_(u), by = makerId_(x, u);
  return !!x.sharedId || (!!by && me.indexOf(by) !== -1); };
/* WHOSE IS IT (owner, 9 Dec: one's own tasks are found by Finder steps): shared with me, or made by me (one's own listed task, a task made by
   my account, a row that names me as its owner); else nothing, and the task takes no part in the step. */
/* WHO MADE IT, BY NAME (owner decision: names by the display rule; 11 Dec: "P001" stood as a tag on his own lessons): a person's id is
   never said; the account's display name (fmtName_) from the people the viewer holds, else nothing. tools/checks/one-look.js. */
/* ONE MAKER (owner, 20 Dec): every row says who made it here alone; a row with no account behind it (an imported paper, a worksheet) says its
   company, else its board, by its published name (tools/source-names.js), never a URL. */
const sourceSay_ = x => { const k = String((x && (x.exam_board || x.company)) || '').trim(); return k ? (typeof SOURCE_NAMES === 'object' && SOURCE_NAMES[k]) || k : ''; };
function madeByName_(x, u = USER) { const id = makerId_(x); if (!id) { const s = sourceSay_(x); return s ? { say: s } : {}; }
  /* ONE'S OWN IS SAID "me" (owner, 20 Dec: his own tasks read "@family", the site account's name): the viewer's own id is never said by name. */
  if (myIds_(u).indexOf(id) !== -1) return { say: text_('me') };
  const D = (typeof DATA === 'object' && DATA) || {}, p = [].concat(u ? [Object.assign({ personId: u.personId || u.person_id || u.id }, u)] : [], D.family || [], D.tutors || [], D.people || [])
    .find(q => q && String(q.personId || q.person_id || q.id || '') === id);
  return { say: p ? fmtName_(p) : String(x.made_by_name || '') }; } /* else the handle the server said with a shared task (sharedRowPure_) */
function madeWhose_(x, u = USER) { if (!u || !x) return {}; const me = myIds_(u);
  /* THE NEW TASK CARD IS ONE'S OWN (owner, 24 Dec: at the top of your tasks, for anyone signed in): so Whose › Made by me is there from the
     first sign-in, before one owns any task; listed like one's own tasks, so the list stays one plain list, but put on top, never in the Docket order (learn.js listRows_). */
  const mine = (typeof newTaskOf_ === 'function' && newTaskOf_(x)) || (typeof listOwnCell_ === 'function' && listOwnCell_(x) && !x.sharedId) || (!!makerId_(x) && me.indexOf(makerId_(x)) !== -1)
    || (typeof taskOwned_ === 'function' && taskOwned_(x) && listOf_(x.person_id).some(p => me.indexOf(p) !== -1));
  return mine ? { say: text_('made-mine') } : x.sharedId ? { say: text_('made-shared') } : {}; }
/* ONE ANSWER A PAINT (an owner's tap asked every record whether its money shows, for every money detail, at every paint: ~0.3 s): whether the
   viewer sees a record's detail is kept on the record for the paint, the viewer and the record's data version (shell.js DETAIL_PAINT_,
   detailVer_); a new paint, viewer or data asks again. Off the site (no paints) asked every time. tools/checks/sees-once.js */
const SEES_SYM_ = typeof Symbol === 'function' ? Symbol('sees') : '__sees';
function sees_(x, d, u = USER) { /* d: the detail asked of, else the record itself */
  if (!x) return false;
  if (!d || typeof DETAIL_PAINT_ !== 'number' || typeof detailVer_ !== 'function' || typeof x !== 'object' || !Object.isExtensible(x)) return seesNow_(x, d, u);
  detailVer_(); const v = DETAIL_VER_N_, p = DETAIL_PAINT_; let m = x[SEES_SYM_];
  if (!m) { m = { v, p, u, by: {} }; Object.defineProperty(x, SEES_SYM_, { value: m, writable: true, configurable: true, enumerable: false }); } else if (m.v !== v || m.p !== p || m.u !== u) { m.v = v; m.p = p; m.u = u; m.by = {}; }
  return d in m.by ? m.by[d] : (m.by[d] = seesNow_(x, d, u)); }
function seesNow_(x, field, u = USER) {
  if (!x) return false;
  /* AN AGE RATING (owner, 22 Dec; js/shared-age.js): hidden from a person under it, by their birthday (the sign-in's dob parts); the site's holder sees all. */
  if (!(u && u.site) && ageRatedOut_(x, u ? ageFromParts_(u.dob_y, u.dob_m, u.dob_d) : null)) return false;
  if (!field && x.madeBy) return madeSeen_(x, u);
  if (field) return kindHides_(typeof libAct_ === 'function' ? libAct_(x) : x.kind, u).indexOf(field) === -1 && detailServes_(x, field, u);
  if (u) return allowedFor_(x, u);
  return readable_('anyone', x);
}
