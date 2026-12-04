/* post-family.gs: doPost's handlers for parents and children: claiming, linking, and the admin's person editor (1130).
   Named in `postActions_()`, dopost.gs, after its gate; § notes: docs/notes/backend/dopost.gs.md. */



/* ---------- A HAND UP (455): "help me" from a question, for the tutor in the room. Script properties, 30 minutes; no sheet tab. */
/* because: word:child (a child asks the tutor in the room for help) */
function postRaiseHand_(body, action, began) {
  const me = findPerson(S(body.name), S(body.personId));
  if (!me) return refuse_('err-not-signed-in', 'not-signed-in');
  const staff = rankAtLeast_(me, 'staff');
  return withWriteLock_(() => {
    const all = handsRead_();
    if (action === 'hand:save') {
      /* YOUR OWN HAND ONLY; staff may lower anybody's (the tutor's Done), never raise one for them. */
      const who = S(body.for) || S(me.person_id);
      if (who !== S(me.person_id) && !(staff && !body.on)) return jsonOut({ error: text_('msg-only-your-own-hand') });
      if (body.on) {
        all[who] = { personId: who, name: (S(me.first_name) + ' ' + S(me.last_name).slice(0, 1)).trim(),
          handle: S(me.handle), q: S(body.q).slice(0, LINE_MAX), label: S(body.label).slice(0, LINE_MAX), when: keeperWhen_(localIso_()) };
      } else delete all[who];
      handsWrite_(all);
    }
    const mine = all[S(me.person_id)] || null;
    const out = { success: true, mine: mine };
    /* A TUTOR SEES ONLY THEIR OWN STUDENTS' HANDS (10 Nov, `seesWhom_`); an admin every one. */
    const vis = staff ? seesWhom_(me) : null;
    if (staff) out.hands = Object.keys(all).map(k => all[k]).filter(h => !vis || vis[S(h.personId)]);
    return jsonOut(out);
  }, { block: true });
}


/* ---------- MAKING A CHILD'S ACCOUNT IS GONE (461): an account is made by its owner, then claimed. An old page gets this. */
function postMakeChild_(body, action, began) {
  return jsonOut({ error: text_('msg-a-child-makes-their-own-account') });
}


/* A FAMILY LINK TAKEN OFF BY AN ADMIN (the Edit form on a card): every row between the two, whatever its state; `linkChild` makes one. */

/* PEOPLE, BY AN ADMIN (373) ------------------------------------------------------------------- */
/* THE FORM'S FILLING: the person by id (none for a new one) and the parents a child can go on. */
function postPersonGet_(body, action, began) {
  const want = S(body.targetId);
  const r = want ? read(TAB.people).rows.find(x => S(x.person_id) === want) : null;
  if (want && !r) return refuse_('err-no-that-person', 'not-found');
  /* THEIR NOTIFICATIONS, AS THEIR OWN CARD DRAWS THEM: an admin ticks them on the Edit form through `setNotify` with targetId. */
  let notify = null;
  try { notify = r && !whoMay_(r, 'admin') ? notifyOf_(r) : null; } catch (err) { notify = null; }
  return jsonOut({ success: true, person: r ? adminPersonOut_(r) : null, parents: adminParentChoices_(), notify: notify });
}

