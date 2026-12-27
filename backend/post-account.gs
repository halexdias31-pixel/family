/* post-account.gs: doPost's handlers for a person's own profile and small saves (1130); sign-in and PINs are post-signin.gs.
   Named in `postActions_()`, dopost.gs, after its gate; § notes: docs/notes/backend/dopost.gs.md. */

/* ---------- `orderPrints` WAS HERE, AND NOTHING EVER KNOCKED ON IT § */

/* --- small per-person saves -------------------------------------------------------------- */
function postSavePerson_(body, field, value) {
  const t = readKind_('person');
  const r = findPerson(S(body.name), S(body.personId));
  if (!r) return refuse_('err-no-that-person', 'not-found');
  if (t.headers.indexOf(field) < 0) {
    /* setCell returns false for a column that does not exist and says nothing. § */
    return jsonOut({ error: text_('msg-the-sheet-has-no-column-open', { v1: field }) });
  }
  setCell(t, r, field, value);
  return jsonOut({ success: true });
}

/* THE LANGUAGE A PERSON READS, chosen in their own settings (js/shell.js langPart_) and kept on their own record's `language`, once:
   only a BCP 47 tag (en, pt-BR; Intl.getCanonicalLocales), stored lower-case as the sign-in entry sends it. because: persons (each reads best in their own language) */

/* --- admin: read anyone's profile -------------------------------------------------------- */
/* ---------- YOUR OWN SETTINGS, READ FRESH § */
/* ---------- AND YOUR ROLES, WHICH WENT STALE THE SAME WAY § */
function postMyProfile_(body, action, began) {
  const me = findPerson('', S(body.personId));
  if (!me) return refuse_('err-no-account', 'not-found');
  return jsonOut(settingsOf_(me));
}
/* ---------- THE ADMIN'S LENS: SOMEBODY ELSE'S SETTINGS, IN THE SHAPE `myProfile` SENDS YOURS ----------
   `lensOpen` is admin-only in the permissions table; the gate refuses anybody else before this runs. */
function postLensOpen_(body, action, began) {
  const me = findPerson('', S(body.personId));
  if (!me || !holdsSite_(me)) return jsonOut({ error: text_('msg-only-an-admin-can-open-somebody') });
  const r = readKind_('person').rows.find(x => pidOf_(x) === S(body.targetId));
  if (!r) return refuse_('err-no-that-person', 'not-found');
  /* NO SECRETS: the PIN, its hash and the session token are never in this shape (`profileOf_` sends the editable details alone). */
  return jsonOut(settingsOf_(r));
}
/* WHO CHANGED SOMEBODY ELSE'S ROW: an events_log row (`lens`) of ids and the detail names, never the values. Not written for your own row. */
function lensLog_(me, r, action, fields) {
  if (!me || !r || pidOf_(me) === pidOf_(r)) return;
  recordEvent_(pidOf_(me), 'lens', action, 'people:' + pidOf_(r), { details: fields || [] });
}
/* ONE PERSON'S SETTINGS AS THE SETTINGS CARDS READ THEM: yours by `myProfile`, somebody else's by `lensOpen`. */
function settingsOf_(me) {
  /* AND THE NAMES, said as the sign-in entry says them — `nameFor_` and `familyNamesOf_`. § */
  /* AND THE HANDLE, which the business may have moved (342). */
  return Object.assign({ success: true, personId: pidOf_(me), name: nameFor_(me),
                   handle: S(me.handle),
                   profile: profileOf_(me),
                   agreementSignedAt: S(me[colName_('agreementSignedAt')]),
                   agreementVersion: S(me[colName_('agreementVersion')]),
                   tutorPending: tutorPending_(me),
                   /* AND WHETHER THE ADDRESS IS PROVED YET — stale on the phone exactly as the role was: § */
                   pendingEmail: pendingEmailOf_(me),
                   /* WHO HOLDS THE SITE'S SETTINGS TASK (owner, 11 Dec: `holdsSite_`): what the phone's may_('site') asks. */
                   site: holdsSite_(me) }, familyNamesOf_(me));
}

function postGetProfile_(body, action, began) {
  { const no = ownerOnly_(body); if (no) return no; }
  const r = findPerson(body.target);
  if (!r) return refuse_('err-no-that-person', 'not-found');
  const out = profileOf_(r);
  return jsonOut({ success: true, profile: out, name: fmtName_(r),
                   personId: pidOf_(r) });
}

/* --- profile writes ---------------------------------------------------------------------- */
/* WHICH PACKED AND OWN-TAB GROUPS THE FORM SENT, each only when this editor may write it. */
function profileSent_(fields, allowed, sent, HOUR) {
  /* NO AVAILABILITY GRID (owner, 29 Nov): a tutor's free hours are the gaps in their Docket (booking.gs tutorAvail_); no column, never written. */
  /* THE LIBRARY CARDS ARE ARCHIVE ENTRIES (owner, 27 Nov): a stale phone's lib boxes are never written. */
  const libSent   = false;
  const qualsSent = sent(QUAL_FIELD) && QUAL_FIELDS.some(f => allowed.indexOf(f) !== -1);
  const phoneSent = sent(PHONE_FIELD) && allowed.indexOf('phone') !== -1;
  const dobSent   = sent(DOB_FIELD) && allowed.indexOf(colName_('dateOfBirth')) !== -1;
  const photosSent = sent(PHOTO_FIELD) && PHOTO_FIELDS.some(f => allowed.indexOf(f) !== -1);
  const jobsSent = sent(JOB_FIELD) && JOB_FIELDS.some(f => allowed.indexOf(f) !== -1);
  /* THE VENUES ARE ON ANOTHER TAB — `placesWrites_` in core.gs says why there is no column here. */
  const placesSent = fields.venues_ok !== undefined && allowed.indexOf('venues_ok') !== -1;
  return { libSent, qualsSent, phoneSent, dobSent, photosSent, jobsSent, placesSent };
}

/* THE ROW AND WHO IS EDITING IT, or `fail` in words. */
/* `profileWho_` WAS HERE: whose profile is tasks.gs taskCellWhose_ (`whose: target`). */

/* A PACKED COLUMN OR AN OWN TAB THE SENT DETAILS NEED AND THE SHEET LACKS, in words, or "". */
function profileColumnsNo_(has, placeTab, phoneSent, dobSent, photosSent, jobsSent, qualsSent, libSent) {
  if (placeTab && placeTab.headers.indexOf(colName_('tutorsHappyHere')) === -1) {
    return ('The venues tab has no column for: tutors_happy_here. '
      + 'Open the site once as an admin to add it — nothing was saved.');
  }
  const packedMissing = [phoneSent && 'phone',
                         dobSent && colName_('dateOfBirth'), photosSent && 'photos', jobsSent && 'jobs']
    .filter(c => c && !has(c));
  if (packedMissing.length) {
    return text_('err-no-column-admin', { cols: packedMissing.join(', ') });
  }
  /* QUALIFICATIONS AND LIBRARY CARDS ARE ROWS ON TABS OF THEIR OWN now (see `SCHEMA.people`), so the question is whether the TAB is there — a tab `ensureSchema` § */
  const tabMissing = [qualsSent && !readKind_('fact').sheet && 'facts',].filter(Boolean);
  if (tabMissing.length) {
    return ('The spreadsheet has no tab called: ' + tabMissing.join(', ')
      + '. Open the site once as an admin to make it — nothing was saved.');
  }
  return '';
}

/* THE WANTED-ONLY VALUES AND THE REFUSED GROUPS; a refused group is spliced out of `wanted`. */
function profileRefused_(r, wanted, fields, iAmAdmin) {
  const priceAsked = {};
  wanted.forEach(f => { priceAsked[f] = fields[f]; });
  /* A REFUSED GROUP IS LEFT OUT AND NAMED, AND THE REST IS SAVED (620): the business's cut once kept a tutor's class size off the sheet. */
  const refused = [];
  const leaveOut = (list, why) => {
    list.forEach(f => { const i = wanted.indexOf(f); if (i !== -1) wanted.splice(i, 1); delete priceAsked[f]; });
    refused.push([list, S(why)]);
  };
  const priceNo = pricingRefusal_(r, priceAsked, iAmAdmin);
  if (priceNo) leaveOut(PRICING_FIELDS.filter(f => wanted.indexOf(f) !== -1), priceNo);
  const bossNo = managerRefusal_(r, priceAsked);
  if (bossNo) leaveOut([MANAGER_FIELD], bossNo);
  return { priceAsked: priceAsked, refused: refused };
}

/* THE REFUSALS THAT READ THE ROW AS IT STANDS: the stamp column, ages, hours, the address. Words, or "". */
function profileRowNo_(r, has, wanted, fields, priceAsked) {
  const priceMoved = pricingMoved_(r, priceAsked).length > 0;
  /* THE STAMP'S COLUMN IS CHECKED HERE NOW. § */
  if (priceMoved && !has(colName_('pricingChangedAt'))) {
    return text_('err-no-column-admin', { cols: colName_('pricingChangedAt') });
  }
  /* ---------- AND THE AGE RANGE, WHICH IS NOT THE QUOTE AND HAS NO CLOCK § */
  const ageNo = ageRefusal_(r, priceAsked);
  if (ageNo) return (ageNo);
  /* AND HOW LONG A SESSION IS — writable since docs/history/330, under the same two rules as the ages
     (`hoursRefusal_` in people.gs), asked of the same wanted-only object before anything is written. */
  const hoursNo = hoursRefusal_(r, priceAsked);
  if (hoursNo) return (hoursNo);
  /* ---------- AN ADDRESS IS WHAT SIGNS IN TO THIS ACCOUNT § */
  if (wanted.indexOf('email') !== -1 && fields.email !== undefined) {
    if (!norm(fields.email) && norm(r.email)) {
      return (text_('msg-email-empty'));
    }
    const mailNo = emailRefusal_(fields.email, r);
    if (mailNo) return (mailNo);
  }
  return '';
}

