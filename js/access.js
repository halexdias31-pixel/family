/* @family. — js/access.js THE ONE ACCESS RULE (owner, 1 Dec: "make it all derived"; docs/root-plan.md). What a viewer may see is decided here
   and nowhere else: their role from their own record (`roleFor_`, data-who.js), the permissions rows (`can_`), each kind's `see` (kinds.json).
   The backend's gate is the real guard (it never sends a child's data to anyone but the child, parents, tutors, admins); this only decides
   what is drawn of what was sent. because: lawful */

/* THE AGE OF MAJORITY IN UK LAW. because: lawful */
const ADULT_AGE_ = 18;
const kindSee_ = k => ((((typeof ITEM_KINDS === 'object' && ITEM_KINDS.kinds) || {})[k] || {}).see || {});
const groupsOf_ = x => (typeof asList_ === 'function' && typeof kindOf_ === 'function' ? asList_(x.groups || kindOf_(x).group) : []);
/* A ROLE MAY READ A RECORD when a permissions row opens its kind, or its group, to that role (`item` <kind|group>:read), or its kind's `see.who` names the role. */
const readable_ = (role, x) => !!x && typeof can_ === 'function' && (can_(role, 'item', x.kind + ':read')
  || groupsOf_(x).some(g => can_(role, 'item', String(g).toLowerCase() + ':read'))
  || String(kindSee_(x.kind).who || '').split(',').map(w => w.trim()).indexOf(role) !== -1
  /* the Library's one row opens the Learning group's records, never a question's answer (a question answers by its own row) */
  || (can_(role, 'item', 'library:read') && x.kind !== 'answer' && x.kind !== 'question' && groupsOf_(x).indexOf('Learning') !== -1));
/* MAY A GUEST READ THIS (a kind, or the library): its one permissions row, `item` <what>:read for `anyone`. */
const guestMay_ = what => typeof can_ === 'function' && can_('anyone', 'item', what + ':read');
/* THE FIELDS A VIEWER'S ROLE CANNOT SEE (kinds.json `see.hide`: `prices` unless may_('prices') — never a child — and `admin` unless an admin). */
const roleHides_ = (prices, admin, u = USER) => (typeof may_ === 'function' && !may_('prices', u) ? prices || [] : []).concat(typeof may_ === 'function' && may_('admin', u) ? [] : admin || []);
const kindHides_ = (k, u = USER) => { const h = kindSee_(k).hide || {}; return roleHides_(h.prices, h.admin, u); };
/* A ROW AS THE VIEWER MAY SEE IT: a copy without those fields, so no drawer can print one. */
const seenRow_ = (r, k) => { const hide = kindHides_(k); if (!r || !hide.length) return r; const o = Object.assign({}, r); hide.forEach(f => { delete o[f]; }); return o; };
/* MAY THIS VIEWER SEE IT: a record, or (with `field`) one of its fields. Signed in, every record the backend sent is theirs to see; signed out,
   only what a row opens to `anyone` — a guest is never handed anybody's own data. */
function sees_(x, field, u = USER) {
  if (!x) return false;
  if (field) return kindHides_(x.kind, u).indexOf(field) === -1;
  if (u) return true;
  return readable_('anyone', x);
}
