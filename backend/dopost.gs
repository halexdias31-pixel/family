/* @family. — 70_doPost.gs (8 of 8) EVERY ACTION. § */



/* The part of signing in that comes after the row has been found, shared by the address door and the
   handle door so the two cannot drift: no PIN set, the lock, the PIN, the unconfirmed address, the
   session. See `verifyLogin`. */
/* HOW LONG A LOCK LASTS, IN THE ASKER'S WORDS (one sentence per count, never English joined onto a translation). because: persons */
function pinsWaitSaid_(n) { return n === 1 ? text_('too-many-wrong-pins-wait-one') : text_('too-many-wrong-pins-wait', { n }); }

function signInRow_(t0, r, body, by) {
  /* NO FORGOTTEN-PIN FEATURE (owner, 9 Dec): a row with no PIN is given one by the owner, on its card. */
  if (!hasPin_(r)) return jsonOut({ success: false, why: 'no-pin',
    error: text_('sign-no-pin') });
  /* LOCKED IS ANSWERED BEFORE THE PIN IS LOOKED AT, so guessing costs the same whether the
     guess was right or not — a lock that only applies to wrong answers tells a guesser when
     they have found the right one. */
  /* AND IT SAYS HOW LONG. § */
  const wait = authWaitMins_(r);
  if (wait > 0) return jsonOut({ success: false,
    error: pinsWaitSaid_(wait) });
  /* HASHED, AND OLD ROWS MOVED ACROSS AS THEY ARRIVE — see `authCheckPin_`. */
  const pinOk = timed_('pin', () => authCheckPin_(t0, r, body.pin));
  if (!pinOk) {
    authWrong_(t0, r);
    /* ---------- A WRONG ADDRESS AND A WRONG PIN SAY DIFFERENT TASKS NOW § */
    return jsonOut({ success: false, why: 'wrong-pin',
      /* `by` IS WHICH DOOR WAS USED, not whether the row has an address: § */
      error: (by ? by === 'handle' : !norm(r.email)) ? text_('msg-wrong-pin-handle') : text_('msg-wrong-pin-email') });
  }
  /* ---------- A ROW WITH NO ID IS GIVEN ONE BEFORE A SESSION IS MADE FOR IT § */
  if (!pidOf_(r)) {
    const id = newId_('P');
    if (!setCell(t0, r, colName_('personId'), id)) {
      return jsonOut({ success: false, why: 'server',
        error: text_('msg-your-details-are-right-but-this') });
    }
  }
  /* WHO ELSE IS WRITING, under `debugTiming` only (31 Dec: the session write waited 9 s right after a deploy): the write lock's holder now and the
     longest recent hold (write-lock.gs notes), so a slow sign-in names what it queued behind */
  if (READ_LOG_) READ_LOG_.push(['(holders: now ' + (lockNowSaid_() || 'none') + '; longest ' + (lockLongSaid_() || 'none') + ')', 0]);
  SIGN_IN_WRITES_ = {}; /* (the event row held for the session's write: constants.gs) */
  timed_('event', () => recordEvent_(pidOf_(r), 'sign-in', by || 'email', 'people:' + pidOf_(r), {}, true));
  /* NOT A NEW LEDGER (sign-in profile, 10 Dec): this row changed the file's time, and every viewer's kept payload is keyed on that time
     (core.gs ledgerStamp_), so each sign-in threw every kept payload away and the next open, this one's included, built it again. No payload
     reads a sign-in row, so it is the backend's own write, as a tick is. because: should.now */
  ledgerOwnWrite_();
  try { const tok = timed_('session', () => authNewSession_(t0, r)); return timed_('reply', () => loginEntryFor_(r, tok, null)); }
  catch (err) {
    return jsonOut({ success: false, why: 'server',
      error: text_('msg-your-details-are-right-but-signing', { v1: String(err && err.message || err) })});
  }
  /* (a row still held, the session not made: written alone) */
  finally { if (SIGN_IN_WRITES_ && Object.keys(SIGN_IN_WRITES_).length) { const w = SIGN_IN_WRITES_; SIGN_IN_WRITES_ = null; try { if ((w.rows || []).length) sessPending_('', '', w.rows); } catch (e) { /* the row is extra */ } } SIGN_IN_WRITES_ = null; }
}