/* EVERY CELL THE ROW TAKES, and the full name when it was renamed. */
function profilePut_(r, t, fields, wanted, priceAsked, mailPlan, mailKey, photosSent, jobsSent, phoneSent, dobSent) {
  const put = {};
  if (photosSent) put.photos = photosIn(fields);
  if (jobsSent) put.jobs = jobsIn(fields);
  if (phoneSent) put.phone = phoneIn(fields);
  if (dobSent) put[colName_('dateOfBirth')] = dobIn(fields);
  wanted.forEach(f => { put[f] = fields[f]; });
  /* THE ADDRESS, BY THE PLAN ABOVE: written only when it is the same one or a PENDING row's correction. */
  if (mailPlan === 'keep' || mailPlan === 'waiting' || mailPlan === 'move') delete put.email;
  if (mailPlan === 'correct') put[colName_('verifyToken')] = mailKey;
  /* THE STAMP GOES ON WITH THE WRITE, NOT BEFORE IT: § */
  if (pricingChanged_(r, priceAsked).length) put[colName_('pricingChangedAt')] = new Date();
  const renamed = fields[colName_('firstName')] !== undefined || fields[colName_('lastName')] !== undefined;
  let full = '';
  if (renamed) {
    full = (S(fields[colName_('firstName')] !== undefined ? fields[colName_('firstName')] : r[colName_('firstName')]) + ' ' +
            S(fields[colName_('lastName')]  !== undefined ? fields[colName_('lastName')]  : r[colName_('lastName')])).trim();
    /* ---------- AND THE NAME THEY HAD GOES ONTO `name_was` § */
    const before = personDisplayName(r);
    if (t.headers.indexOf(colName_('nameWas')) !== -1 && key(before) && key(before) !== key(full)) {
      put[colName_('nameWas')] = nameWasWith_(r[colName_('nameWas')], before);
    }
    /* AND THE HANDLE FOLLOWS THE FIRST NAME (`handleFollow_`). */
    if (fields[colName_('firstName')] !== undefined) Object.assign(put, handleFollow_(t, r, firstNameOf_(fields)));
  }
  return { put: put, renamed: renamed, full: full };
}

/* THE OWN-TAB ROWS AND THE VENUE CELLS; venue cells go onto `wrote`, own rows are counted. */
function profileBeside_(r, fields, wrote, placeTab, qualsSent, libSent) {
  let rowsMoved = 0;
  if (qualsSent) rowsMoved += writeQualFacts_(pidOf_(r), qualsIn(fields)).changed;
  /* AND THE VENUES, AFTER THE ROW, so a refusal above has already stopped both. Only the venue
     cells that actually change are written. */
  if (placeTab) {
    placesWrites_(r, fields.venues_ok, placeTab.rows).forEach(w => {
      wrote.push.apply(wrote, placeSet_(placeTab, w.row, { tutors_happy_here: w.cell }));
    });
  }
  return rowsMoved;
}

/* `postUpdateProfile_` WAS HERE: a profile is the one generic save (tasks.gs taskSave_, kinds.json cells.profile: whose row, the write, the
   admin's lens log); what a profile save does beyond storing is these three declared steps (TASK_HOOKS_.profile). Its details are declared
   once, in kinds.json (the person form groups, PROFILE_EDITABLE, and each detail's `chars`, askProps_). */
/* 1. EVERY REFUSAL, BEFORE A SINGLE CELL IS TOUCHED; what step 2 needs is kept on `P`. '' or the refusal. */
function profilePre_(P, body, r, v) {
  const t = readKind_('person'), iAmAdmin = !!v.site, adminEditing = pidOf_(r) !== v.id;
  const given = body.details || body.fields || {}; /* a save queued before 20 Dec says fields */
  const allowed = adminEditing ? PROFILE_EDITABLE.concat(PROFILE_READONLY) : PROFILE_EDITABLE;
  const has = f => t.headers.indexOf(f) !== -1;
  const sent = re => Object.keys(given).some(f => re.test(f));
  const HOUR = AVAIL_SLOT_RE;
  const S_ = profileSent_(given, allowed, sent, HOUR);
  const placeTab = S_.placesSent ? placesTab_() : null;
  const columnsNo = profileColumnsNo_(has, placeTab, S_.phoneSent, S_.dobSent, S_.photosSent, S_.jobsSent, S_.qualsSent, S_.libSent);
  if (columnsNo) return columnsNo;
  const valueNo = profileValueRefusal_(given, allowed, S_.dobSent, S_.photosSent);
  if (valueNo) return valueNo;
  /* A TEXT DETAIL'S LONGEST (`chars`, kinds.json `fields`, the same number the box stops at): refused, not cut. */
  const tooLong = Object.keys(given).find(f => askProps_(f).chars && S(given[f]).length > askProps_(f).chars);
  if (tooLong) return nothingSaved_('That is too long: at most ' + askProps_(tooLong).chars + ' characters (' + tooLong.replace(/_/g, ' ') + ').');
  const wanted = Object.keys(given)
    .filter(f => !HOUR.test(f) && !LIBRARY_FIELD.test(f) && !QUAL_FIELD.test(f)
              && !PHONE_FIELD.test(f) && !DOB_FIELD.test(f) && !PHOTO_FIELD.test(f) && !JOB_FIELD.test(f)
              && f !== 'venues_ok' && allowed.indexOf(f) !== -1);
  const noColumn = wanted.filter(f => !has(f));
  if (noColumn.length) return { error: text_('err-no-column-admin', { cols: noColumn.join(', ') }), why: 'no-column' };
  const asked = profileRefused_(r, wanted, given, iAmAdmin);
  const elseSent = S_.photosSent || S_.jobsSent || S_.phoneSent || S_.dobSent || S_.qualsSent || S_.libSent || !!placeTab;
  if (asked.refused.length && !wanted.length && !elseSent) return nothingSaved_(asked.refused.map(p => p[1]).join(' '));
  const rowNo = profileRowNo_(r, has, wanted, given, asked.priceAsked);
  if (rowNo) return rowNo;
  const mail = profileMailPlan_(r, wanted, given);
  if (mail.fail) return mail.fail;
  Object.assign(P, { t, details: given, wanted, asked, mail, placeTab, S_, adminEditing });
  return '';
}
/* 2. EVERY CELL THE ROW TAKES, one object (profilePut_). */
function profileCells_(P, r) {
  const c = profilePut_(r, P.t, P.details, P.wanted, P.asked.priceAsked, P.mail.plan, P.mail.key, P.S_.photosSent, P.S_.jobsSent, P.S_.phoneSent, P.S_.dobSent);
  P.renamed = c.renamed; P.full = c.full;
  return c.put;
}
/* 3. WHAT WAITS BESIDE THE ROW, and the answer: the form's own values, what happened to the address, what was left out. */
function profileAfter_(P, r, wrote) {
  profileMailAfter_(r, P.mail);
  const rowsMoved = profileBeside_(r, P.details, wrote, P.placeTab, P.S_.qualsSent, P.S_.libSent);
  const out = { success: true, changed: wrote.length + rowsMoved, profile: P.adminEditing ? null : profileOf_(r) };
  profileMailSaid_(out, P.mail, r, P.adminEditing);
  if (P.renamed) out.name = P.adminEditing ? '' : (nameFor_(r) || P.full);
  const refused = P.asked.refused;
  if (refused.length) {
    out.refused = refused.map(p => ({ details: p[0], said: p[1] }));
    out.said = text_('saved-not-all', { saved: out.said || text_('saved'), list: refused.map(p => p[1]).join(' ') });
  }
  return out;
}

/* THE VALUES THAT CAN BE WRONG IN THEMSELVES: a birthday, photographs, a face, exam dates. The words, or "". */
function profileValueRefusal_(fields, allowed, dobSent, photosSent) {
  /* A PARTIAL BIRTHDAY is `null` to `sheetDate`, so it would go off the calendar under a toast
     saying Saved. `dobRefusal_` is in `core.gs` beside `sheetDate` so something can run it. */
  if (dobSent) {
    const dobNo = dobRefusal_(fields);
    if (dobNo) return dobNo;
  }
  /* A PHOTOGRAPH THAT IS NOT A LINK is refused rather than kept or dropped — `photosRefusal_`. */
  if (photosSent) {
    const photoNo = photosRefusal_(fields);
    if (photoNo) return photoNo;
  }
  /* AND THE FACE ITSELF: § */
  if (fields.photo !== undefined && allowed.indexOf('photo') !== -1) {
    const faceNo = photoRefusal_(fields.photo);
    if (faceNo) return faceNo;
  }
  /* AN EXAM DATE IS A COLUMN, so `wanted` finds it; what a column check cannot say is whether the VALUE is a date. § */
  const badDate = DATE_COLS.map(f => fields[f] === undefined ? ''
                    : isoRefusal_(fields[f], f.replace(/_/g, ' '))).filter(Boolean)[0];
  if (badDate) return badDate;
  return '';
}

/* WHAT HAPPENS TO THE ADDRESS, and its link sent first — `{ fail }` when the mail could not go. */
function profileMailPlan_(r, wanted, fields) {
  const mailWant = (wanted.indexOf('email') !== -1 && fields.email !== undefined) ? S(fields.email) : '';
  const moving = authMoveGet_(r);
  const mailPlan = !mailWant ? ''
    : norm(mailWant) === norm(r.email) ? (moving ? 'keep' : 'same')
    : moving && norm(moving.to) === norm(mailWant) ? 'waiting'
    : (S(r.email) && addressPending_(r)) ? 'correct' : 'move';
  let mailKey = '';
  if (mailPlan === 'correct' || mailPlan === 'move') {
    const cannot = 'We could not email ' + mailWant + ' just now, so nothing was saved. Try again later.';
    try {
      if (mailPlan === 'correct') {
        mailKey = 'V' + secretKey_();
        linkMail_({ first_name: r[colName_('firstName')], email: mailWant, handle: r.handle }, mailKey, false);
      } else {
        mailKey = 'M' + secretKey_();
        moveMail_(mailWant, mailKey);
      }
    } catch (err) { return { fail: jsonOut({ why: 'no-mail', error: cannot }) }; }
  }
  return { want: mailWant, moving: moving, plan: mailPlan, key: mailKey };
}