/* MADE OR CHANGED. No `targetId` is a new person: a fresh PIN shown once, a handle by the template, joined today. */
function postPersonSave_(body, action, began) {
  const t = read(TAB.people);
  const want = S(body.targetId);
  const r = want ? t.rows.find(x => S(x.person_id) === want) : null;
  if (want && !r) return jsonOut({ error: text_('msg-we-could-not-find-that-person') });
  if (r && S(r.person_id) === S(body.personId)) return jsonOut({ error: text_('msg-your-own-card-is-changed-with') });
  const lacking = ['handle', 'pin', 'date_of_birth'].filter(c => t.headers.indexOf(c) === -1);
  if (lacking.length) return refuse_('err-no-column-setup', 'no-column', { cols: lacking.join(', '), setup: '?setup=1' });
  const said = adminPersonRefusal_(t, body, r);
  if (said) return jsonOut({ error: nothingSaved_(said) });
  const first = S(body.firstName), last = S(body.lastName), email = S(body.email);
  const put = { first_name: first, last_name: last, role: roleCell_(adminRolesIn_(body.roles)),
                email: email, date_of_birth: dobIn(adminDobFields_(body.dob)) };
  let row = r, pin = '';
  if (r) {
    /* THE HANDLE FOLLOWS THE FIRST NAME (`handleFollow_`); the old one stays in handle_was and still signs in. */
    Object.assign(put, handleFollow_(t, r, first));
    const before = personDisplayName(r);
    if (t.headers.indexOf('name_was') !== -1 && key(before) && key(before) !== key(first + ' ' + last)) {
      put.name_was = nameWasWith_(r.name_was, before);
    }
    /* AN ADDRESS THE ADMIN TYPED IS VOUCHED FOR — no link to open, and any move waiting on one is dropped. */
    if (norm(email) !== norm(r.email)) { put.verified = 'TRUE'; put.verify_token = ''; authMoveDrop_(r); }
    setCells(t, r, put);
  } else {
    const id = newId_('P');
    const draft = Object.assign({ person_id: id, joined_on: new Date() }, put);
    const handle = handleMake_(draft);
    if (!handle) return refuse_('err-no-free-handle', 'no-handle');
    pin = authFreshPin_();
    row = addRow(t, Object.assign(draft, { handle: handle, pin: authPinHash_(pin), credits: 0, xp: 0,
      came_from: 'admin', invited_by: S(body.personId), verified: 'TRUE' }));
    if (!row) return jsonOut({ error: text_('msg-the-people-tab-could-not-be') });
  }
  if (Array.isArray(body.parentIds) && !adminParentsSet_(row, body.parentIds.map(S).filter(Boolean))) {
    clearCache();
    return jsonOut({ error: text_('msg-saved-but-the-family-tab-could') });
  }
  clearCache();
  const invited = !r && !!email && !!body.invite && adminInvite_(row, pin);
  return jsonOut({ success: true, made: !r, person: adminPersonCard_(row), first: first,
                   handle: S(row.handle), pin: invited ? '' : pin, invited: invited });
}

/* THE NEW ACCOUNT'S HANDLE AND PIN MAILED TO THEIR OWN ADDRESS (`invite`): false when it could not go, so the admin is shown the PIN instead. */
function adminInvite_(r, pin) {
  try {
    accessMail_(S(r.email), 'mail-invite', { first: S(r.first_name), site: SITE_URL, handle: S(r.handle), pin: pin });
    return true;
  } catch (err) { return false; }
}

/* REMOVED, with their family links. Never yourself, and never the last admin. */
function postPersonDelete_(body, action, began) {
  const t = read(TAB.people);
  const r = t.rows.find(x => S(x.person_id) === S(body.targetId));
  if (!r) return jsonOut({ error: text_('msg-we-could-not-find-that-person-2') });
  if (S(r.person_id) === S(body.personId)) return jsonOut({ error: text_('msg-you-cannot-delete-yourself') });
  if (whoMay_(r, 'admin') && adminCount_(t) <= 1) return jsonOut({ error: text_('msg-that-is-the-last-admin-nothing') });
  if (!adminPersonDelete_(t, r)) return jsonOut({ error: text_('msg-the-people-tab-could-not-be-2') });
  clearCache();
  return jsonOut({ success: true, deleted: S(body.targetId) });
}

/* WHAT A CHILD MAY SEE (persons: a child chooses within what those who look after them allow) ---------------------------------
   A carer (an accepted parent of the child) sets, from Find's own choices, the facet values the child may see: a list of {field, value}
   kept in the child's `allows` cell; [] (or blank) is no limit. Only a field Find asks about (kinds.json facets) is kept. because: word:allow */
function allowsOf_(r) {
  let v = []; try { v = JSON.parse(S(r && r.allows) || '[]'); } catch (e) { v = []; }
  return Array.isArray(v) ? v.filter(x => x && S(x.field) && S(x.value)).map(x => ({ field: S(x.field), value: S(x.value) })) : [];
}
function postChildAllows_(body, action, began) {
  const me = findPerson('', S(body.personId));
  if (!me) return refuse_('err-not-signed-in', 'not-signed-in');
  const childId = S(body.childId);
  if (!acceptedChildren(S(me.person_id)).some(c => S(c.person_id) === childId)) return jsonOut({ error: text_('allows-not-yours'), why: 'not-your-child' });
  let want = body.allows; if (typeof want === 'string') { try { want = JSON.parse(want || '[]'); } catch (e) { want = null; } }
  if (!Array.isArray(want)) return jsonOut({ error: text_('allows-not-yours'), why: 'bad-allows' });
  const fields = DIGEST_TAG_FIELDS; /* Find's questions (kinds.json facets, generated) */
  const keep = allowsOf_({ allows: JSON.stringify(want) }).filter(x => fields.indexOf(x.field) !== -1 && x.value.length <= LINE_MAX);
  const t = read(TAB.people), row = t.rows.find(r => S(r.person_id) === childId);
  if (!row) return refuse_('err-no-account', 'not-found');
  setCell(t, row, 'allows', keep.length ? JSON.stringify(keep) : '');
  clearCache();
  return jsonOut({ success: true, allows: keep });
}
