/* post-signin.gs: doPost's handlers for signing up and in, and PINs, cut from post-account.gs along that seam.
   Named in `postActions_()`, dopost.gs, after its gate; § notes: docs/notes/backend/dopost.gs.md. */










function postVerifyLogin_(body, action, began) {
  const t0 = readKind_('person');
  /* `probe` WITH NO PIN: only whether an account answers to the name or email, so Find's PIN step can offer Make an account (owner, 15 Nov). */
  /* No PIN is checked and no attempt is counted; it says no more than a wrong PIN's entry already does. */
  if (body.probe === true) {
    const n = identityRows_(t0.rows, S(body.email || body.name)).rows.length;
    return jsonOut({ success: false, probe: true, known: n > 0 });
  }
  /* ---------- A HANDLE OR AN EMAIL, AND A PIN (refactor S2: one identity lookup, identityRows_) */
  /* A LEADING `@` IS DROPPED, because every card on the site prints a handle as `@halex_kind42`. */
  const typed = body.email || body.name, found = identityRows_(t0.rows, typed), rows = found.rows;
  if (rows.length === 1) return signInRow_(t0, rows[0], body, found.by);
  if (rows.length > 1) return jsonOut({ success: false, error: text_('msg-that-handle-is-on-more-than') });
  return jsonOut({ success: false, why: 'not-found',
    /* NO EXAMPLE HANDLE (342): § */
    error: text_('msg-sign-in-with-the-email-on') });
}

/* ANYONE SIGNS UP, ONE WAY FOR EVERYONE (owner, 22 Dec, owner.json "People, sharing and privacy"): through the Sign in card (js/sign.js
   signAnswer_: `new <first name> <PIN> [birthday] [@parent ...]`). The account takes a free handle made from the first name (handleMake_, the
   owner's way too) and its PIN, and is signed in at once. A CHILD'S ACCOUNT LINKS TO ITS PARENTS: one whose birthday puts them under the adult
   age (adultAge_) may name existing accounts as parents, each one `family` row (parent_id, child_id); the link's only effect is that every task
   the child makes or is given is shared with those parents (items.gs taskViewer_, taskSharedWith_). Nobody else is linked; an adult naming a
   parent is refused. tools/checks/sign-up.js. */
/* A CAP ON SIGN-UPS, SITE-WIDE (security review, 22 Dec): at most AUTH.SIGN_UPS_HOUR accounts (settings.json signIn signUpsPerHour) an hour, so a script cannot fill the people tab.
   Pure: the stored count (`{h, n}` JSON or null) and the hour now; answers whether this one is over and the count to store. tools/checks/sign-up-cap.js. */