/* AFTER THE ROW IS WRITTEN: the pending move and the resend clock, by the plan. */
function profileMailAfter_(r, mail) {
  const mailPlan = mail.plan, mailWant = mail.want, mailKey = mail.key;
  if (mailPlan === 'correct' || mailPlan === 'keep') authMoveDrop_(r);
  if (mailPlan === 'move') {
    authMovePut_(r, { to: mailWant, key: mailKey, at: Date.now(), until: Date.now() + AUTH.MOVE_DAYS * DAY_MS_ });
  }
  /* A LINK HAS JUST GONE, so "Send the link again" counts its quarter hour from now (`resendLink`). */
  if (mailPlan === 'correct' || mailPlan === 'move') {
    try { authProps_().setProperty('AUTH_LINK_' + pidOf_(r), String(Date.now())); } catch (err) { /* script properties are best-effort here; the next run tries again */ }
  }
}

/* WHAT HAPPENED TO THE ADDRESS, in words on the answer. */
function profileMailSaid_(out, mail, r, adminEditing) {
  const mailPlan = mail.plan, mailWant = mail.want, moving = mail.moving, was = S(r.email);
  if (mailPlan === 'move') {
    out.movingEmail = mailWant;
    const key = ['mail-move', adminEditing && 'admin', !was && 'none'].filter(Boolean).join('-');
    out.said = text_(key, { to: mailWant, was });
  } else if (mailPlan === 'correct') {
    out.pendingEmail = pendingEmailOf_(r);
    out.said = text_(adminEditing ? 'mail-correct-admin' : 'mail-correct', { to: mailWant });
  } else if (mailPlan === 'keep') {
    out.said = text_('mail-keep', { was, to: S(moving.to) });
  }
}

/* ---------- `redeem` WAS HERE — A PRINTED PAPER FOR A THOUSAND TICKS § */

/* `saveExam` AND `deleteExam` WERE HERE — no screen posted either; exam dates live on the profile (Settings) (431). */
/* A SAVE BASED ON A STALE DOCKET IS REFUSED (owner, 25 Nov: a backend job rewrote the cell, a phone's cached copy would have put the old lists back):
   the save carries `base`, taskBase_ of the cell it was read from; a base that is not the cell's now is refused, the entry carrying the cell as it is
   (`stale`, `todo`, `base`) so the page draws the server's lists. A save that lands answers the stored cell's base. taskBase_ is the same text in
   js/map.js; tools/docket-fresh.js checks both. */
/* ORDER-BLIND (refactor 3f, 7 Dec): a cell that is JSON is hashed with its keys sorted, so the same Docket read back from rows in another key
   order has the same base. */
const taskCanon_ = v => (Array.isArray(v) ? v.map(taskCanon_) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => (o[k] = taskCanon_(v[k]), o), {}) : v);
function taskBase_(cell) {
  let h = ACCT_.fnvBasis, s = String(cell == null ? '' : cell);
  try { const j = JSON.parse(s); if (j && typeof j === 'object') s = JSON.stringify(taskCanon_(j)); } catch (e) { /* the text as it is */ }
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, ACCT_.fnvPrime) >>> 0; }
  return s.length.toString(ACCT_.idBase) + '.' + h.toString(ACCT_.idBase);
}
/* `postSaveTodo_` WAS HERE: saved by the one generic save (tasks.gs taskSave_, kinds.json `cells`.todo; its stale-base check is the declared precondition TASK_HOOKS_.todo). */
/* THE ONE TIDY (owner, 22 Nov, UNIFY NEXT 6): every list of the owner's (Docket, Assignments, Tasks, Food) is one list kind, its tasks one shape,
   declared as kinds.json `list` (LIST_KINDS in cards-gen.gs): each detail's type and size, what a task needs.
   `whole` makes every task whole, each detail in its declared order and shape (the import, an assignment's save); `as-is` keeps what the task
   already has and only puts right what is out of shape (the docket's save, a task or food row as sent), so a save never changes good data.
   No done state (owner, 1 Dec): a past one-off stays on the Docket, open (owner, 9 Dec), never written. */
function listTidy_(kind, tasks, how) {
  const L = LIST_KINDS[kind];
  if (!L) throw new Error('listTidy_: ' + kind + ' is not a list kind (kinds.json `list`)');
  how = how || L.save;
  const whole = how === 'whole';
  let rows = Array.isArray(tasks) ? tasks : [];
  if (whole && L.most) rows = rows.slice(0, L.most);
  /* ONE TASK STANDARD (owner, 11 Dec): every save of a task brought to the standard first (js/shared-time.js taskStd_), so nothing old is stored anew. */
  if (L.std) rows = rows.map(it => taskStd_(it, { home: it && (it[MADE_BY_F_()] || pidOf_(it)) }).task);
  rows = rows.map((it, n) => listTaskTidy_(L, it, whole, n));
  if (whole && L.need) rows = rows.filter(it => L.need.some(f => it[f]));
  return rows;
}
function listTaskTidy_(L, it, whole, n) {
  if (!whole && (!it || typeof it !== 'object')) return it;
  it = it && typeof it === 'object' ? it : {};
  const out = whole ? {} : Object.assign({}, it), cut = (F, v) => (F.max ? S(v).slice(0, F.max) : S(v));
  L.details.forEach(F => {
    const v = it[F.f];
    if (!whole && v === undefined) return;
    let k = '';
    /* `many`: one value or several. */
    if (F.type === 'text') k = F.many && Array.isArray(v) ? v.map(x => cut(F, x).trim()).filter(Boolean) : cut(F, v);
    else if (F.type === 'id') k = cut(F, v) || newId_('a');
    else if (F.type === 'word') k = assignWord_(cut(F, v));
    else if (F.type === 'date') k = ISO_DAY_RE.test(S(v)) ? S(v) : '';
    else if (F.type === 'time') k = TASK_FORM_.time.test(S(v)) ? S(v) : '';
    /* A MOMENT (an event's `start`, ONE TIME LIST 27 Nov): a day and a time, or a bare day for all day. */
    else if (F.type === 'moment') k = TASK_FORM_.moment.test(S(v)) ? S(v) : '';
    /* ONE WHEN (owner, 9 Dec): a day, a moment, a list of them or { start, dates, day }, kept as it is when in its form (whenOk_). */
    else if (F.type === 'when') k = v != null && v !== '' && whenOk_(v) ? v : '';
    /* ONE REPEAT (owner, 11 Dec): { every, unit, on } kept as it is when it reads as a repeat; an old repeat word kept as written. */
    else if (F.type === 'repeat') k = repeatObj_(v) ? (repeatRead_({ repeat: v }) ? v : '') : S(v);
    else if (F.type === 'object') k = repeatObj_(v) ? v : '';
    else if (F.type === 'url') k = /^https?:\/\//i.test(S(v)) ? cut(F, v) : '';
    else if (F.type === 'number') { const x = Number(S(v).replace(/[%\s]/g, '')); k = S(v) !== '' && isFinite(x) && x >= F.min && x <= F.max ? x : ''; }
    else if (F.type === 'choice') { const w = F.word ? assignWord_(v) : S(v); k = F.options.indexOf(w) !== -1 ? w : F.def; }
    else if (F.type === 'flag') k = !!v;
    /* A LIST OF TITLES (`covers`): each a trimmed, cut string, empties dropped; none at all is left out. */
    /* ONE TASK (owner, 9 Dec: all tasks are equal): a bare name (a tasks-tab row's list, "Ideas") is kept as written. */
    else if (F.type === 'titles') { const a = (Array.isArray(v) ? v : []).map(x => cut(F, x).trim()).filter(Boolean); k = typeof v === 'string' ? cut(F, v).trim() : a.length ? a : ''; }
    if (whole) {
      /* A DETAIL THAT HANGS ON ANOTHER: a daily task is never `done` (its `doneOn` says it); a mark only once marked. */
      if (F.off && out[F.off.f] === F.off.is) k = false;
      if (F.only && out[F.only.f] !== F.only.is) k = '';
      out[F.f] = k;
    } else if (F.type === 'titles') { if (k === '') delete out[F.f]; else out[F.f] = k; }
    else if (k !== v && v !== '') { if (k === '' || k === F.def) delete out[F.f]; else out[F.f] = k; }
  });
  /* KEPT, NEVER WRITTEN ANEW (task, 1 Dec; because: world+persons): old stored positions (kinds.json docket.list.kept) are now worked out
     from time (js/shared.js tickCount_); a whole save carries the task's values through as they came, no code sets them. */
  if (whole) ((L.kept && L.kept.details) || []).forEach(f => { if (it[f] !== undefined) out[f] = it[f]; });
  return out;
}
/* THE DOCKET'S STORAGE (its `todo` cell, { v, lists }): each list's tasks through the one tidy, as the docket saves (`as-is`). */
/* THE ONE LIST, EVERY DETAIL KEPT (owner, 28 Nov: the two-list shape came back on the live cell and the plan's job could not run): a cell of more than
   one list, or one list not named "Docket", is folded into one list "Docket": "Every 8 hours" first, "@ Desk" next, any other after, in their order;
   a task whose title (trimmed, any case) came already is merged into it, the one with more filled details winning each detail it holds, the other's
   kept where it has none; an old-shape task naming a `slot` and holding no `options` gets that slot's option names. The rest of the cell (`slots`
   with their notes) is left as it was. Every docket write folds through this (taskTidy_, and core.gs setCell/setCells for the `todo` detail), so the
   two-list shape, from an old cached page or any stale writer, is never stored again. tools/docket-before.js checks it. */
