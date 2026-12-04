/* post-signin.gs: doPost's handlers for signing up and in, and PINs, cut from post-account.gs along that seam.
   Named in `postActions_()`, dopost.gs, after its gate; § notes: docs/notes/backend/dopost.gs.md. */










function postVerifyLogin_(body, action, began) {
  const t0 = read(TAB.people);
  /* `probe` WITH NO PIN: only whether an account answers to the name or email, so Find's PIN step can offer Make an account (owner, 15 Nov). */
  /* No PIN is checked and no attempt is counted; it says no more than forgotPin's refusals already do. */
  if (body.probe === true) {
    const typed = S(body.email || body.name), m = norm(typed).replace(/^@+/, '');
    const n = !m ? 0 : m.indexOf('@') === -1 ? handleRows_(t0.rows, typed).length + handleWasRows_(t0.rows, typed).length
      : t0.rows.filter(x => norm(x.email) === m).length;
    return jsonOut({ success: false, probe: true, known: n > 0 });
  }
  /* ---------- A HANDLE AND A PIN, AND NOTHING ELSE (owner, Mark 1) */
  /* A LEADING `@` IS DROPPED, because every card on the site prints a handle as `@halex_kind42`
     and that is what somebody copies. No address starts with one, so nothing else changes. */
  const mail = norm(body.email || body.name).replace(/^@+/, '');
  /* ---------- A PERSON WITH NO ADDRESS SIGNS IN WITH THEIR HANDLE § */
  /* THROUGH `handleRows_`, the one reader `forgotPin` uses too — which also lets a long first
     name be spelled out where the handle keeps nine letters of it. */
  /* AND A HANDLE SOMEBODY HAD BEFORE (342), asked only when nobody has it NOW — a current handle
     always wins, so an old one can never sign in a different person who holds it today. */
  if (mail.indexOf('@') === -1) {
    let byHandle = handleRows_(t0.rows, body.email || body.name);
    const old = byHandle.length ? [] : handleWasRows_(t0.rows, body.email || body.name);
    if (old.length) byHandle = old;
    /* A CHILD DOES NOT SIGN IN ALONE, FOR NOW (owner, Mark 1). */
    if (byHandle.length === 1 && isChild_(byHandle[0])) return jsonOut({ success: false, why: 'child', error: text_('msg-child-not-alone') });
    if (byHandle.length === 1) return signInRow_(t0, byHandle[0], body, 'handle',
      old.length ? handleWasEntry_(byHandle[0], body.email || body.name) : '');
    if (byHandle.length > 1) {
      return jsonOut({ success: false,
        error: text_('msg-that-handle-is-on-more-than') });
    }
    return jsonOut({ success: false, why: 'not-an-email',
      /* NO EXAMPLE HANDLE (342): § */
      error: text_('msg-sign-in-with-the-email-on') });
  }
  /* HANDLE AND PIN ONLY (owner, Mark 1): an email address does not sign in. */
  return jsonOut({ success: false, why: 'handle-only', error: text_('msg-sign-in-with-handle') });
}






