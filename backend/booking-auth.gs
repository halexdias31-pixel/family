
/* CAN THIS PERSON SIGN IN AT ALL: is there a PIN in the cell. */
function hasPin_(r) { return !!(r && S(r.pin)); }

/* ---------- A PIN IS STORED SALTED AND HASHED (Y9, owner 30 Nov): `h1$<salt>$<sha256(pepper|salt|pin)>`. The pepper is a
   script property, never on the sheet, so a copy of the people tab alone gives no PIN back; a 4-digit PIN without it is 10,000 guesses. */
const PIN_HASH_TAG = 'h1$';
/* One stored property holds at most this many characters of a backup. § */
const AUTH_STORE_ = { chunk: 8000 };
function authPepper_() {
  const p = authProps_();
  let v = p.getProperty('PIN_PEPPER');
  if (v) return v;
  /* MADE ONCE, UNDER THE SCRIPT LOCK: two first requests making two peppers would lock out whoever was hashed with the lost one. */
  /* (through the one write lock, so its hold is noted like every other: write-lock.gs) */
  return withWriteLock_(() => { const w = p.getProperty('PIN_PEPPER'); if (w) return w; const k = secretKey_(); p.setProperty('PIN_PEPPER', k); return k; }, { block: true, keepPayload: true });
}
function authPinHashed_(cell) { return typeof cell === 'string' && cell.indexOf(PIN_HASH_TAG) === 0; }
function authPinHashWith_(salt, pin) { return PIN_HASH_TAG + salt + '$' + authDigest_(authPepper_() + '|' + salt + '|' + S(pin)); }
function authPinHash_(pin) { return authPinHashWith_(Utilities.getUuid().replace(/-/g, ''), pin); }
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
  const t = readKind_('person');
  if (t.headers.indexOf('pin') === -1) return { error: text_('msg-the-people-tab-has-no-pin') };
  const todo = t.rows.filter(r => S(r.pin) && !authPinHashed_(r.pin));
  const sure = todo.filter(r => typeof r.pin !== 'number' || String(r.pin).length < 4);
  const left = todo.length - sure.length;
  if (!sure.length) return { hashed: 0, already: t.rows.filter(r => authPinHashed_(r.pin)).length, leftForSignIn: left };
  authPepper_();
  const backup = JSON.stringify(sure.map(r => [pidOf_(r), typeof r.pin === 'number' ? 'n' + r.pin : S(r.pin)]));
  const tag = 'PIN_BACKUP_' + Date.now();
  const props = {};
  for (let i = 0, n = 0; i < backup.length; i += AUTH_STORE_.chunk, n++) props[tag + '_' + n] = backup.slice(i, i + AUTH_STORE_.chunk);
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
    const pid = pidOf_(r);
    Object.keys(tags).forEach(tag => {
      const parts = tags[tag], list = JSON.parse(parts.join('')), keep = list.filter(x => x[0] !== pid);
      if (keep.length === list.length) return;
      parts.forEach((_, n) => p.deleteProperty(tag + '_' + n));
      if (!keep.length) return;
      const text = JSON.stringify(keep), put = {};
      for (let i = 0, n = 0; i < text.length; i += AUTH_STORE_.chunk, n++) put[tag + '_' + n] = text.slice(i, i + AUTH_STORE_.chunk);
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