/* ---------- THE CONFIRMATION LINK, TO AN ACCOUNT'S OWN ADDRESS § */
function linkMail_(r, token, asParent) {
  const said = S(r.handle) ? '@' + S(r.handle) : '';
  /* THE WORDS ARE data/settings/words.json `mail-confirm-*`; the parent's next step is the link's second half (`confirmFirst_`). */
  accessMail_(S(r.email), 'mail-confirm', { first: firstNameOf_(r), link: siteLink_('verify', token),
    handleSaid: said ? text_('mail-confirm-or-handle', { handle: said }) : '' }, asParent ? text_('mail-confirm-parent-next') : '');
}

function doPost(e) {
  requestFresh_(); quotaHold_();
  try { ledgerId_(); } catch (err) { /* reported where a sheet is opened */ }
  /* WHEN THIS REQUEST BEGAN, handed to every handler beside its body (docs/history/350). */
  const began = Date.now();
  try {
    /* Nothing carried over from whoever asked last. Apps Script reuses an instance between
       requests, so a miss left in the list would be reported against the next person. */
    WRITE_MISSES = [];
    READ_LOG_ = null;
    /* NOT SET HERE. It used to be, on the grounds that a POST is a write — and `messages` is a POST that reads an inbox, which meant opening that widget threw the § */
    POST_WROTE = false;
    /* A WRITE READS ITS SETTINGS FROM THE SHEET (core.gs settingsKept_). */
    SETTINGS_KEPT_ON_ = false;
    /* NOBODY YET — the last request's viewer is not this one's (`NET_VIEWER_`, constants.gs). */
    NET_VIEWER_ = null;
    /* SIRI'S WRITES (post-account.gs docketAddress_): a form POST to the private address (`?docket=<token>`, body `do=tick` or `do=add&words=…`)
       is answered as plain text, never as the site's JSON. */
    if (e && e.parameter && e.parameter.docket != null) { JSONP_CB = ''; return docketAddress_(e.parameter, true); }
    const body = JSON.parse(e.postData.contents);
    if (typeof fetchCaller_ === 'function') fetchCaller_(body);   /* (a check may load dopost.gs without fetch-site.gs) */
    var action = S(body.action);
    STORE_WHOLE_ = action === 'verifyLogin' && S(body.payload) === '1'; /* a sign-in that carries the payload reads the store tab once (core.gs storeImg_) */
    /* `debugTiming`: the same run, answered with where its time went (each tab read, and the whole) in place of its entry. */
    /* WITH `payload: 1` THE WHOLE SIGN-IN (owner, 10 Dec: 15 s live): the payload and its asks timed too, and how big the entry was. */
    if (body.debugTiming) { READ_LOG_ = []; SCRIPT_CACHE_ = null; ROW_CACHE_ = null; PROPS_FACADE_ = null; /* (asked again, timed: core.gs svcTimed_) */ try { fnTimed_(); } catch (err) { /* untimed */ } const out = timed_('action', () => postRun_(body, action, began)); /* (the whole action, any action: 28 Dec, read live as session work, which a call with no token never does, booking.gs authWhoIs_) */
      const all = S(body.payload) === '1' ? timed_('payload', () => signInWithPayload_(body, action, out)) : out;
      try { fnTimedSaid_(); } catch (err) { /* unsaid */ }
      try { storeImgKeep_(); } catch (err) { /* said below as not kept */ } /* (kept here, not after, so this answer says whether it was: core.gs) */
      const c = all && all.getContent ? S(all.getContent()) : '';
      return jsonOut({ version: BACKEND_VERSION, ms: Date.now() - began, token: ((/"token":"([^"]+)"/.exec(c) || [])[1] || ''), /* (the caller's own new session, so it can sign it out) */ reads: READ_LOG_, ok: /"success":true/.test(c), bytes: c.length, cached: /"cached":true/.test(c) }); }
    /* IN THE ASKER'S LANGUAGE (js/store.js apiSend_ sends the phone's): every word the answer says (text_) is in it. tools/checks/backend-lang.js */
    return inLang_(S(body.lang), () => signInWithPayload_(body, action, postRun_(body, action, began)));
  } catch (err) {
    alarm_('a save failed (' + S((typeof action !== 'undefined' && action) || '?') + '): ' + err);
    return jsonOut({ error: err.toString() });
  } finally { try { storeImgKeep_(); } catch (err) { /* the next request reads the sheet */ } quotaFlush_(); } /* (core.gs: the store's image kept for the next) */
}

/* ONE ROUND TRIP AFTER SIGN-IN (owner, 10 Dec: signed in, the site was slow; live: the PIN answered in 5.8 s, then the payload came
   10.5 s later, two Apps Script requests one after the other): a `verifyLogin` sent with `payload: 1` (js/sign.js) that signs in carries the
   signed-in payload, its asks with it (doget.gs doGet `asks=1`), built in this same request from the rows sign-in already read, so the page
   draws from it and never asks again. A payload that fails leaves the sign-in entry as it was (the site then loads as before). because: should.now */
function signInWithPayload_(body, action, out) {
  if (action !== 'verifyLogin' || S(body.payload) !== '1' || !out || typeof out.getContent !== 'function') return out;
  const raw = String(out.getContent());
  let d = null; try { d = JSON.parse(raw); } catch (err) { return out; }
  if (!d || !d.success || !d.token || !d.personId) return out;
  let pay = '';
  try { pay = String(doGet({ parameter: Object.assign({ person: S(d.personId), token: S(d.token), asks: '1' }, body.debugTiming && !body.kept ? { warm: '1' } : {} /* (`kept: 1` with debugTiming: the kept copy asked, as a real sign-in does, and why it missed said) */) /* timed: the build itself, never the kept copy */, keepRead: true }).getContent()); } catch (err) { return out; }
  if (!/^\{[\s\S]*\}$/.test(pay) || /^\{"error"/.test(pay)) return out;
  return jsonRaw_(raw.slice(0, -1) + ',"payload":' + pay + '}');
}
/* ONE ACTION RUN THROUGH THE ONE GATE, the net and its handler: doPost's, and doGet's asks laid on the payload (doget.gs getAsks_). */
function postRun_(body, action, began) {
  /* AN OLD NAME (kinds.json posts.items `was`: a page or a waiting outbox save from before 9 Dec) is read as its kind:verb, through the one door and its gate. */
  /* THE ACTION'S GLOSSARY NAME (owner, 20 Dec): `task` (with `task` for its kind) read as the one door before the gate. */
  /* THE GLOSSARY NAMES (owner, 20 Dec): a door call says its kind as `what`, a mode call its task as `task`; saves queued before say `item`.
     An event's own `what` is never taken for its task (only a door call's is). */
  if (action === 'task') { const k = body.door ? (body.what || body.item) : (body.item !== undefined ? body.item : body.task); body = Object.assign({}, body, { action: 'item', item: k }); action = 'item'; }
  const folded = Object.prototype.hasOwnProperty.call(doorFolded_(), action) ? doorFolded_()[action] : '';
  if (folded) { body = Object.assign({}, body, { action: 'item', item: folded.split(':')[0], door: folded.split(':')[1] }); action = 'item'; }
  /* ONE GATE, before anything runs. § */
  const denied = accessDenied(action, body);
  /* A DEAD SESSION SAYS SO IN A WORD THE PHONE CAN READ. § */
  if (denied) return jsonOut(denied === text_('err-sign-in-again')
    ? { error: denied, why: 'signed-out' } : { error: denied });
  /* ---------- WHO THE ENTRY IS FOR (342) § */
  {
    const need = permNeed_(action);
    netViewerSet_(need === 'self' ? findPerson('', S(body.personId)) : authWhoIs_(body.token));
  }

  /* EVERY ACTION BY NAME (1130): the handlers live in backend/post-*.gs; one that returns nothing is an unknown action, as the old chain was. */
  const actions = postActions_();
  if (Object.prototype.hasOwnProperty.call(actions, action)) {
    const out = (o => (typeof jsonNow_ === 'function' ? jsonNow_(o) : o))(actions[action](body, action, began)); /* (an answer kept inside a lock, netted at last: core.gs jsonLater_) */
    /* A HANDLER MAY ANSWER WITH ITS ENTRY ITSELF (step 6): sent as JSON here, as jsonOut would have. */
    if (out !== undefined) return out && typeof out.getContent === 'function' ? out : jsonOut(out);
  }

  return jsonOut({ error: text_('msg-unknown-action-2', { v1: action })});
}

/* WHICH HANDLER EACH ACTION RUNS (1130). Built when asked, not a top-level value, so file load order never matters. */

/* ---------- THE ENTRY A SIGNED-IN PERSON GETS § */
/* EVERY BOX ON THE SETTINGS FORM OPENED EMPTY, AND SAVING ONE EMPTIED THE SHEET TO MATCH. § */
function profileOf_(r) {
  const avail = availSet(tutorAvail_(r)); /* the gaps in their Docket (owner, 29 Nov), shown, never typed */
  /* The qualifications are rows on a tab of their own, read once (the library cards are Archive entries now, owner 27 Nov). */
  const photos = photosOut(r.photos);
  const jobs = jobsOut(r.jobs);
  const quals = qualsOut(r);
  /* ---------- AND THE DATE OF BIRTH, WHICH WAS BEING SENT AS A JAVASCRIPT DATE STRING § */
  const dob = dobOut(r[colName_('dateOfBirth')]);
  const out = {};
  PROFILE_EDITABLE.concat(PROFILE_READONLY).forEach(f => {
    out[f] = f.match(AVAIL_SLOT_RE) ? (avail[f] ? 'TRUE' : '')
           : PHOTO_FIELD.test(f) ? photos.photos
           : JOB_FIELD.test(f) ? jobs.jobs
           : QUAL_FIELD.test(f) ? S(quals[f])
           : f === 'venues_ok' ? placesFor_(r, placesTab_().rows).join(', ')
           : f === colName_('dateOfBirth') ? S(dobIn(dob))
           /* ---------- AND AN EXAM DATE AS `yyyy-mm-dd`, WHICH IS WHAT THE PICKER CAN HOLD § */
           : DATE_COLS.indexOf(f) !== -1 ? isoDate_(r[f])
           : S(r[f]);
  });
  /* THE THREE BOXES ARE SENT AS WELL AS THE CELL. § */
  DOB_FIELDS.forEach(f => { out[f] = S(dob[f]); });
  const ph = phoneOut(r.phone);
  PHONE_FIELDS.forEach(f => { out[f] = S(ph[f]); });
  /* A NEW ADDRESS WAITING TO BE PROVED (`authMove*_`), or blank. § */
  /* THE UPLOADED INTRO VIDEO'S DRIVE ID, for the Photos card's player — written only by `videoPart`. */
  out[colName_('videoFile')] = S(r[colName_('videoFile')]);
  out.email_moving = S((authMoveGet_(r) || {}).to);
  /* WHICH EMAILS REACH THIS PERSON AND WHICH THEY HAVE TURNED OFF — `notifyOf_` in people.gs, the Notifications card's whole list. § */
  out.notify = notifyOf_(r);
  return out;
}

/* ---------- THE NAMES OF SOMEBODY'S OWN FAMILY, FOR THE SIGN-IN ENTRY AND FOR `myProfile` § */
function familyNamesOf_(r) {
  const meId = pidOf_(r);
  /* NO PARENTS, CHILDREN OR CLAIMS (owner, 9 Dec): the profiles shared with this person, by name. */
  const out = { shared: sharedProfiles_(meId).map(x => nameFor_(x)) };
  out.kids = out.shared.length ? out.shared : typedKids_(r).map(k => k.shown);
  return out;
}

/* `extra` IS WHAT ONE DOOR HAS TO SAY THAT THE OTHERS DO NOT — Google taking a PENDING row back
   (`googleLogin`). Laid over the entry, so the phone reads one shape whichever door it came through. */
function loginEntryFor_(r, token, extra) {
// 'parent'/'kid' are what the frontend calls client/student.
  /* THE ENTRY IS FOR THE PERSON SIGNING IN (342): § */
  netViewerSet_(r);
  /* `nameFor_`, EVEN FOR THEMSELVES — a child is called by their first name on their own screen too (the owner, 10 Oct: *"dont show children's last name"*), and it § */
  const out = { success: true, name: nameFor_(r),
                /* A TUTOR TICK THE BUSINESS HAS NOT SAID YES TO — see `LISTED_PENDING`. The phone
                   reads it for its staff test (`isTutorRole`) and for the line on the roles card. */
                tutorPending: tutorPending_(r),
                /* THE ADDRESS NOBODY HAS PROVED YET, or blank — see `pendingEmailOf_`. The phone draws
                   "we will email you once you open the link" and the held child card from it. */
                pendingEmail: pendingEmailOf_(r),
                /* WHO HOLDS THE SITE'S SETTINGS TASK (owner, 11 Dec: `holdsSite_`, never an address). */
                site: holdsSite_(r),
                /* THE SESSION. Sent once, at sign-in, and never again — the phone keeps it and
                   offers it on every request, and the sheet holds only its digest. */
                token: token || '',
                // The session's real identity from here on. Names are for logging in.
                personId: pidOf_(r),
                /* THE LANGUAGE THEY READ (js/shared-country.js lang_); blank is their browser's. because: word:reads */
                language: S(r.language).toLowerCase(),
                handle: S(r.handle),
                /* BOTH of them. `saveTodo` has been writing the docket to this column since it was built and the login entry only ever sent the notepad back — so every line § */
                /* NOT THE DOCKET (sign-in profile, 10 Dec): `todo` built every Docket row on each sign-in; the site reads it from the
                   payload's `docket:fetch` ask, never off this entry. */
                notepad: S(r.notepad),
                /* AND THE TIMETABLE, for the same reason: written by `saveTimetable` and read by
                   nothing until the sign-in entry carries it. */
                timetable: S(r.timetable),
                /* THE PHOTOGRAPH. Neither detail was in this entry, so the You screen has been falling back to a letter in a circle for everybody since the rewrite — it reads § */
                photo: S(r.photo),
                /* `ticks:` WAS HERE, counted off the document rows. § */
                /* The address, as the profile keeps it. */
                address: S(r.address), postcode: S(r.postcode),
                /* NOT `profile` (sign-in profile, 10 Dec): profileOf_ read every lesson, the Docket and the places on each sign-in, and the
                   site reads no `profile` off this entry; the account actions (post-account.gs) still send it. */
                /* THE TUTOR AGREEMENT — so the box draws ticked and locked on every phone the
                   person signs in on, not only the one they ticked it on. */
                agreementSignedAt: S(r[colName_('agreementSignedAt')]), agreementVersion: S(r[colName_('agreementVersion')]) };
  /* NOT THEIR FAMILY'S NAMES (live-check, 6 Dec): familyNamesOf_ asks seesWhom_, which walks every job's participants through the whole
     events log (3-5 s live) before the PIN was answered; the site reads none of parents/children/siblings/claims/kids off this entry, and
     `myProfile` and the payload's `family` still carry them. */
  /* ---------- `out.profile = {}` WAS HERE, AND IT THREW AWAY `profileOf_` TEN LINES AFTER USING IT § */
  /* NOT THE PAYLOAD'S PARTS (live-check, 6 Dec): entries, favourites, family and answers were sent here too, three more tab reads before
     the PIN was answered, and the site reads none of them off the entry (DATA, the payload asked for straight after, carries them). Sign-in
     reads only what the person's own row and the settings form need; tools/checks/sign-in-reads.js holds it there. because: should.now */
  /* THEIR BIRTHDAY'S THREE BOXES (owner, 22 Dec: an age rating hides a record from a person under it; js/shared-age.js reads them on the phone). */
  { const dob = dobOut(r[colName_('dateOfBirth')]); DOB_FIELDS.forEach(f => { out[f] = S(dob[f]); }); }
  if (extra) Object.assign(out, extra);
  return jsonOut(out);
}
/* ---------- ONE ROW PER PRESS, APPENDED § */
function entrysAppend_(pid, tasks, sent) {
  const t = readKindCols_('entry', [colName_('personId'), colName_('eventId')]);
  if (!t.sheet) return { error: text_('msg-the-sheet-has-no-submissions-tab') };
  const has = c => t.headers.indexOf(c) !== -1;
  const now = new Date(), nowMs = now.getTime();
  const sentMs = Math.floor(Number(sent));
  const skew = isFinite(sentMs) && sentMs > 0 ? nowMs - sentMs : 0;
  /* THIS PERSON'S PRESSES ALREADY ON THE SHEET, BY ID — once, not a scan of the whole tab per task. */
  const seen = {};
  t.rows.forEach(r => {
    if (key(pidOf_(r)) === key(pid) && eventIdOf_(r)) seen[eventIdOf_(r)] = r;
  });
  /* THE WHOLE OF A ROW ALREADY WRITTEN, read only when a retry needs its verdict and its time. */
  const whole = r => {
    if (r.key !== undefined) return r;
    const v = tabRows_(t.sheet, r._row, 1, t.headers.length)[0] || [];
    t.headers.forEach((h, i) => { if (h) r[h] = v[i]; });
    return r;
  };
  const pressedMs = r => answerAtMs_(r[colName_('pressedAt')]) || answerAtMs_(r[colName_('submittedAt')]);
  const saved = {};
  let wrote = 0;
  tasks.forEach(it => {
    const id = S(it && it.id);
    if (!ANSWER_ENTRY_ID.test(id)) return;
    const had = seen[id];
    if (had) { whole(had); saved[id] = { key: S(had.key), verdict: S(had.verdict), at: pressedMs(had) }; return; }
    const k = answerEntryKey_(S(it && it.key));
    if (!k || k.length > LINE_MAX) return;
    const verdict = S(it && it.verdict);
    if (!ANSWER_ENTRY_VERDICT.test(verdict)) return;
    const answer = it && it.answer !== undefined && it.answer !== null ? String(it.answer) : '';
    if (!answer.trim() || answer.length > ANSWER_TEXT_MAX) return;
    let at = Math.floor(Number(it && it.at));
    if (isFinite(at) && at > 0) at += skew;
    if (!isFinite(at) || at <= 0 || at > nowMs) at = nowMs;
    const iso = new Date(at).toISOString();
    /* TEXT, ALWAYS — the apostrophe is the sheet's own "this is text": `3/4` is otherwise a date, and an
       ISO time would come back a Date in whichever zone the file is set to. */
    const row = { person_id: pid, key: k, answer: "'" + answer, verdict: verdict, submitted_at: now };
    if (has('label')) row.label = attemptLabel_(it && it.label);
    if (has('words')) row.words = attemptWords_(it && it.words);
    if (has(colName_('eventId'))) row[colName_('eventId')] = id;
    if (has(colName_('pressedAt'))) row[colName_('pressedAt')] = "'" + iso;
    /* PHOTOS OF THE WORKING (501): Drive links, space-separated; only `markWorking` sends them. */
    if (has('photos') && it && it.photos) row.photos = S(it.photos).split(' ').filter(u => WORKING_LINK.test(u)).join(' ');
    /* NO AI MARKS AND NO AI FEEDBACK (owner, 7 Dec: all marking is mechanical, docs/derive.md "One marker"): nothing writes `feedback`. */
    const made = addRow(t, row);
    if (!made) return;
    /* THE ROW IN MEMORY HOLDS WHAT WAS MEANT, not the apostrophes — and its id, so a second task with the
       same id in this request is the same press. */
    made.answer = answer;
    made[colName_('eventId')] = id;
    made[colName_('pressedAt')] = iso;
    seen[id] = made;
    saved[id] = { key: k, verdict: verdict, at: has(colName_('pressedAt')) ? at : nowMs };
    wrote++;
  });
  return { saved: saved, wrote: wrote };
}

/* ---------- ONE ROW PER PERSON PER ANSWER, THE LATER EDIT WINNING § */
function answerAtMs_(v) {
  if (v instanceof Date) return isNaN(v) ? 0 : v.getTime();
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  /* A SLASHED DAY IS READ BY WHICH HALF CAN BE A MONTH, UK when either could: Date.parse reads US and NaNs "20/10/2026" (owner, 12 Nov). */
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T,]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(S(v).trim());
  if (m) {
    const a = +m[1], b = +m[2], us = a <= MONTH_NAMES.length && b > MONTH_NAMES.length; // because: word:time
    const d = new Date(+m[3], (us ? a : b) - 1, us ? b : a, +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
    return isNaN(d) ? 0 : d.getTime();
  }
  const t = Date.parse(S(v));
  return isNaN(t) ? 0 : t;
}

/* A QUESTION'S NAME AS A PARENT WILL READ IT, FROM WHATEVER THE PHONE SENT. § */
/* because: should.word (proper names: a question by its name as the person who looks after the child reads it) */
function attemptLabel_(v) {
  return S(v).replace(/<[^>]*>?/g, ' ').replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim()
    .slice(0, ATTEMPT_LABEL_MAX).trim();
}

/* A QUESTION'S WORDS AS A PARENT WILL READ THEM, FROM WHATEVER THE PHONE SENT. § */
function attemptWords_(v) {
  /* CUT FIRST, AND A TAG IS `<…>` WITH NO `<` INSIDE IT. § */
  return S(v).slice(0, ATTEMPT_WORDS_MAX * 4).replace(/\r\n?/g, '\n').replace(/<\/?[a-z][^<>]*>/gi, ' ')
    .replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim()
    .slice(0, ATTEMPT_WORDS_MAX).trim();
}

/* `adminIds_` WAS HERE — every admin's person id, for `markDone` (the action `submitAnswer` replaced) to
   retire their payloads by key. Nothing is retired any more (see `submitAnswer`), so nothing asks. */










