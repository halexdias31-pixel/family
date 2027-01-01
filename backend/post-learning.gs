/* post-learning.gs: doPost's handlers for saved working, answers, and the library (1130).
   Named in `postActions_()`, dopost.gs, after its gate; § notes: docs/notes/backend/dopost.gs.md. */



/* ---------- AN ANSWER SENT, KEPT AS AN EVENT § */
function postSubmitAnswer_(body, action, began) {
  return answersLocked_(body, text_('msg-no-answer'), pid => {
    /* FRESH ROWS UNDER THE LOCK. A copy read before the lock was taken is the copy the other
       request was about to change — and the ids already written are what this asks of it. */
    const out = entrysAppend_(pid, body.items, body.sent);
    /* WRITTEN, THEN FLUSHED, THEN SAID — the stamp `entrysFor_` keys this child's copy by moves only once the rows are on the sheet for another request to read § */
    if (out.wrote) {
      try { SpreadsheetApp.flush(); } catch (err) { /* flush is an early write; Apps Script writes at the end anyway */ }
      entrysTouched_(pid);
      /* THE OWNER'S TICK ON AN "Approve print" TASK APPROVES IT (backend/print-post.gs printTicked_); a failure there never loses the tick. */
      try { printTicked_(pid, body.items); } catch (err) { /* said on the requester's task when asked for its status */ }
    }
    return out;
  });
}

/* `postSaveAnswers_` WAS HERE: a draft kept on the account (`answer:save`); no page sent one any more, so it went with answers-gone-7dec (7 Dec). */

/* BOTH OF THEM: signed in, some tasks, then `write(personId)` under the lock on fresh rows; the stored payload stands. */
function answersLocked_(body, none, write) {
  const me = findPerson('', S(body.personId));
  if (!me || !pidOf_(me)) return refuse_('err-sign-in-first', 'not-signed-in');
  /* EACH QUESTION'S VERDICT IS THE SERVER'S (owner, 24 Dec; post-marks.gs), marked before the lock is taken. */
  const tasks = marksVerdicts_(Array.isArray(body.items) ? body.items : []);
  if (!tasks.length) return jsonOut({ error: none });
  let out = {};
  const busy = withWriteLock_(() => { clearCache(); out = write(pidOf_(me)); },
    { keepPayload: 'after', busy: () => refuse_('err-busy-resend', 'busy') });
  if (busy) return busy;
  if (out.error) return jsonOut({ error: out.error });
  return jsonOut({ success: true, saved: out.saved });
}


/* ---------- THE LIBRARY'S WORDS AND ANSWERS (397): a few tasks at a time, to the token's person; no daily cap (owner, 16 Nov) ---------- */
/* `libItems` WAS ITS OWN DOOR until 15 Nov (server-path slice 5): readTasks reads the library through libTasksEntry_ alone. */

