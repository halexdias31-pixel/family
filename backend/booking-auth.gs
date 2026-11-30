
/* CAN THIS PERSON SIGN IN AT ALL: is there a PIN in the cell. */
function hasPin_(r) { return !!(r && S(r.pin)); }

/* ---------- A PIN IS STORED SALTED AND HASHED (Y9, owner 30 Nov): `h1$<salt>$<sha256(pepper|salt|pin)>`. The pepper is a
   script property, never on the sheet, so a copy of the people tab alone gives no PIN back; a 4-digit PIN without it is 10,000 guesses. */
const PIN_HASH_TAG = 'h1$';
function authPepper_() {
  const p = authProps_();
  let v = p.getProperty('PIN_PEPPER');
  if (v) return v;
  /* MADE ONCE, UNDER THE SCRIPT LOCK: two first requests making two peppers would lock out whoever was hashed with the lost one. */
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    v = p.getProperty('PIN_PEPPER');
    if (!v) { v = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('PIN_PEPPER', v); }
  } finally { lock.releaseLock(); }
  return v;
}
function authPinHashed_(cell) { return typeof cell === 'string' && cell.indexOf(PIN_HASH_TAG) === 0; }
function authPinHashWith_(salt, pin) { return PIN_HASH_TAG + salt + '$' + authDigest_(authPepper_() + '|' + salt + '|' + S(pin)); }
function authPinHash_(pin) { return authPinHashWith_(Utilities.getUuid().replace(/-/g, '').slice(0, 16), pin); }
function authPinMatch_(cell, given) {
  const salt = String(cell).slice(PIN_HASH_TAG.length).split('$')[0];
  return !!salt && authSame_(cell, authPinHashWith_(salt, given));
}
/* A LONGER PIN TYPED counts as its first four (owner, 10 Nov), so the four are what is stored. */
function authPinNorm_(pin) { const p = S(pin); return /^\d{5,8}$/.test(p) ? p.slice(0, 4) : p; }

/* SET OR CHANGE A PIN: only ever its hash reaches the sheet. */
function authSetPin_(t, r, pin) { setCell(t, r, 'pin', authPinHash_(authPinNorm_(pin))); }

function authCheckPin_(t, r, pin) {
  const given = S(pin), cell = r ? r.pin : '', have = S(cell);
  if (!given || !have) return false;
  if (authPinHashed_(cell)) {
    const ok = authPinMatch_(cell, given) || (/^\d{5,8}$/.test(given) && authPinMatch_(cell, given.slice(0, 4)));
    if (ok) authPinBackupDrop_(r);
    return ok;
  }
  /* A ROW NOT YET HASHED (`hashPins` not run, or a number cell it could not read for sure): the old compare, and the PIN that matched is
     hashed in its place. THE SAME SECRET, NOT A CHANGE: the throttle and the sessions do not move. */
  const ok = authSame_(have, given)
    || (/^\d{5,8}$/.test(given) && authSame_(have, given.slice(0, 4)))
    || authPinLost_(r, given);
  if (ok) { try { authSetPin_(t, r, given); } catch (err) { /* the hashed form is a nicety here; the old one still signs in */ } }
  return ok;
}

/* ---------- THE MIGRATION (`?run=hashPins`): every plain PIN on the people tab becomes its hash. A backup of the plain cells goes first
   into script properties (never the sheet); each person's line goes at their first hashed sign-in. A re-run finds nothing plain and does
   nothing. A number cell of four or more digits may have lost a leading zero, so it is left to hash itself at its owner's next sign-in. */
function hashPins_() {
  const t = read(TAB.people);
  if (t.headers.indexOf('pin') === -1) return { error: 'The people tab has no pin column.' };
  const todo = t.rows.filter(r => S(r.pin) && !authPinHashed_(r.pin));
  const sure = todo.filter(r => typeof r.pin !== 'number' || String(r.pin).length < 4);
  const left = todo.length - sure.length;
  if (!sure.length) return { hashed: 0, already: t.rows.filter(r => authPinHashed_(r.pin)).length, leftForSignIn: left };
  authPepper_();
  const backup = JSON.stringify(sure.map(r => [S(r.person_id), typeof r.pin === 'number' ? 'n' + r.pin : S(r.pin)]));
  const tag = 'PIN_BACKUP_' + Date.now();
  const props = {};
  for (let i = 0, n = 0; i < backup.length; i += 8000, n++) props[tag + '_' + n] = backup.slice(i, i + 8000);
  authProps_().setProperties(props);
  let hashed = 0;
  sure.forEach(r => {
    const plain = typeof r.pin === 'number' ? String(r.pin).padStart(4, '0') : S(r.pin);
    setCell(t, r, 'pin', authPinHash_(authPinNorm_(plain)));
    hashed++;
  });
  clearCache();
  return { hashed: hashed, backup: tag, leftForSignIn: left };
}

/* ONE PERSON'S BACKED-UP PIN DROPPED at their first sign-in against the hash (owner, 30 Nov: the proof it works for them; nothing manual);
   a backup left empty is deleted whole. */
