/* post-admin.gs: doPost's handlers for phone notifications, the inbox, records, errors, staff, the digest and site words (1130).
   Named in `postActions_()`, dopost.gs, after its gate; § notes: docs/notes/backend/dopost.gs.md. */

/* checker ticks (1050) */

/* ---------- AN ERROR FROM A PHONE (O5): counted on its row, and its first sighting is one note for Claude ---------- */
function postClientError_(body) { return jsonTry_(() => clientError_(body)); }
function postHealthLog_(body) { return jsonTry_(() => healthLog_(body)); }

/* ONE WRAPPER FOR A HANDLER THAT MAY THROW: its reply as JSON, or the error said after `said`. */
function jsonTry_(run, said) {
  try { return jsonOut(run()); } catch (err) { return jsonOut({ error: S(said) + S(err && err.message || err) }); }
}









/* ---------- THE SUNDAY PARENT EMAIL RETIRED (owner, 1 Dec): its two buttons say so. because: should.grow (a retired email says so to the person who presses it) */
function postDigestPreview_() { return jsonOut({ success: false, message: text_('msg-the-sunday-parent-email-is-retired') }); }
function postDigestSendNow_() { return jsonOut({ success: false, message: text_('msg-the-sunday-parent-email-is-retired') }); }

/* ---------- "SHOW PIN" ON A PERSON'S CARD (452): the gate already wanted an admin; asked again of the token's row by rank. */
/* because: word:shows (a PIN shown only to an admin) */
function postPinShow_(body, action, began) {
  const me = findPerson('', S(body.personId));
  if (!me || !rankAtLeast_(me, 'admin')) return refuse_('err-not-authorised', 'not-allowed');
  const who = S(body.targetId) ? findPerson('', S(body.targetId)) : null;
  if (!who || key(who.person_id) !== key(body.targetId)) return jsonOut({ error: text_('msg-nobody-by-that-id-is-on') });
  /* A CELL THE SHEET MADE A NUMBER lost its leading zeros (`authPinLost_`); four digits are put back. */
  /* A HASHED PIN (Y9) cannot be shown: the answer says so, and a new one is sent by "Forgotten your PIN?" or set by its owner. */
  if (authPinHashed_(who.pin)) return jsonOut({ success: true, pin: '', said: text_('msg-pin-kept-secret-stored-hashed-send') });
  const pin = typeof who.pin === 'number' ? String(who.pin).padStart(4, '0') : S(who.pin);
  return jsonOut(pin ? { success: true, pin } : { success: true, pin: '', said: 'No PIN' });
}

/* ---------- EDIT WORDS IN PLACE (497): `set: {key: text}` and `reset: [key]` merged into config's one `words` row ---------- */
/* `postWordsSave_` WAS HERE: saved by the one generic save (items.gs itemSave_, kinds.json `cells`.words). */


/* THE BUSINESS PROFILE'S ROWS (owner, 28 Nov): admin only, by the item table and here; `set` writes POLICY_KEYS only, an empty one reads. */
/* The answer is the rows themselves (the address whole), for the admin's form; the payload carries only `policyContacts_`. */
/* `postBusinessSave_` WAS HERE: saved by the one generic save (items.gs itemSave_, kinds.json `cells`.business). */

/* A PERSON FACT (kinds.json person.facts): admin only by PERMISSIONS; one row appended, `what` from PERSON_FACT_KEYS, as_of today unless given. */
/* `postFactSet_` WAS HERE: a fact is the one generic save, appended (items.gs itemSave_, kinds.json stored.fact). */