/* THE LIBRARY READ ITSELF, as a entry object: libItems and readTasks both answer through it, so their steps are one. */
function libTasksEntry_(body) {
  /* A GUEST (owner, 15 Nov) reads by the device she says she is — questions too (owner, 17 Nov: kinds.json `see.who: anyone`). */
  const guest = S(body.guest).replace(/[^A-Za-z0-9-]/g, '').slice(0, TAG_MAX);
  const me = findPerson('', S(body.personId)) || (guest ? { person_id: 'guest:' + guest, roles: '' } : null);
  if (!me || !pidOf_(me)) return errOf_('err-sign-in-first', 'not-signed-in');
  const asked = Array.isArray(body.ids) ? body.ids : [];
  const ids = [];
  asked.forEach(v => { const t = S(v); if (/^(q|ct|pr|pj|in):[A-Za-z0-9][A-Za-z0-9 _.:#|()-]{0,159}$/.test(t) && ids.indexOf(t) === -1) ids.push(t); });
  if (!ids.length) return { error: text_('msg-which-items-nothing-was-asked-for') };
  if (ids.length > LIB_PER_CALL) return { error: text_('msg-at-most-items-at-a-time', { v1: LIB_PER_CALL }) };
  if (!libReady_()) return { error: text_('msg-the-library-is-still-being-copied'), why: 'lib-not-ready' };
  /* NO KEY LEAVES THE SERVER (owner, 24 Dec; post-marks.gs): a question's words without what answers it, a mark scheme's (asked by its own id) only its own. */
  /* WHERE A GET'S TIME GOES (31 Dec: uncached gets of 20 questions 10-33 s): `took` asks for each part's seconds back (libTook_), no words of them */
  /* A GENERATED SET'S SCHEME FIRST (live walk, 31 Dec: a guest's 6-mark answer waited 13-16 s for its scheme, 12 s of it a whole id column read
     fresh because no book holds a generated question and every library write forgets that miss): what its own set answers is never looked for
     in the books. tools/checks/gen-scheme-first.js */
  const gen = libTook_('gen', () => marksGenTasks_(ids, {}, body.papers)), base = marksBaseIds_(ids).filter(b => gen[b] == null);
  const got = base.length ? libTook_('content', () => libContent_(base)) : { tasks: {} }, tasks = libTook_('public', () => marksPublicTasks_(ids, Object.assign({}, got.tasks, gen), !!body.flags));
  const out = { success: true, tasks: tasks, missing: ids.filter(t => !Object.prototype.hasOwnProperty.call(tasks, t)), gen: libGen_() };
  if (body.took) out.took = libTookSaid_();
  return out;
}

/* THE OWNER ALONE (owner, 9 Dec: no roles): each owner-only handler asks this first, of the row the token resolved to; null lets them through. */
function ownerOnly_(body) { return holdsSite_(findPerson('', S(body && body.personId))) ? null : refuse_('err-not-authorised', 'not-allowed'); }
/* ONE WAY TO THE SERVER (step 2, slice 1): tasks of one kind by id, as the table allows. Beside libItems, not instead of it. */
/* A library kind is read by libItems' own steps (signed in, the same reader), so it can never give more than libItems did. */
/* AN INSERT (a reading extract) is read beside its questions (owner, 24 Nov: extracts said "Couldn't load this" — the kind was never served). */
/* A library kind's wire prefix is its LIB_FILES `prefix` (kinds.json library), said once there. because: word:derive (least work: a copy is work that helps nobody) */
const readTasksLib_ = kind => Object.keys(LIB_FILES).map(k => LIB_FILES[k]).find(f => f.kind === kind);
/* THE TABLE'S TASK KIND FOR EACH (owner, 15 Nov): a question is a question; everything else the library serves is ONE kind, `library`; an insert is made for its questions, so it goes with them. because: persons (a task belongs with the end it was made for) */
const READ_ITEMS_SHELF = { question: 'question', content: 'library', practical: 'library', project: 'library', insert: 'question' };
function readTasksRole_(me) {
  return me ? 'member' : 'anyone';
}
/* ONE WAY TO THE SERVER (step 2, slice 2): people and answers, each answered by its handler in `taskDoors_` (kinds.json `posts` `items`). */
/* `self` is your own only; `other` is somebody else's, an admin's alone; `logged` leaves a lens_log row of ids; `blank` lets an admin ask for none (a new person's form). */
function readTasksOwn_(kind, how, body, began, verb) {
  const me = findPerson('', S(body.personId));
  const role = readTasksRole_(me);
  if (!me || !pidOf_(me) || !taskMay_(kind, verb || 'read', role)) return refuse_('err-not-authorised', 'refused');
  const ids = Array.isArray(body.ids) ? body.ids.map(S).filter(Boolean) : [];
  if (ids.length > 1) return jsonOut({ error: text_('msg-one-at-a-time') });
  const self = pidOf_(me), want = ids[0] || '';
  /* THE WHOLE REQUEST (step 6), who asks the token's; an admin asking after somebody else is handed only who, below. */
  const b = Object.assign({}, body, { name: personDisplayName(me), personId: self, action: kind + ':' + (verb || 'read') });
  delete b.target; delete b.targetId;
  if (how.self && (!want || want === self)) return how.self(b, kind + ':' + (verb || 'read'), began);
  /* SOMEBODY ELSE'S: an admin's alone, asked of the row the token resolved to. */
  if (!how.other || !holdsSite_(me)) return jsonOut({ error: text_('msg-only-your-own'), why: 'refused' });
  if (!want && !how.blank) return jsonOut({ error: text_('msg-whose-nobody-was-asked-for') });
  const o = { token: body.token, name: b.name, personId: self, targetId: want, target: want };
  if (how.logged && want !== self) {
    const r = readKind_('person').rows.find(x => pidOf_(x) === want);
    if (r) lensLog_(me, r, 'readTasks:' + kind, ['(opened)']);
  }
  return how.other(o, kind + ':' + (verb || 'read'), began);
}
function postReadTasks_(body, action, began, verb) {
  verb = verb === 'list' ? 'list' : 'read';
  /* THE GATE IS `anyone` (15 Nov), so WHO ASKS IS THE TOKEN'S, never a personId the request names; a dead token is signed out, not a guest. */
  const who = S(body.token) ? authWhoIs_(body.token) : null;
  if (S(body.token) && !who) return refuse_('err-sign-in-again', 'signed-out');
  body = Object.assign({}, body, { personId: who ? pidOf_(who) : '', name: who ? personDisplayName(who) : '' });
  /* A LIBRARY TASK IS ASKED BY ITS LEARNING ACTIVITY (step 3a: a folded kind is a task with `activity`), else by its kind. */
  const kind = S(body.activity) || S(body.kind);
  const doors = taskDoors_();
  if (Object.prototype.hasOwnProperty.call(doors, kind + ':' + verb)) return readTasksOwn_(kind, doors[kind + ':' + verb], body, began, verb);
  if (verb === 'list' || !readTasksLib_(kind)) return jsonOut({ error: text_('msg-that-kind-cannot-be-read-here'), why: 'kind' }); // because: word:derive (least work: a copy is work that helps nobody)
  const me = who;
  if (!taskMay_(READ_ITEMS_SHELF[kind], 'read', readTasksRole_(me))) return jsonOut({ error: me ? text_('err-not-authorised') : text_('err-sign-in-first'), why: me ? 'kind' : 'signed-out' });
  const pre = readTasksLib_(kind).prefix + ':';
  const asked = Array.isArray(body.ids) ? body.ids : [];
  if (asked.some(v => S(v).indexOf(pre) !== 0)) return jsonOut({ error: text_('msg-every-id-must-be-a', { v1: kind, v2: pre }) });
  /* A DEPLOY'S OWN READS NEVER SPEND THE DAY'S FETCHES (1 Jan: the day's UrlFetch quota spent again by 10:45, 14,406 of it Drive's API:
     public-words.yml, after every deploy, reads every public row's words as `device: 'deploy'`, each picture not cached one fetch): its
     pictures are read through DriveApp (library-figs.gs figsById_). A visitor's stay fetched side by side. tools/checks/figs-deploy-drive.js */
  if (S(body.device) === 'deploy') FIGS_BY_DRIVE_ = true;
  const out = libTasksEntry_({ personId: body.personId, ids: asked, papers: body.papers, flags: body.flags, took: body.took, guest: me ? '' : S(body.device) || 'unknown' });
  out.kind = kind;
  return jsonOut(out);
}

/* ONE WAY TO THE SERVER (step 2, slice 3): save and delete. Gated by kind:verb (taskMay_, permissions.json task rows), then answered */
/* by its handler in `taskDoors_` (kinds.json `posts` `items`) with the very same request, so the details, checks and logging are that handler's. */
function tasksWrite_(verb, body, began) {
  const b = Object.assign({}, body);
  delete b.item;
  return taskDoor_(S(body.item), verb, b, began);
}
/* THE ONE DOOR ITSELF: the `item` action's, and every old action name's (kinds.json `item`; tools/permissions.js dopostGs), the request as sent. */
function taskDoor_(task, verb, body, began) {
  const how = taskDoors_()[task + ':' + verb];
  if (!how || !how.self) return jsonOut({ error: text_('msg-that-kind-cannot-be-here-yet', { v1: (verb === 'save' ? 'saved' : 'deleted') }), why: 'kind' });
  const b = Object.assign({}, body, { action: task + ':' + verb });
  const me = findPerson('', S(b.personId));
  /* THE PRIVACY RULES IN ONE PLACE: who may write is the kind:verb's tiers (taskMay_); whose row is the handler's own `self`. */
  if (!me || !pidOf_(me) || !taskMay_(task, verb, readTasksRole_(me))) return refuse_('err-not-authorised', 'not-allowed');
  return how.self(b, task + ':' + verb, began);
}

/* THE TOOLS' COPY OF THE PRIVATE HALF — a page out, rows back in (tools/content.js library). Admin only, at the gate. */
function postLibExport_(body, action, began) {
  { const no = ownerOnly_(body); if (no) return no; }
  return jsonOut(libExport_(body.file, body.from, body.count));
}

function postLibImport_(body, action, began) {
  { const no = ownerOnly_(body); if (no) return no; }
  return jsonOut(libImport_(body.pack, findPerson('', S(body.personId))));
}