function authPinBackupDrop_(r) {
  try {
    const p = authProps_(), all = p.getProperties(), tags = {};
    Object.keys(all).filter(k => k.indexOf('PIN_BACKUP_') === 0).forEach(k => { const m = /^(PIN_BACKUP_\d+)_(\d+)$/.exec(k); if (m) (tags[m[1]] = tags[m[1]] || [])[+m[2]] = all[k]; });
    const pid = S(r && r.person_id);
    Object.keys(tags).forEach(tag => {
      const parts = tags[tag], list = JSON.parse(parts.join('')), keep = list.filter(x => x[0] !== pid);
      if (keep.length === list.length) return;
      parts.forEach((_, n) => p.deleteProperty(tag + '_' + n));
      if (!keep.length) return;
      const text = JSON.stringify(keep), put = {};
      for (let i = 0, n = 0; i < text.length; i += 8000, n++) put[tag + '_' + n] = text.slice(i, i + 8000);
      p.setProperties(put);
    });
  } catch (err) { /* the backup is a safety copy; the sign-in stands */ }
}

/* THE WHOLE BACKUP DROPPED (`?run=forgetPinBackup`), kept for an admin who wants it gone sooner. */
function forgetPinBackup_() {
  const p = authProps_(), gone = Object.keys(p.getProperties()).filter(k => k.indexOf('PIN_BACKUP_') === 0);
  gone.forEach(k => p.deleteProperty(k));
  return { dropped: gone.length };
}

function authResetGet_(r) {
  let held = null;
  try { held = JSON.parse(authProps_().getProperty(authResetKey_(r)) || 'null'); } catch (err) { /* a malformed stored value counts as absent */ }
  if (!held || !authHeldHash_(held) || N(held.until) < Date.now()) return null;
  return held;
}

/* THE ROW A SIGN-IN LINK BELONGS TO, by its key and nothing else: § */
function authResetFind_(key) {
  const want = S(key);
  if (!want) return null;
  try {
    const all = authProps_().getProperties();
    const hit = Object.keys(all).filter(k => k.indexOf('AUTH_RESET_') === 0).map(k => {
      let held = null;
      try { held = JSON.parse(all[k]); } catch (err) { /* a malformed stored value counts as absent */ }
      return { owner: k.slice('AUTH_RESET_'.length), held: held };
    /* `e`, NOT `x`: `check-columns` reads `x.<word>` as a sheet row's column, and `held` is not one. */
    }).find(e => e.held && S(e.held.key) && authSame_(S(e.held.key), want));
    if (!hit || !authHeldHash_(hit.held) || N(hit.held.until) < Date.now()) return null;
    return hit;
  } catch (err) { return null; }
}

/* THE EMAILED PIN IS HELD ONLY AS ITS HASH (owner, 30 Nov); one held before that, as digits, is read as its hash. */
function authHeldHash_(held) {
  if (!held) return '';
  if (S(held.hash)) return S(held.hash);
  return S(held.pin) ? (held.hash = authPinHash_(authPinNorm_(held.pin))) : '';
}

/* DOES `given` MATCH THE EMAILED PIN — and if it does, it becomes the PIN (`authResetTake_`). § */
function authResetUse_(t, r, given, locked) {
  const held = authResetGet_(r);
  if (!held || held.dead) return false;
  if (S(given) && authPinMatch_(authHeldHash_(held), authPinNorm_(given))) return authResetTake_(t, r, held);
  if (locked) {
    held.misses = N(held.misses) + 1;
    /* RETIRED, NOT THROWN AWAY, WHEN THERE IS A LINK BESIDE IT — see the note over `authResetKey_`. */
    if (held.misses >= AUTH.RESET_MISSES) {
      if (S(held.key)) { held.dead = true; authResetPut_(r, held); } else authResetDrop_(r);
    } else authResetPut_(r, held);
  }
  return false;
}

/* THE EMAILED PIN, USED — typed back (`authResetUse_`) or by its link (`pinLink`). One body, so the two
   cannot drift: the link is the same proof, only one nobody can guess. Answers `{ childrenHeld }`. */
function authResetTake_(t, r, held) {
  /* A PIN EMAILED BEFORE PINs WERE FOUR DIGITS becomes its first four, the PIN the keypad can type. */
  setCell(t, r, 'pin', authHeldHash_(held));
  /* THE OLD PIN'S GUESSES SAY NOTHING ABOUT THIS ONE — `authClearThrottle_`'s own argument. */
  authClearThrottle_(t, r);
  authResetDrop_(r);
  /* ---------- EVERY OTHER SESSION ENDS, WHATEVER STATE THE ROW IS IN § */
  authEndSession_(t, r);
  /* ---------- AND A CHANGE OF ADDRESS LEFT WAITING IS CANCELLED § */
  const moving = S((authMoveGet_(r) || {}).to);
  authMoveDrop_(r);
  /* ---------- AND USING IT PROVES THE ADDRESS IT WENT TO § */
  const kept = (S(held.to) && norm(held.to) === norm(r.email) && addressPending_(r)) ? authTakeBack_(t, r) : 0;
  return { childrenHeld: kept, moveDropped: moving };
}