function signUpCapped_(raw, hour, cap) {
  let was = null; try { was = JSON.parse(raw || 'null'); } catch (e) { was = null; }
  const n = was && was.h === hour ? N(was.n) : 0;
  return { over: n >= cap, next: JSON.stringify({ h: hour, n: n + 1 }) };
}
function signUpCapHit_() {
  try {
    const p = authProps_(), c = signUpCapped_(p.getProperty('SIGN_UP_HOUR'), Math.floor(Date.now() / 36e5), AUTH.SIGN_UPS_HOUR);
    if (!c.over) p.setProperty('SIGN_UP_HOUR', c.next);
    return c.over;
  } catch (err) { return false; /* script properties are best-effort here */ }
}
function postSignUp_(body, action, began) {
  if (signUpCapHit_()) return jsonOut({ success: false, why: 'busy', error: text_('msg-signup-busy') });
  if (S(body.test) === '1') sweepOnWalk_(); /* (yesterday's walk accounts and their sessions gone first: people-sweep.gs) */
  const t = readKind_('person'), first = S(body.firstName).trim().slice(0, NAME_MAX), pin = S(body.pin);
  if (!first || !/^[0-9]{4}$/.test(pin)) return jsonOut({ success: false, why: 'how', error: text_('msg-signup-how') });
  if (pinWeak_(pin)) return jsonOut({ success: false, why: 'weak', error: text_('msg-pick-something-less-guessable-than-that') });
  const dob = adminDobDetails_(S(body.dob)), bad = dobRefusal_(dob);
  if (bad) return jsonOut({ success: false, why: 'dob', error: bad });
  const draft = { person_id: newId_('P'), joined_on: new Date(), first_name: first, date_of_birth: dobIn(dob) };
  const age = personAge_(draft), child = age !== null && age < adultAge_(''), asked = listOf_((p => { try { return typeof p === 'string' && /^\[/.test(p) ? JSON.parse(p) : p; } catch (e) { return []; } })(body.parents)).map(S).filter(Boolean);
  if (asked.length && !child) return jsonOut({ success: false, why: 'adult', error: text_('msg-signup-parent-adult') });
  const parents = [];
  for (let i = 0; i < asked.length; i++) { const hit = identityRows_(t.rows, asked[i]).rows;
    if (hit.length !== 1) return jsonOut({ success: false, why: 'parent', error: text_('msg-signup-parent-unknown', { handle: asked[i].replace(/^@+/, '') }) });
    if (parents.indexOf(pidOf_(hit[0])) === -1) parents.push(pidOf_(hit[0])); }
  const handle = handleMake_(draft);
  if (!handle) return refuse_('err-no-free-handle', 'no-handle');
  const row = addRow(t, Object.assign(draft, { handle, pin: authPinHash_(pin), came_from: S(body.test) === '1' ? SWEEP_CAME : 'signup' })); /* a walk's made-up account expires by itself (people-sweep.gs) */
  if (!row) return jsonOut({ success: false, why: 'server', error: text_('msg-the-people-tab-could-not-be') });
  const fam = readKind_('family_link');
  /* EVERY LINK ITS ID (schema.json family_link sheet.id), given here, so an id-less link row never exists. tools/checks/link-id.js. */
  const linkCol = [].concat((taskKind_('family_link').sheet || {}).id || [])[0];
  parents.forEach(p => addRow(fam, Object.assign({ [colName_('parentId')]: p, [colName_('childId')]: pidOf_(draft) }, linkCol ? { [linkCol]: newId_('fl') } : {})));
  clearCache();
  recordEvent_(pidOf_(draft), 'sign-up', parents.length ? 'child' : 'self', 'people:' + pidOf_(draft), {}, true);
  return loginEntryFor_(row, authNewSession_(t, row), { made: true });
}

/* THE PARENT ACCEPTS (owner, 22 Dec: a named parent confirms before the link takes effect): `accept @child` typed on their own Sign out card
   (js/sign.js signAnswer_) dates the waiting link from that child to them; nothing else is changed. Only a link already naming the caller as
   parent can be accepted. tools/checks/parent-confirm.js. because: owner */
function postParentAccept_(body, action, began) {
  const me = findPerson('', S(body.personId));
  if (!me) return refuse_('err-not-signed-in', 'not-signed-in');
  const kid = identityRows_(readKind_('person').rows, S(body.child)).rows, fam = readKind_('family_link');
  const link = kid.length === 1 && fam.rows.find(r => parentIdOf_(r) === pidOf_(me) && childIdOf_(r) === pidOf_(kid[0]) && !linkAccepted_(r));
  if (!link) return jsonOut({ success: false, why: 'parent', error: text_('msg-signup-parent-unknown', { handle: S(body.child).replace(/^@+/, '') }) });
  setCells(fam, link, { accepted_on: localIso_().slice(0, 10) });
  clearCache();
  return jsonOut({ success: true });
}
/* THE LINKS WAITING FOR THIS PARENT: each child's handle (doget.gs payload `parentAsks`, drawn on the Sign out card). */
function parentAsks_(me) {
  const id = pidOf_(me); if (!id) return [];
  const want = readKind_('family_link').rows.filter(r => parentIdOf_(r) === id && childIdOf_(r) && !linkAccepted_(r)).map(childIdOf_);
  return readKind_('person').rows.filter(r => want.indexOf(pidOf_(r)) !== -1).map(r => S(r.handle)).filter(Boolean);
}
/* changePin: their own PIN, the current one asked first; the phone that changed it gets a new session, every other one ends. because: persons */
function postChangePin_(body, action, began) {
  const r = findPerson('', S(body.personId));
  if (!r) return refuse_('err-not-signed-in', 'not-signed-in');
  const now = S(body.currentPin), next = S(body.newPin), t = readKind_('person');
  const row = t.rows.find(x => x._row === r._row);
  if (!row || !authCheckPin_(t, row, now)) return jsonOut({ success: false, why: 'wrong-pin', error: text_('msg-that-is-not-your-current-pin') });
  if (!/^[0-9]{4}$/.test(next)) return jsonOut({ success: false, error: text_('msg-a-pin-is-4-numbers') });
  if (next === now) return jsonOut({ success: false, error: text_('msg-that-is-the-pin-you-already') });
  if (pinWeak_(next)) return jsonOut({ success: false, error: text_('msg-pick-something-less-guessable-than-that') });
  authSetPin_(t, row, next);
  authClearThrottle_(t, row);
  authEndSession_(t, row);
  clearCache();
  notify(personDisplayName(r), () => text_('mail-pin-changed-subject'), () => text_('mail-pin-changed-body', { brand: BRAND_NAME }), 'security');
  return jsonOut({ success: true, token: authNewSession_(t, row) });
}
/* SIGN OUT ENDS THIS DEVICE'S SESSION, AND ONLY IT (owner, 9 Dec: "a session lasts until Sign out"; 30 Dec: live, Sign out only forgot the
   token on the phone, so every session ever made stayed in the sessions' store, and a sign-in's own property writes took 7-18 s): the one
   key the token names is deleted; every other device of the account stays signed in (owner, 11 Dec). Who holds the token may end it, so no
   tier is asked. tools/checks/sign-out-ends.js. because: owner+should.safe */
function postSignOut_(body) {
  const tok = S(body && body.token); if (!tok) return jsonOut({ success: true });
  /* `everywhere` (live-check's test account, 30 Dec: ~2,000 sessions of its runs were left): this account's other sessions too, each found by
     the account id the token's own session names, but none made within the cache's life, CORE_.cacheS (six hours: a run still going keeps its own); never
     another account's; at most CORE_.signOutMost a call and for at most CORE_.ownMs (30 Dec live: one delete took 2-3 s with ~3,000 keys stored, and 100 ran past the
     caller's wait), so a long backlog goes over a few runs. The page never sends it (every device stays signed in, owner 11 Dec). */
  let ended = 0;
  try { const me = body.everywhere ? JSON.parse(authSessions_().getProperty(authSessionKey_(tok)) || sessCache_().get(SESS_C_.key(tok)) || 'null') : null /* (a session not yet a property: its cached copy, sessions-cache.gs) */, id = me && S(me.id);
    authWhoForget_(); authSessions_().deleteProperty(authSessionKey_(tok)); ended = 1; sessForget_(tok); /* (its cached copy too: sessions-cache.gs; a pending write finds it gone) */
    if (id && !S(authSessions_().getProperty(TSO_.testKey))) authSessions_().setProperty(TSO_.testKey, id); /* the made-up account named once, by its first such sign-out (live-check's; access-job-testSessionsOut30Dec.gs) */
    const began = Date.now();
    if (id) { const P = authSessions_(), all = P.getProperties(), old = Date.now() - CORE_.cacheS * 1000;
      Object.keys(all).forEach(k => { if (k.indexOf('AUTH_S_') !== 0) return; let v = null; try { v = JSON.parse(all[k]); } catch (e) { v = null; }
        if (ended <= CORE_.signOutMost && Date.now() - began < CORE_.ownMs && v && S(v.id) === id && N(v.made) < old) { P.deleteProperty(k); ended++; } }); }
  } catch (err) { /* the store is best-effort here: the token is forgotten on the phone all the same */ }
  return jsonOut({ success: true, ended });
}
/* A PHONE'S FAILED LOAD, SAID (owner, 5 Dec: his phone showed empty cards and nothing reached the log): one events_log row, kind
   `client_error`, of what the phone saw (its reason and address, capped; never a token or a PIN). Nothing else is written. because: site.holds */
function postClientError_(body) {
  const cap = (x, n) => S(x).replace(/token=[^&\s]*/gi, 'token=…').slice(0, n);
  recordEvent_(S(body && body.personId).slice(0, TAG_MAX) || 'guest', 'client_error', cap(body && body.what, LINE_MAX), cap(body && body.at, LINE_MAX), { ua: cap(body && body.ua, LINE_MAX) });
  return jsonOut({ success: true });
}