/* because: should.once (fewest parts: the docket as one list) */
function taskOneList_(t) {
  if (!t || typeof t !== 'object' || !Array.isArray(t.lists)) return t;
  const lists = t.lists.filter(L => L && typeof L === 'object');
  if (!lists.length || (lists.length === 1 && S(lists[0].name) === 'Docket' && t.lists.length === 1)) return t;
  const first = ['every 8 hours', '@ desk'], rank = L => { const k = first.indexOf(S(L.name).trim().toLowerCase()); return k < 0 ? first.length : k; };
  const order = lists.map((L, n) => [L, n]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(x => x[0]);
  const slots = {};
  (Array.isArray(t.slots) ? t.slots : []).forEach(x => { if (x && S(x.name)) slots[S(x.name).trim().toLowerCase()] = (Array.isArray(x.options) ? x.options : [])
    .map(o => S(o && typeof o === 'object' ? o.name : o)).filter(Boolean); });
  const full = it => Object.keys(it).filter(k => it[k] !== '' && it[k] != null && it[k] !== false && !(Array.isArray(it[k]) && !it[k].length)).length;
  const tasks = [], at = {};
  order.forEach(L => (Array.isArray(L.tasks) ? L.tasks : []).forEach(it => {
    if (!it || typeof it !== 'object') return;
    it = Object.assign({}, it);
    const sl = it.slot && slots[S(it.slot).trim().toLowerCase()];
    if (sl && sl.length && !(Array.isArray(it.options) && it.options.length)) it.options = sl.slice();
    const k = S(it.title).trim().toLowerCase();
    if (!k) return tasks.push(it);
    if (at[k] == null) { at[k] = tasks.length; tasks.push(it); return; }
    const o = tasks[at[k]], win = full(it) > full(o) ? it : o, lose = win === it ? o : it, m = Object.assign({}, lose);
    Object.keys(win).forEach(f => { const v = win[f]; if (!(v === '' || v == null || (Array.isArray(v) && !v.length)) || m[f] === undefined) m[f] = v; });
    tasks[at[k]] = m;
  }));
  return Object.assign({}, t, { lists: [{ name: 'Docket', tasks: tasks }] });
}
function taskOneCell_(raw) {
  let t = null;
  t = cellOf_(raw); if (t === null) return raw;
  const o = taskOneList_(t);
  return o === t ? raw : JSON.stringify(o);
}
/* A DOCKET CELL REFUSED ON WRITE (refactor 3a): '' when the cell sent adds no task failing the one validator (js/shared-time.js taskFaults_),
   else what is wrong with the first, so nothing is saved. An old task already stored as it is never blocks a save (it is flagged, not lost). */
const taskCellBad_ = raw => { const t = cellOf_(raw);
  return [].concat(...((t && Array.isArray(t.lists)) ? t.lists : []).map(L => (L && Array.isArray(L.tasks) ? L.tasks : []))).map(it => [it, taskFaults_(it)]).filter(x => x[1].length); };
function taskCellFaults_(raw, was) {
  const had = taskCellBad_(was || '').map(x => JSON.stringify(x[0])), bad = taskCellBad_(raw).find(x => had.indexOf(JSON.stringify(x[0])) < 0);
  return bad ? 'A task is not valid (' + bad[1].join(', ') + '). Nothing was saved.' : '';
}
function taskTidy_(raw) {
  let t = null;
  t = cellOf_(raw); if (t === null) return raw;
  if (!t || !Array.isArray(t.lists)) return raw;
  t = taskOneList_(t);
  t.lists.forEach(function (L) { L.tasks = listTidy_(TASK_KIND_DETAILS.was[DOCKET_KIND], L.tasks || []); });
  /* A NEW TASK ITS OWN ID (refactor 3g): once docket-ids-7dec is proven (so no tick is keyed by a title any more), a task saved with no id is
     given one (the slug of its first line, unique in the Docket). because: should.once */
  if (docketIdsOn_()) { const used = {}; docketTasksAll_(t).forEach(x => { if (x.id != null && S(x.id) !== '') used[S(x.id)] = 1; });
    docketTasksAll_(t).forEach(x => { if (x.id == null || S(x.id) === '') x.id = docketIdFor_(x, used); }); }
  return JSON.stringify(t);
}

/* ---------- THE TIMETABLE, KEPT ON THE ACCOUNT § */
/* `postSaveTimetable_` WAS HERE: saved by the one generic save (tasks.gs taskSave_, kinds.json `cells`.timetable). */

/* ---------- WHICH EMAILS YOU WANT: ONE TICK ON THE NOTIFICATIONS CARD § */
/* `postSetNotify_` WAS HERE: saved by the one generic save (tasks.gs taskSave_, kinds.json `cells`.notify, TASK_HOOKS_.notify). */


/* ---------- A TUTOR'S INTRO VIDEO, IN 4 MB PARTS (8 Nov): Apps Script cannot hold 100 MB, so each part goes on to a Drive resumable upload. */
/* The last part shares the file view-by-link and writes its id on the row; 4 MB is a multiple of Drive's 256 KB step. */
function videoFolder_() { return propFolder_(VIDEO_FOLDER_PROP, VIDEO_FOLDER_NAME); }
function propFolder_(prop, name) {
  const props = PropertiesService.getScriptProperties();
  const id = S(props.getProperty(prop));
  if (id) { try { const f = DriveApp.getFolderById(id); if (f && !(f.isTrashed && f.isTrashed())) return f; } catch (err) { /* made again below */ } }
  const f = DriveApp.createFolder(name);
  props.setProperty(prop, f.getId());
  return f;
}
function postVideoPart_(body, action, began) {
  const t = readKind_('person');
  const r = findPerson(S(body.name), S(body.personId));
  if (!r) return refuse_('err-no-that-person', 'not-found');
  if (t.headers.indexOf(colName_('videoFile')) < 0) {
    return jsonOut({ error: text_('msg-the-people-tab-has-no-video') });
  }
  if (!teaches_(r)) return jsonOut({ error: text_('msg-only-a-tutor-has-an-intro') });
  const old = S(r[colName_('videoFile')]);
  /* THE OLD VIDEO IS KEPT, only no more linked (because: site.holds: what a person made is kept for all time). */
  if (body.remove === true || norm(body.remove) === 'true') { setCell(t, r, colName_('videoFile'), ''); return jsonOut({ success: true, videoFile: '' }); }
  const size = Math.floor(N(body.size)), part = Math.floor(N(body.part)), parts = Math.floor(N(body.parts));
  const mime = S(body.mime) || 'video/mp4';
  if (!/^video\//i.test(mime)) return jsonOut({ error: text_('msg-that-is-not-a-video-choose') });
  if (!(size > 0) || size > VIDEO_MAX_BYTES) return jsonOut({ error: text_('msg-a-video-can-be-100-mb') });
  const cache = CacheService.getScriptCache(), ck = 'vid:' + pidOf_(r) + ':' + S(body.upload).slice(0, TAG_MAX);
  const token = ScriptApp.getOAuthToken();
  let st = null;
  try { st = JSON.parse(cache.get(ck) || 'null'); } catch (err) { st = null; }
  try {
    if (part === 0) {
      const res = urlFetch_('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable', {
        method: 'post', contentType: 'application/json; charset=UTF-8', muteHttpExceptions: true,
        headers: { Authorization: 'Bearer ' + token, 'X-Upload-Content-Type': mime, 'X-Upload-Content-Length': String(size) },
        payload: JSON.stringify({ name: 'intro-' + (pidOf_(r) || 'tutor') + '-' + Date.now(), parents: [videoFolder_().getId()] }) });
      const loc = (res.getAllHeaders() || {}).Location || (res.getAllHeaders() || {}).location;
      if (!loc) return jsonOut({ error: text_('msg-drive-would-not-start-the-upload', { v1: res.getResponseCode() }) });
      st = { url: String(loc), at: 0 };
    }
    if (!st || !st.url) return jsonOut({ error: text_('msg-that-upload-was-lost-choose-the') });
    const bytes = Utilities.base64Decode(S(body.data));
    const end = st.at + bytes.length - 1;
    const res = urlFetch_(st.url, { method: 'put', muteHttpExceptions: true, payload: bytes,
      contentType: mime, headers: { 'Content-Range': 'bytes ' + st.at + '-' + end + '/' + size } });
    const code = res.getResponseCode();
    if (code === ACCT_.resumeIncomplete) { st.at = end + 1; cache.put(ck, JSON.stringify(st), ACCT_.cacheS); return jsonOut({ success: true, part, parts, at: st.at }); }
    if (!urlFetchOk_(code)) return jsonOut({ error: text_('msg-drive-refused-part-of-try-again', { v1: (part + 1), v2: parts, v3: code }) });
    cache.remove(ck);
    const id = S(JSON.parse(res.getContentText() || '{}').id);
    if (!id) return jsonOut({ error: text_('msg-drive-kept-the-video-but-sent') });
    DriveApp.getFileById(id).setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    setCell(t, r, colName_('videoFile'), id);
    return jsonOut({ success: true, done: true, videoFile: id });
  } catch (err) {
    return jsonOut({ error: text_('msg-could-not-save-the-video', { v1: driveTrouble_(err, holdsSite_(r)) })});
  }
}


/* ---------- DOCKET (owner, 18 Nov): named lists of tasks to do, kept in the person's own `todo` cell as JSON — the cell `saveTodo` writes
   and the sign-in entry sends back to that person alone. The import loads whole lists at once: your own, or anybody's for the admin. */
/* THE ACCOUNT DOOR'S OWN NUMBERS, ONE TABLE (owner, 14 Dec: a module's numbers named once): FNV-1a's 32-bit offset basis and prime
   (`fnvBasis`, `fnvPrime`) for a cell's fingerprint, written in base `idBase`; Drive's "resume incomplete" answer to an upload part
   (`resumeIncomplete`, 308) and how long a part's place is kept (`cacheS`); a Docket cell's most characters (`cellMax`, under the
   sheet's 50,000); how far ahead dated tasks are laid (`aheadDays`); the placeholder year a blank date of birth was written in (`blankYear`). */
const ACCT_ = { fnvBasis: 2166136261, fnvPrime: 16777619, idBase: 36, resumeIncomplete: 308, cacheS: 21600, cellMax: SHARED_SETTINGS.storeLimits.cellSafe, aheadDays: 400, blankYear: 2000, docketWrites: ['add', 'ask', 'done', 'tick'] };
const DOCKET_CELL_MAX = ACCT_.cellMax;
/* ONE LIST (owner, 25 Nov night): whatever lists come, their tasks are one list, "Docket", in their order, each made whole by the one tidy. */
function docketTidy_(lists) {
  const all = [].concat(...(Array.isArray(lists) ? lists : []).map(l => (Array.isArray(l && l.tasks) ? l.tasks : [])));
  return all.length ? [{ name: 'Docket', tasks: listTidy_(TASK_KIND_DETAILS.was[DOCKET_KIND], all, 'whole') }] : [];
}
/* THE OWNER'S ONE LIST'S TASKS, in order, from their todo cell. */
/* `docketTasksOf_` is post-booking.gs's, the one copy. */
/* EVERYONE'S OWN (owner, 1 Dec and 9 Dec: every signed-in person has a Docket, "just like the owner's"): no owner gate; `me` is the token's
   own person, so it reads and writes only their own rows (Roles (d) had put ownerOnly_ here, and every other account's Tasks came back empty). */
/* PEOPLE BY NAME (the New task card): each one account by first name or handle; none or more than one is said, never guessed. */
function docketPeopleOf_(raw) {
  let names = []; try { names = [].concat(JSON.parse(S(raw) || '[]')).map(S).filter(Boolean); } catch (e) { names = []; }
  const all = names.length ? readKind_('person').rows : [], pids = [];
  for (const n of names) { const k = key(n), same = all.filter(p => key(firstNameOf_(p)) === k || key(S(p.handle).replace(/^@+/, '')) === key(n.replace(/^@+/, '')));
    if (!same.length) return { error: text_('dk-say-no-account', { who: n }) };
    if (same.length > 1) return { error: text_('dk-say-which', { list: same.slice(0, 3).map(p => S(p.handle) || firstNameOf_(p)).join(', ') }) };
    pids.push(pidOf_(same[0])); }
  return { pids: pids };
}
/* ONE DETAIL WRITTEN ONTO A LIST TASK (the New task card's tags, and a shared task's): people joined by first name or handle (with the writer),
   notes, an activity Make offers (`mk`), a when or deadline a day or moment. The error said, or ''. */
function docketEditOne_(t, f, v, me, mk) {
  if (f === 'people') { const who = docketPeopleOf_(JSON.stringify([v])); if (who.error) return who.error; t.people = [...new Set([].concat(t.people || [], pidOf_(me), who.pids))]; return ''; }
  if (f === 'notes') { t.notes = v.slice(0, LINE_MAX); return ''; }
  if (mk) { t.activity = v; return ''; }
  if (TASK_FORM_.moment.test(v)) { t[f] = v; return ''; }
  return text_('err-docket-saved');
}
/* A PLAN'S TASKS SAVED BACK INTO ITS PERSON'S OWN CELL, one write. */
function docketPlanSave_(plan, pid) {
  const rest = Object.assign({}, plan.got || {}); delete rest.lists;
  const cell = taskTidy_(JSON.stringify(Object.assign({ v: 1 }, rest, { lists: [{ name: 'Docket', tasks: plan.tasks }] })));
  if (cell.length > DOCKET_CELL_MAX) return jsonOut({ error: text_('err-docket-saved') });
  return postSavePerson_({ personId: pid }, 'todo', cell);
}
/* WHAT ANYONE ON A SHARED TASK MAY CHANGE (owner.json Sharing: full access, everyone on it; the New task card's tags: due, notes, people):
   exactly the New task card's details (settings.json newTask), written to the one stored task, so everyone on it sees it; nothing else (no
   title, kind or schema detail), and done stays each person's own (owner, 25 Dec). A task on someone's list, `<maker id>:<task id>`
   (sharedTasksOf_), is written into its maker's own cell, by its maker, a person on it, or the maker's accepted parent; a task of the
   tasks tab by the one write (taskWrite_, which keeps it to the people on it), people by the one sharing set (taskSet_).
   tools/checks/shared-edit.js. because: should.once+persons */
function docketSharedEdit_(me, sid, f, v) {
  if ((((SHARED_SETTINGS.newTask || {}).details) || []).indexOf(f) < 0 || !v) return { error: text_('err-not-authorised') };
  const m = /^([^:]+):(.+)$/.exec(sid), V = taskViewer_(me), myId = S(pidOf_(me));
  if (!m) { const r = f === 'people' ? taskSet_({ kind: 'task', id: sid, who: v }, V) : taskWrite_({ kind: 'task', item: { task_id: sid, [f]: v } }, V);
    return r && r.ok ? { success: true } : { error: (r && r.error) || text_('err-docket-saved') }; }
  const maker = findPerson('', m[1]), plan = maker && docketPlanOf_(false, maker), t = plan && plan.tasks.find(x => x && S(x.id) === m[2] && !S(x[DELETED_F]));
  if (!t) return { error: text_('err-not-found') };
  const on = myId === S(pidOf_(maker)) || listOf_(t.people).indexOf(myId) !== -1 || [].concat(V.family || []).map(S).indexOf(S(pidOf_(maker))) !== -1;
  if (!on) return { error: text_('msg-that-is-not-yours-to-change') };
  const bad = docketEditOne_(t, f, v, me, false); if (bad) return { error: bad };
  return docketPlanSave_(plan, pidOf_(maker)); /* the maker's cell, one write (its answer as the New task card's tags have it) */
}
/* ONE DOCKET WRITER AT A TIME (live walk, 26 Dec: two tasks added at almost the same moment, one answered "That was not saved"): every
   read-change-write of a person's own cell (the New task card's add and tags, a shared task's detail, a picture, an import, the private
   address) runs whole under the one write lock (write-lock.gs) on rows read fresh inside it, so the second reads what the first wrote and
   neither is lost (the second's write had been refused as dropping the first's task). tools/checks/docket-race.js. because: should.safe */
function docketOneWriter_(fn) {
  if (WRITE_LOCK_DEPTH_ > 0) return fn();
  let out; withWriteLock_(() => { clearCache(); out = fn(); }, { block: true }); return typeof jsonNow_ === 'function' ? jsonNow_(out) : out; /* its answer netted outside the lock (core.gs jsonLater_) */
}
function postDocketImport_(body, action, began) {
  if (!body.read && WRITE_LOCK_DEPTH_ === 0) return docketOneWriter_(() => postDocketImport_(body, action, began));
  const me = findPerson('', S(body.personId));
  if (!me || !pidOf_(me)) return refuse_('err-not-signed-in', 'not-signed-in');
  /* EVERYONE HAS A DOCKET (owner, 1 Dec): each signed-in person's own `todo` cell, read and written by them alone; the lessons they are part of
     come from the lesson records (postLessons_), never copied in. The private address (docketAddress) stays the owner's. */
  const target = pidOf_(me);
  /* THE NEW TASK CARD (owner, 20 Dec): `words` adds an undated one-off to their own tasks, made by them, through the Siri address's one add (docketDo_). */
  /* ITS DETAILS (owner, 20 Dec): When and Deadline a day or moment, Link a web address, People each one account by first name or handle
     (none or more than one is said, never guessed), joined by the one sharing set (`people`) the task already holds its maker in. */
  if (S(body.words).trim()) {
    const extra = {}, day = v => (TASK_FORM_.moment.test(S(v)) ? S(v) : '');
    ((SHARED_SETTINGS.newTask || {}).details || []).forEach(f => /* no boxes before Add (owner, 24 Dec: details are tags after): the setting may be gone (live, 25 Dec: every add failed on it) */ { if (f !== 'people' && (f === 'link' ? TICK_TYPE_OK.link(S(body[f])) : day(body[f]))) extra[f] = S(body[f]); });
    const who = docketPeopleOf_(body.people); if (who.error) return jsonOut({ error: who.error }); const pids = who.pids;
    if (pids.length) extra.people = pids;
    const r = docketDo_(me, { do: 'add', words: S(body.words) }, extra); return jsonOut(r.ok ? { success: true, said: r.say } : { error: r.say }); }
  /* A SHARED TASK'S DETAIL (owner.json Sharing, 11 Dec: sharing is full access; live walk, 26 Dec: a child's change on a shared task was written
     to the tasks tab under the maker's id and the task's, a row that is not there, so it never reached the maker): `shared` names it. */
  if (S(body.shared).trim()) { const r = docketSharedEdit_(me, S(body.shared).trim(), S(body.f), S(body.v).trim()); return r && typeof r.getContent === 'function' ? r : jsonOut(r); }
  /* A DETAIL AFTER ADDING (owner, 25 Dec: due time, notes and people are optional tags on the task once added): `edit` names the task just
     added (its title, the newest of that title in their own cell), `f` one of the newTask details, `v` its value; one write of the cell. */
  if (S(body.edit).trim()) {
    const f = S(body.f), v = S(body.v).trim(), plan = docketPlanOf_(false, me);
    /* WHAT IT IS, PICKED IN MAKE (25 Dec: anyone makes their own LEGO check or room organiser): an activity whose kinds entry says `make` */
    const mk = f === 'activity' && (((typeof TASK_KINDS === 'object' && TASK_KINDS.activity) || {})[v] || {}).make === true;
    if (!plan || (((SHARED_SETTINGS.newTask || {}).details || []).indexOf(f) < 0 && !mk) || !v) return jsonOut({ error: text_('err-docket-saved') });
    const t = plan.tasks.filter(x => x && S(x.title) === S(body.edit).trim()).pop();
    if (!t) return jsonOut({ error: text_('err-docket-saved') });
    const bad = docketEditOne_(t, f, v, me, mk); if (bad) return jsonOut({ error: bad });
    return docketPlanSave_(plan, target); }
  /* `read: true` ONLY READS (owner, 25 Nov): the cell as it is now and its taskBase_, asked each time the Docket opens, so a cached copy is never drawn or saved. */
  if (body.read) return jsonOut({ success: true, todo: S(me.todo), base: taskBase_(S(me.todo)), leads: docketLeads_(docketTasksOf_(me), localIso_()), birthdays: holdsSite_(me) ? docketBirthdays_(me) : [], dated: holdsSite_(me) ? docketDated_() : [], shared: sharedTasksOf_(taskViewer_(me)) });
  const lists = docketTidy_(body.lists);
  if (!lists.length) return jsonOut({ error: text_('msg-no-lists-to-import-nothing-was') });
  const cell = JSON.stringify({ v: 1, lists: lists });
  if (cell.length > DOCKET_CELL_MAX) return jsonOut({ error: text_('msg-those-lists-are-too-long-to') });
  return postSavePerson_({ personId: target }, 'todo', cell);
}

/* BIRTHDAYS (owner, 5 Dec): the owner's Docket shows, on their birthday every year, each person he keeps on the site (every tutor, child and
   parent, and anyone linked to him by an accepted family link, either way); any other viewer only their own family links (the scope widened
   5 Dec: his first case was a tutor with no family link). Worked out from `date_of_birth` each time it is read: nothing is stored as a task,
   shown ahead under Later like any dated task (owner, 9 Dec; `ahead: 0` no longer read) (js/shared-time.js tickSort_; FREQ=YEARLY in tickOccur_). An age only when the year is
   real: 2000 is the placeholder year, and 1 January 2000 is no date at all (core.gs dobOut). because: persons+word:time */
function docketBirthdays_(me) {
  const ps = birthdayPeoplePure_(readKind_('person').rows, acceptedLinks(), me, holdsSite_(me));
  return birthdayTasksPure_(ps.map(p => ({ id: pidOf_(p), first: firstNameOf_(p).trim(), dob: isoDate_(p[colName_('dateOfBirth')]) })),
    localIso_().slice(0, ISO_DAY_LEN));
}
/* DATED FACTS AS DOCKET TASKS (owner, 6 Dec, round 2: a person's or a place's dates are Docket tasks, birthdays the model): worked out from
   the details each time the owner's Docket is read, never stored. A tutor's DBS renewal, `dbsYears` (settings.json) after `dbs_checked_on`; a
   lesson's last day (its `end`, the end of its agreement), from today on. No money in either. because: persons+word:time */
function docketDated_() {
  const people = readKind_('person').rows;
  return datedTasksPure_(people.filter(r => S(r[colName_('dbsCheckedOn')])).map(r => ({ id: pidOf_(r), first: firstNameOf_(r).trim(), dbs: isoDate_(r[colName_('dbsCheckedOn')]) })),
    [], localIso_().slice(0, ISO_DAY_LEN))
    .concat(docketBookings_());
}
/* BOOKING A PLACE BEFORE A LESSON (owner, 6 Dec, round 2): a place whose own details hold `book_days` (no column of its own) is booked that
   many days before the next lesson there; the task is that day, worked out on each read, never stored. because: persons+word:time */
function docketBookings_() {
  const places = allPlaces_(), now = localIso_(), today = now.slice(0, ISO_DAY_LEN), far = tickIso_(Math.floor(Date.now() / 6e4) + ACCT_.aheadDays * TICK_DAY_MIN).slice(0, ISO_DAY_LEN);
  return bookTasksPure_(placedTasks_().map(d => { const pl = placeFindPure_(places, S(d.place), '');
    return pl ? { id: S(d.task_id), place: placeNameOf_(pl), days: pl.book_days, next: (lessonOccurPure_(d, S(d.end) || far).find(a => S(a).slice(0, ISO_MIN_LEN) >= now.slice(0, ISO_MIN_LEN).replace(' ', 'T')) || '').slice(0, ISO_DAY_LEN) } : null; }).filter(Boolean), today);
}
/* Pure. One task per lesson whose place says `book_days` (a whole number of days, 1 or more) and which has a next one: `days` before it. */
function bookTasksPure_(lessons, today) {
  return (lessons || []).filter(l => l && l.id && l.place && Math.floor(+l.days) >= 1 && ISO_DAY_RE.test(S(l.next)) && l.next >= today).map(l => {
    const d = new Date(Date.UTC(+l.next.slice(0, 4), +l.next.slice(5, 7) - 1, +l.next.slice(8, 10) - Math.floor(+l.days))).toISOString().slice(0, ISO_DAY_LEN);
    return whenWrite_({ id: 'book-' + l.id + '-' + l.next, title: text_('dk-book-place', { place: l.place, day: fmtDate(l.next) }) }, { start: d }); });
}
/* Pure. A date `n` years on (29 February to 1 March in a common year, as a birthday). */
const yearsOnPure_ = (iso, n) => { const y = +iso.slice(0, 4) + n, m = +iso.slice(5, 7), d = +iso.slice(8, 10); return new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, ISO_DAY_LEN); };
function datedTasksPure_(tutors, lessons, today) {
  const Y = Math.floor(+SHARED_SETTINGS.dbsYears) || 0, day = v => ISO_DAY_RE.test(S(v)) && S(v) !== ACCT_.blankYear + '-01-01';
  return (Y ? (tutors || []).filter(t => t && t.id && t.first && day(t.dbs)).map(t => whenWrite_({ id: 'dbs-' + t.id, title: text_('dk-dbs-renew', { name: t.first }) }, { start: yearsOnPure_(t.dbs, Y) })) : [])
    /* ONE LAST LESSON PER LEARNER, SUBJECT AND DAY (owner, 6 Dec: one learner's Monday and Tuesday Maths, both ending 18 Dec, said it twice): the
       task says who and what ends, so two lessons that end together are one. */
    .concat((lessons || []).filter(l => l && l.id && l.what && day(l.end) && l.end >= today).filter((l, k, a) => a.findIndex(o => o.what === l.what && o.end === l.end) === k)
      .map(l => whenWrite_({ id: 'ends-' + l.id, title: text_('dk-agreement-ends', { what: l.what }) }, { start: l.end })));
}
/* WHOSE BIRTHDAYS: the rows of `rows` whose birthdays `me` sees, never `me`. The owner: every tutor, child (student) and parent (client),
   and his family links; anyone else: their family links only. */
function birthdayPeoplePure_(rows, links, me, owner) {
  const id = pidOf_(me), ids = {};
  (links || []).forEach(r => { const a = parentIdOf_(r), b = childIdOf_(r); if (a === id && b) ids[b] = 1; if (b === id && a) ids[a] = 1; });
  return (rows || []).filter(r => { const p = pidOf_(r); return p && p !== id &&
    (ids[p] || owner); });
}
function birthdayTasksPure_(people, today) {
  return people.filter(p => p && p.id && p.first && ISO_DAY_RE.test(p.dob) && p.dob !== ACCT_.blankYear + '-01-01').map(p => {
    const y = +p.dob.slice(0, 4), md = p.dob.slice(5), ty = +today.slice(0, 4);
    const on = yr => new Date(Date.UTC(yr, +md.slice(0, 2) - 1, +md.slice(3))).toISOString().slice(0, ISO_DAY_LEN); /* 29 Feb → 1 Mar in a common year */
    const at = on(ty) >= today ? ty : ty + 1;
    return whenWrite_(Object.assign(repeatWrite_({ id: 'birthday-' + p.id, title: text_(y === ACCT_.blankYear ? 'dk-birthday' : 'dk-birthday-age', { name: p.first, age: at - y }) },
      { parts: null, rule: 'FREQ=YEARLY' }), { ahead: 0 }), { start: on(at) }); /* a yearly rule from the next birthday (owner, 13 Dec: never a past one, 4 Dec 2026 shown on the 13th), by the one repeat writer */
  });
}

/* NO END, CHOSEN BY THE PERSON (owner, 3 Dec; kinds.json docket `do` docketAgain): one of their own tasks, by its id, made one done again and
   again with no end (`again`), or made to end again; nothing else in the cell changes. because: persons (a body needs some tasks again and again, with no end; each adult chooses their own way) */
function docketAgainPure_(raw, id, on) {
  let t = null; try { t = JSON.parse(raw); } catch (e) { return null; }
  if (!t || !Array.isArray(t.lists)) return null;
  t = taskOneList_(t);
  const it = cellTasks_(t).find(x => x && S(x.id) === S(id));
  if (!S(id) || !it) return null;
  if (on) it.again = true; else delete it.again;
  return JSON.stringify(t);
}
function postDocketAgain_(body, action, began) {
  const me = findPerson('', S(body.personId));
  if (!me || !pidOf_(me)) return refuse_('err-not-signed-in', 'not-signed-in');
  const cell = docketAgainPure_(S(me.todo), body.itemId, TRUE_(body.again));
  if (cell == null) return refuse_('err-not-found', 'not-found');
  return postSavePerson_({ personId: pidOf_(me) }, 'todo', cell);
}

/* ---------- THE PRIVATE PLAIN-TEXT ADDRESS (owner, 21 Nov; one list, 25 Nov night): `?docket=<token>` answers the owner's Docket as plain text for
   Siri Shortcuts, ChatGPT or Gemini: the next three in the site's order (docketSayNext_);
   `&do=read[&what=<name>]` says its words (owner, 7 Dec). WRITES ONLY BY POST (owner, 13 Dec): a form body `do=tick` ticks the top one,
   `do=add&words=<words>` adds an undated one-off (no tick: owner, 1 Dec), `do=done&what=<name>` (or `id=`) ticks what is due now or today
   as the site does. The token lives in Script Properties only, never in the
   repo or a log. EACH PERSON'S OWN (owner, 12 Dec: Siri; sharing, never an owner case): a Docket cell is its person's alone, so each signed-in
   person sees (or makes anew) the address of their own Docket only, from their own card (kinds.json actions `address`, task door address:fetch,
   postDocketAddressOf_); the token is kept under DOCKET_TOKEN:<their id>; the first one made, DOCKET_TOKEN, stays the owner's.
   tools/checks/docket-siri.js checks it; docs/siri.md is how to use it from Apple Shortcuts. */
const DOCKET_TOKEN_KEY = 'DOCKET_TOKEN';
const docketTokenKey_ = pid => DOCKET_TOKEN_KEY + ':' + S(pid);
/* THE PERSON A TOKEN OPENS: their row, or null. Every kept token is compared whole (docketSame_), so none is told apart by timing. */
function docketTokenRow_(given) {
  const all = PropertiesService.getScriptProperties().getProperties() || {};
  let pid = '', legacy = false;
  Object.keys(all).forEach(k => { if (k.indexOf(DOCKET_TOKEN_KEY) !== 0 || !docketSame_(given, all[k])) return;
    if (k === DOCKET_TOKEN_KEY) legacy = true; else pid = k.slice(DOCKET_TOKEN_KEY.length + 1); });
  const rows = readKind_('person').rows;
  return pid ? rows.find(r => key(pidOf_(r)) === key(pid)) || null : legacy ? siteHolderRow_() || null : null;
}
/* address:fetch: the signed-in person's own address (made the first time; `renew` makes a new one, the old one then answers nothing). */
function postDocketAddressOf_(body) {
  const me = findPerson('', S(body.personId));
  if (!me || !pidOf_(me)) return refuse_('err-not-signed-in', 'not-signed-in');
  const P = PropertiesService.getScriptProperties(), k = docketTokenKey_(pidOf_(me));
  let tok = TRUE_(body.renew) ? '' : S(P.getProperty(k));
  const first = key(pidOf_(siteHolderRow_() || {})) === key(pidOf_(me)); /* the first address made, the owner's (DOCKET_TOKEN) */
  if (!tok && !TRUE_(body.renew) && first) tok = S(P.getProperty(DOCKET_TOKEN_KEY));
  if (!tok) { tok = secretKey_(); P.setProperty(k, tok); if (first) P.deleteProperty(DOCKET_TOKEN_KEY); }
  const url = webAppUrl_();
  if (!url) return refuse_('err-docket-saved', 'no-url');
  return { success: true, address: url + '?docket=' + tok };
}
/* Pure: the one list's tasks (changed in place), London's 'YYYY-MM-DD HH:MM', the query ({ do, what }) and the owner's leave times (tickLeaves_);
   { say, tasks, changed }. The plan is the site's (tickSort_, owner 27 Nov). */
/* SIRI'S THREE (owner, 13 Dec: read, tick, add, each one Shortcut of ~3 steps; docs/siri.md). WHAT IS NEXT: the person's tasks in the order
   the site shows them (js/shared-time.js tickSiteOrder_, listRows_'s own plan, minute and sort: one way), those due today or overdue
   (tickPart_ 0) and not ticked for the occurrence in hand (its tick key among their kept keys), standing lines aside. */
function docketNext_(tasks, now, tried) {
  const iso = S(now).replace(' ', 'T'), d0 = Math.floor(tickMin_(iso) / TICK_DAY_MIN), had = new Set((tried || []).map(S));
  return tickSiteOrder_(tasks, iso).map(i => tasks[i]).filter(x => x && x.standing !== true && !S(x[DELETED_F]) && tickPart_(tickAtOn_(x, tickDueOfNow_(x, iso)), d0) === 0
    && !had.has(docketTickKey_(x, now, tried)));
}
/* A TASK'S TICK KEY NOW: the site's (tickKey_), a task that lists its dates by today's occurrence (one occurrence path). */
function docketTickKey_(x, now, tried) {
  const iso = S(now).replace(' ', 'T'), lo = Math.floor(tickMin_(iso) / TICK_DAY_MIN) * TICK_DAY_MIN, at = whenRead_(x).dates.length ? tickOccur_(x, lo, lo + TICK_DAY_MIN)[0] : null;
  return tickKey_(x, 'docket', S(x.id) || S(x.title).split('\n')[0], iso, tried || [], true, at == null ? null : at);
}
/* WHAT SIRI SAYS ON A READ: the next three by name; NO LENGTH TOTALS (owner, 22 Dec). */
function docketSayNext_(tasks, now, tried) {
  const due = docketNext_(tasks, now, tried), name = x => S(tickTitle_(x, now, tasks)).split('\n')[0];
  if (!due.length) return text_('dk-say-over', { name: 'Docket' });
  return text_('dk-say-next', { list: due.slice(0, 3).map(name).join(text_('dk-say-then')) });
}
/* WHAT A NAME IS LOOKED FOR AMONG (done, read, docket-ask.gs): due now or later today (tickSort_), none deleted. */
function docketDue_(tasks, now, leaves) {
  const g = tickSort_(tasks, now, leaves);
  return g.open.concat(g.later.filter(i => g.when[i] != null && g.when[i] < TICK_DAY_MIN)).map(i => tasks[i]).filter(x => x && !S(x[DELETED_F]));
}
function docketAnswer_(tasks, now, q, leaves, ctx) {
  /* `words` (Siri's add, docs/siri.md) or `what` */
  if (S(q && q.do).toLowerCase() === 'ask') return docketAsk_(tasks, now, q, leaves, ctx); /* ONE SHORTCUT, PLAIN WORDS (docket-ask.gs) */
  const act = S(q && q.do).toLowerCase(), what = S(q && (q.words != null && S(q.words) ? q.words : q.what)).slice(0, NOTE_MAX), C = ctx || {};
  const nm = x => S(tickTitle_(x, now, tasks)).split('\n')[0];
  /* TICK THE TOP ONE (owner, 13 Dec): the first of what is next, by the site's own tick key, written by the site's own done path (docketAddress_). */
  if (act === 'tick') { const x = docketNext_(tasks, now, C.tried)[0], key = x ? docketTickKey_(x, now, C.tried) : '';
    if (!x) return { say: text_('dk-say-over', { name: 'Docket' }), items: tasks, changed: false, done: null };
    if (!key) return { say: text_('dk-say-no-such', { what: nm(x) }), items: tasks, changed: false, done: null };
    return { say: text_('dk-say-done', { title: nm(x) }), items: tasks, changed: false, done: { key: key, label: nm(x) } }; }
  let said = '', changed = false, done = null;
  if (act === 'add') {
    if (!what) said = text_('dk-say-what');
    /* IN THE ONE TASK STANDARD (owner, 11 Dec; js/shared-time.js taskStd_): made by the address's person, the title as said (no free-typed label, owner 21 Dec). */
    /* the New task card's details (postDocketImport_, resolved there; never from the address's own query) */
    else { const E = C.extra || {}, its = {}; Object.keys(E).forEach(f => { if (f !== 'people') its[f] = E[f]; });
      const it = taskStd_(Object.assign({ title: what }, its, C.me ? { made_by: S(C.me), people: [S(C.me)].concat((E.people || []).filter(p => S(p) !== S(C.me))) } : {}), { home: C.me || '' }).task;
      tasks.push(it); changed = true; said = text_('dk-say-added', { title: S(it.title), name: 'Docket' }); }
  }
  /* DONE AND READ (owner, 7 Dec: Siri, one call each): the task named by its id, else by its spoken name (case and spaces aside), among those due
     now or today (tickSort_: open, or later today); none or more than one is said, never guessed. Done is the site's tick: its occurrence's key
     (tickKey_, a lesson's today's occurrence), answer 1, right. Read is its own lines (reading stops cycling, owner 11 Dec: no passage). Nothing named, read says what is due now. */
  if (act === 'done' || act === 'read') {
    const due = docketDue_(tasks, now, leaves);
    const flat = s => S(s).split('\n')[0].toLowerCase().replace(/\s+/g, ''), id = S(q && q.id);
    const hit = id ? due.filter(x => S(x.id) === id) : what ? due.filter(x => flat(x.title) === flat(what) || flat(tickTitle_(x, now, tasks)) === flat(what)) : act === 'read' ? due.slice(0, 1) : [];
    const name = x => S(tickTitle_(x, now, tasks)).split('\n')[0];
    if (!hit.length) said = what || id ? text_('dk-say-no-such', { what: what || id }) : text_('dk-say-which', { list: due.map(name).join(', ') || text_('dk-say-over', { name: 'Docket' }) });
    else if (hit.length > 1) said = text_('dk-say-which', { list: hit.map(name).join(', ') });
    else if (act === 'done') {
      const x = hit[0], key = docketTickKey_(x, now, C.tried);
      if (!key) said = text_('dk-say-no-such', { what: name(x) });
      else { done = { key: key, label: name(x) }; said = text_('dk-say-done', { title: name(x) }); }
    } else {
      const x = hit[0];
      /* its own lines: the title's, then its notes' (a reading task's books, owner 11 Dec). */
      const own = S(x.title).split('\n'), notes = S(x.notes).split('\n').filter(w => S(w).trim()), words = (own.length > 1 ? own.slice(1) : notes.length ? [] : [own[0]]).concat(notes);
      return { say: [name(x)].concat(words.filter(w => S(w) !== name(x))).join('\n'), items: tasks, changed: false, done: null };
    }
    return { say: said, items: tasks, changed: false, done: done };
  }
  return { say: said || docketSayNext_(tasks, now, C.tried), items: tasks, changed: changed, done: done };
}
/* the person's kept answer keys (their entries), for a task asked again and again and a reading's ticks */
/* a note (verdict `said`: a reading's place, docket-ask.gs) is no done (js/learn.js: nothing stands said), so it is not among them. */
const docketTried_ = pid => { const t = readKindCols_('entry', [colName_('personId'), 'key', 'verdict']); return (t.rows || []).filter(r => key(pidOf_(r)) === key(pid) && S(r.verdict) !== 'said').map(r => S(r.key)); };
/* THE OWNER'S LEAVE TIMES (the plan, owner 27 Nov; the Timetable tool went the same day): their own events away from home, as the phone reads them. */
const docketLeaves_ = tasks => tickLeaves_(tasks, localIso_());
/* The same length and every character compared, so a near miss takes as long as a far one. */
function docketSame_(a, b) {
  a = S(a); b = S(b);
  if (!b || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
/* THE OWNER'S DOCKET AS ITS PLAN READS IT (one read for the private address and the e-ink screen, backend/eink.gs): his row, his cell, its tasks
   (each event's `lead` worked out, never saved), the lessons in his set (shared, never saved into his cell) and, when asked, his kept answer keys.
   null when there is no owner. `who`, a person's row, plans theirs instead (the private address of each, postDocketAddressOf_). */
function docketPlanOf_(withTried, who) {
  const me = who || siteHolderRow_();
  if (!me || !pidOf_(me)) return null;
  let got = null;
  got = cellOf_(S(me.todo));
  const lists = got && Array.isArray(got.lists) ? got.lists : [], tasks = [].concat(...lists.map(L => (L && Array.isArray(L.tasks) ? L.tasks : [])));
  /* HOW LONG TO GET THERE (owner, 29 Nov): each event's `lead` worked out from its place, for the plan only; never saved (the tidy drops it). */
  const leads = docketLeads_(tasks, localIso_());
  Object.keys(leads).forEach(k => { const it = tasks.find(x => x && S(x.id) === k) || tasks[k]; if (it) it.lead = leads[k]; });
  /* THE LESSONS IN HIS SET (owner, 3 Dec: a lesson kept once, on the learner's record, is a shared task on the Docket of each in its set; the
     owner is in every set): planned with his own tasks, never saved into his cell. tools/docket-shared.js. because: should.once+should.private */
  /* WHAT THEY HAVE TICKED, READ ONLY WHEN ASKED FOR (instant feel, 27 Dec: an add read the whole entries log, 3 s of a 7 s hold under the
     one docket writer, for nothing an add uses): a getter, read once. tools/checks/docket-lazy-tried.js. because: should.now */
  let tried = null;
  return { me: me, got: got, items: tasks, tasks: tasks, shared: docketSharedOf_(me), get tried() { if (tried === null) tried = withTried ? docketTried_(pidOf_(me)) : []; return tried; } };
}
/* doGet's `?docket=`: plain text always, a refusal for a wrong or missing token; an add saved as saveTodo saves (taskTidy_, postSavePerson_). */
/* WRITES ONLY BY POST (owner, 13 Dec): doPost hands a form body with `docket` here with `post` true; an open of the address (doGet) that asks
   to tick, add or mark done changes nothing and says so. The token is the only key. */
const DOCKET_WRITES_ = ACCT_.docketWrites; /* `ask` may write, so it too is a POST */
function docketAddress_(p, post) {
  const say = s => ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.TEXT);
  const who = S(p.docket) ? docketTokenRow_(p.docket) : null;
  if (!who) return say(text_('err-docket-token'));
  const act = S(p.do).toLowerCase();
  if (DOCKET_WRITES_.indexOf(act) >= 0 && !post) return say(text_('err-docket-post'));
  return say(post ? docketOneWriter_(() => docketDo_(findPerson('', pidOf_(who)) || who, p)).say : docketDo_(who, p).say);
}
/* WHAT THE ADDRESS DOES FOR `who` (their person row) with the query `p`: { say, ok }. One way for Siri and for the site's New task card
   (owner, 20 Dec; postDocketImport_ with `words`, the one add). */
function docketDo_(who, p, extra) {
  const say = s => ({ say: s, ok: false }), fine = s => ({ say: s, ok: true });
  const plan = timed_('docket plan', () => docketPlanOf_(true, who));
  if (!plan) return say(text_('err-docket-owner'));
  const me = plan.me, got = plan.got, tasks = plan.items, shared = plan.shared;
  const r = timed_('docket answer', () => docketAnswer_(tasks.concat(shared), localIso_(), p, docketLeaves_(tasks), { get tried() { return plan.tried; }, me: pidOf_(me), extra: extra || null,
    texts: () => fetchSiteThenRaw_('data/texts/index.json', t => JSON.parse(t)).got, said: () => attemptsAll_(pidOf_(me)).filter(x => x.got === 'said') }));
  r.items = r.items.filter(x => shared.indexOf(x) < 0);
  if (r.changed) {
    const rest = Object.assign({}, got || {}); delete rest.lists;
    const cell = taskTidy_(JSON.stringify(Object.assign({ v: 1 }, rest, { lists: [{ name: 'Docket', tasks: r.items }] })));
    if (cell.length > DOCKET_CELL_MAX) return say(text_('err-docket-saved'));
    const out = JSON.parse(timed_('docket save', () => postSavePerson_({ personId: pidOf_(me) }, 'todo', cell)).getContent());
    if (!out.success) return say(text_('err-docket-saved'));
  }
  /* A STORED ROW'S DELETE AND ANY SHARE (docket-ask.gs): the one write (taskWrite_) and the one share (taskSet_), as the site sends them. */
  if (r.del) { const w = taskWrite_({ kind: 'task', item: { [[].concat(taskKind_('task').sheet.id)[0]]: r.del.id, [DELETED_F]: new Date(Date.now()).toISOString() } }, taskViewer_(me));
    if (!w || !w.ok) return say(text_('err-docket-saved')); }
  if (r.share) {
    const k = key(r.share.who), same = readKind_('person').rows.filter(p => key(pidOf_(p)) === k || key(p.handle) === k || key(firstNameOf_(p) + ' ' + lastNameOf_(p)) === k);
    if (!same.length) return say(text_('dk-say-no-account', { who: r.share.who }));
    if (same.length > 1) return say(text_('dk-say-which', { list: same.slice(0, 3).map(p => S(p.handle) || pidOf_(p)).join(', ') }));
    const w = taskSet_({ kind: 'task', id: r.share.id, who: pidOf_(same[0]), words: r.share.title }, taskViewer_(me));
    if (!w || !w.ok) return say(S(w && w.error) || text_('err-docket-saved'));
  }
  /* DONE IS THE SITE'S TICK: postSubmitAnswer_ itself (the lock, the write, the flush, an approval's tick), one row, answer 1, right. */
  /* A READING'S PLACE (docket-ask.gs): each note an ordinary entry on the task (verdict `said`), in the same one write as its tick. */
  const said = (r.notes || []).map(n => ({ id: newId_('s'), key: n.key, answer: n.words, verdict: 'said', at: Date.now(), label: n.words }));
  if (r.done || said.length) {
    let out = {}; try { out = JSON.parse(S(postSubmitAnswer_({ personId: pidOf_(me), items: said.concat(r.done ? [{ id: newId_('s'), key: r.done.key, answer: '1', verdict: 'right', at: Date.now(), label: r.done.label }] : []), sent: Date.now() }, 'submitAnswer', Date.now()).getContent())); } catch (e) { out = {}; }
    if (!out.success) return say(text_('err-docket-saved'));
  }
  return fine(r.say);
}
/* THE TASKS `me` IS ON (owner, 13 Dec: a lesson is just a task): every task they may see (sharedTasksOf_), its price to its maker alone. */
function docketSharedOf_(me) { return sharedTasksOf_(taskViewer_(me)); }

/* ---------- ASSIGNMENTS WENT INTO THE DOCKET (owner, 27 Nov: the one time list): each is a Docket to-do (its due a date, its minutes from its words,
   its course, weight, mark and noAI), moved by access.gs assignmentsToDocket27NovRun_; the `assignments` cell, its tool and its three actions went. */
/* A CHOICE KEPT AS A WORD (listTaskTidy_'s `word`): lowercase, hyphens for spaces. */
const assignWord_ = v => norm(S(v).trim()).replace(/[\s_]+/g, '-');

/* AN AVAILABILITY SLOT'S NAME (a day's id and an hour, "m09"), said once (dopost.gs reads it too). */
const AVAIL_SLOT_RE = /^(m|tu|w|th|f|sa|su)\d\d$/;

/* ---------- A FILE ON ONE'S OWN TASK (owner, 13 Dec: tasks hold files; built, not offered while adding on the site is off). The file door
   (kinds.json posts file:save) keeps the file in one private Drive folder (script property TASK_FILES_FOLDER, made the first time) and answers
   its id, which the task's `files` (schema.json, a list of Drive ids) holds. While settings.json taskCreate.value.on is false it refuses and
   keeps nothing. tools/checks/task-files.js § */
function postTaskFile_(body) {
  if (!(SHARED_SETTINGS.taskCreate || {}).on) return refuse_('err-not-authorised', 'off');
  const me = findPerson('', S(body.personId));
  if (!me || !pidOf_(me)) return refuse_('err-not-signed-in', 'not-signed-in');
  const data = S(body.data);
  if (!data || data.length > TASK_FILE_MAX_B64) return refuse_('err-not-authorised', 'size');
  /* A PICTURE ON THE TASK JUST ADDED (owner, 26 Dec: a post is a task you make with a picture): `edit` names it as the New task card's
     details do; only an image is taken there. */
  const pic = !!S(body.edit).trim();
  if (pic && !/^image\//.test(S(body.mime))) return refuse_('err-not-authorised', 'not-a-picture');
  const bytes = Utilities.base64Decode(data);
  /* KEPT ONCE BY ITS HASH (as a drawing is, library-figs.gs figsHash_): the same file sent twice is the one Drive file, named by its SHA-256. */
  const hash = figsHash_(data), ext = (/\.([A-Za-z0-9]{1,5})$/.exec(S(body.name)) || [])[1] || '', name = hash + (ext ? '.' + ext.toLowerCase() : '');
  const folder = propFolder_('TASK_FILES_FOLDER', FOLDERS_.taskFiles), same = folder.getFilesByName(name);
  const f = same.hasNext() ? same.next() : folder.createFile(Utilities.newBlob(bytes, S(body.mime) || 'application/octet-stream', name));
  if (!pic) return { success: true, file: f.getId(), task: S(body.task) };
  const put = docketOneWriter_(() => taskPicturePut_(findPerson('', pidOf_(me)) || me, S(body.edit).trim(), f.getId()));
  return put.error ? put : { success: true, file: f.getId() };
}
/* THE PICTURE WRITTEN ONTO THE TASK (its `image`, a Drive file's address: the one photo detail every card draws, schema.json card.photo), the
   newest task of that title in their own cell, by the one write of the cell. Who may then see it is the one rule (get-posts.gs postsPublic_). */
function taskPicturePut_(me, title, id) {
  const plan = docketPlanOf_(false, me), t = plan && plan.tasks.filter(x => x && S(x.title) === title).pop();
  if (!t) return { error: text_('err-docket-saved') };
  t.image = TASK_PIC_URL_(id);
  const rest = Object.assign({}, plan.got || {}); delete rest.lists;
  const cell = taskTidy_(JSON.stringify(Object.assign({ v: 1 }, rest, { lists: [{ name: 'Docket', tasks: plan.tasks }] })));
  if (cell.length > DOCKET_CELL_MAX) return { error: text_('err-docket-saved') };
  const out = JSON.parse(postSavePerson_({ personId: pidOf_(me) }, 'todo', cell).getContent());
  return out.success ? { success: true } : { error: text_('err-docket-saved') };
}
const TASK_PIC_URL_ = id => DRIVE_FILE_URL_ + id + '/view'; /* a Drive file's page (videos-drive.gs DRIVE_FILE_URL_) */
