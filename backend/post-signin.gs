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

/* NOBODY SIGNS UP (owner.json decisions, People): there is no register; the owner makes accounts through a person's card
   (backend/post-family.gs postPersonSave_). tools/checks/no-signup.js. */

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
/* A PHONE'S FAILED LOAD, SAID (owner, 5 Dec: his phone showed empty cards and nothing reached the log): one events_log row, kind
   `client_error`, of what the phone saw (its reason and address, capped; never a token or a PIN). Nothing else is written. because: site.holds */
function postClientError_(body) {
  const cap = (x, n) => S(x).replace(/token=[^&\s]*/gi, 'token=…').slice(0, n);
  recordEvent_(S(body && body.personId).slice(0, TAG_MAX) || 'guest', 'client_error', cap(body && body.what, LINE_MAX), cap(body && body.at, LINE_MAX), { ua: cap(body && body.ua, LINE_MAX) });
  return jsonOut({ success: true });
}
