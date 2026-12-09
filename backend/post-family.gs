/* post-family.gs: doPost's handlers for parents and children: claiming, linking, and the admin's person editor (1130).
   Named in `postActions_()`, dopost.gs, after its gate; § notes: docs/notes/backend/dopost.gs.md. */







/* A FAMILY LINK TAKEN OFF BY AN ADMIN (the Edit form on a card): every row between the two, whatever its state; `linkChild` makes one. */

/* PEOPLE, BY AN ADMIN (373) ------------------------------------------------------------------- */
/* THE FORM'S FILLING: the person by id (none for a new one) and the parents a child can go on. */
function postPersonGet_(body, action, began) {
  { const no = ownerOnly_(body); if (no) return no; }
  const want = S(body.targetId);
  const r = want ? readKind_('person').rows.find(x => pidOf_(x) === want) : null;
  if (want && !r) return refuse_('err-no-that-person', 'not-found');
  /* THEIR NOTIFICATIONS, AS THEIR OWN CARD DRAWS THEM: an admin ticks them on the Edit form through `setNotify` with targetId. */
  let notify = null;
  try { notify = r && !isOwner_(r) ? notifyOf_(r) : null; } catch (err) { notify = null; }
  return jsonOut({ success: true, person: r ? adminPersonOut_(r) : null, parents: adminParentChoices_(), notify: notify });
}

/* MADE OR CHANGED. No `targetId` is a new person: a fresh PIN shown once, a handle by the template, joined today. */
function postPersonSave_(body, action, began) {
  { const no = ownerOnly_(body); if (no) return no; }
  const t = readKind_('person');
  const want = S(body.targetId);
  const r = want ? t.rows.find(x => pidOf_(x) === want) : null;
  if (want && !r) return jsonOut({ error: text_('msg-we-could-not-find-that-person') });
  if (r && pidOf_(r) === S(body.personId)) return jsonOut({ error: text_('msg-your-own-card-is-changed-with') });
  const lacking = ['handle', 'pin', colName_('dateOfBirth')].filter(c => t.headers.indexOf(c) === -1);
  if (lacking.length) return refuse_('err-no-column-setup', 'no-column', { cols: lacking.join(', '), setup: '?setup=1' });
  const said = adminPersonRefusal_(t, body, r);
  if (said) return jsonOut({ error: nothingSaved_(said) });
  const first = S(body.firstName), last = S(body.lastName), email = S(body.email);
  const put = { first_name: first, last_name: last, role: roleCell_(adminRolesIn_(body.roles)),
                email: email, date_of_birth: dobIn(adminDobFields_(body.dob)) };
  let row = r, pin = '';
  if (r) {
    /* THE HANDLE FOLLOWS THE FIRST NAME (`handleFollow_`); the old one stays in handle_was as a record only (it signs nobody in). */
    Object.assign(put, handleFollow_(t, r, first));
    const before = personDisplayName(r);
    if (t.headers.indexOf(colName_('nameWas')) !== -1 && key(before) && key(before) !== key(first + ' ' + last)) {
      put[colName_('nameWas')] = nameWasWith_(r[colName_('nameWas')], before);
    }
    /* AN ADDRESS THE ADMIN TYPED IS VOUCHED FOR — no link to open, and any move waiting on one is dropped. */
    if (norm(email) !== norm(r.email)) { put.verified = 'TRUE'; put[colName_('verifyToken')] = ''; authMoveDrop_(r); }
    setCells(t, r, put);
  } else {
    const id = newId_('P');
    const draft = Object.assign({ person_id: id, joined_on: new Date() }, put);
    const handle = handleMake_(draft);
    if (!handle) return refuse_('err-no-free-handle', 'no-handle');
    pin = authFreshPin_();
    row = addRow(t, Object.assign(draft, { handle: handle, pin: authPinHash_(pin),
      came_from: 'admin', invited_by: S(body.personId), verified: 'TRUE' }));
    if (!row) return jsonOut({ error: text_('msg-the-people-tab-could-not-be') });
  }
  clearCache();
  const invited = !r && !!email && !!body.invite && adminInvite_(row, pin);
  return jsonOut({ success: true, made: !r, person: adminPersonCard_(row), first: first,
                   handle: S(row.handle), pin: invited ? '' : pin, invited: invited });
}

/* THE NEW ACCOUNT'S HANDLE AND PIN MAILED TO THEIR OWN ADDRESS (`invite`): false when it could not go, so the admin is shown the PIN instead. */
function adminInvite_(r, pin) {
  try {
    accessMail_(S(r.email), 'mail-invite', { first: firstNameOf_(r), site: SITE_URL, handle: S(r.handle), pin: pin });
    return true;
  } catch (err) { return false; }
}

/* REMOVED, with their family links. Never yourself, and never the last admin. */
function postPersonDelete_(body, action, began) {
  { const no = ownerOnly_(body); if (no) return no; }
  const t = readKind_('person');
  const r = t.rows.find(x => pidOf_(x) === S(body.targetId));
  if (!r) return jsonOut({ error: text_('msg-we-could-not-find-that-person-2') });
  if (pidOf_(r) === S(body.personId)) return jsonOut({ error: text_('msg-you-cannot-delete-yourself') });
  if (isOwner_(r)) return jsonOut({ error: text_('msg-that-is-the-last-admin-nothing') });
  if (!adminPersonDelete_(t, r)) return jsonOut({ error: text_('msg-the-people-tab-could-not-be-2') });
  clearCache();
  return jsonOut({ success: true, deleted: S(body.targetId) });
}
