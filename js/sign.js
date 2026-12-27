/* @family. — js/sign.js SIGNING IN (owner, 9 Dec): the People › Sign in task's one pill takes "handle PIN" and sends the one `verifyLogin`.
   A PIN lives in that send and SIGN.pin (Change PIN) and nowhere else: never the URL, storage or a log. because: word:law (the law where persons are sets who looks after a child and what may be agreed) */
/* How long a sign-in waits for the backend. § */
const SIGN_ = { waitMs: 30000 };
const SIGN_WAIT_MS = SIGN_.waitMs;
const SIGN = { step: '', who: '', pin: [], busy: false, at: '' };
/* A PERSON'S HANDLE AS SHOWN: its name alone, no "@" (owner, 4 Dec); none, their name. because: should.word */
const handleSay_ = u => String((u && u.handle) || '').replace(/^@+/, '') || (u && u.name) || '';
/* SIGNING IN IS A TASK (owner, 9 Dec): no sign-in screen and no Guest button; the site opens on the Finder for everyone, and People holds a
   "Sign in" task whose one pill (the same as every task's) takes "handle PIN". Signed in, the same task says "Sign out" and takes "sign out".
   The task is made here, never stored; shell.js stuffTasksBuild_ puts it among the people. because: site.form (one pill, one way) */
const SIGN_ITEM_ID = '_sign';
/* ONE OBJECT WHILE THE VIEWER IS THE SAME (signed in or not), so what is kept of a path's records (view.js keptKept_) stays kept across paints. */
const SIGN_ITEMS_ = {};
const signTask_ = (k, idf) => { const at = k + '|' + (idf || '') + '|' + (USER ? 1 : 0);
  return SIGN_ROWS_[at] || (SIGN_ROWS_[at] = { kind: k, _sign: true, [idf || 'person_id']: SIGN_ITEM_ID, first_name: sayRaw_({ w: USER ? 'sign-out' : 'sign-in-title' }), handle: '' }); };
const signTaskOf_ = x => !!(x && x._sign);
/* THE NEW TASK CARD (owner, 20 Dec: an ordinary card exactly like Sign in): made here, never stored, put among the tasks for a signed-in person
   only (shell.js stuffTasksFill_), reached through Task's steps like any card. The same as Sign in (`_sign`, so it is never split on and
   draws by signCard_), its one Write… tag; Enter adds an undated one-off to their own tasks through the Siri address's one add (backend
   post-account.gs docketDo_, by the docket:fetch door), made by them; then the tasks are loaded again. */
const NEW_TASK_ID = '_new', SIGN_ROWS_ = {};
const newTask_ = (k, idf) => { const at = 'new|' + k + '|' + (idf || '');
  return SIGN_ROWS_[at] || (SIGN_ROWS_[at] = { kind: k, _sign: 'new', [idf || 'id']: NEW_TASK_ID, title: sayRaw_({ w: 'new-task' }) }); };
const newTaskOf_ = x => !!(x && x._sign === 'new');
/* ITS DETAILS (owner, 20 Dec): one typeable box each beside Write…, typed and Enter, then empty, the same as Write…: When (its due) and Deadline
   (its last day, its own detail), read by the one shared date reader (dateOf_) only, a past or unread date said, never guessed; People, a
   first name each (the task joins their tasks by the one sharing set, `people`); Link, a web address (no upload: adding files on the site is
   off, settings.json taskCreate). Held on the card as its tags until Write… adds the task with them through the one add. */
const NEW_DETAILS_ = () => (SHARED_SETTINGS.newTask || {}).details || [];
const NEW_MAKES_ = () => Object.keys(TASK_KINDS.activity || {}).filter(a => (TASK_KINDS.activity[a] || {}).make === true); /* the activities anyone can make their own task of (schema.json `make`) */
const NEW_ = { said: '', busy: false, has: {}, last: '', adding: null }; /* `last`: the task just added, whose optional tags follow */
const newIso_ = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + (d.getHours() || d.getMinutes() ? 'T' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') : '');
/* A TAG ON THE TASK JUST ADDED (owner, 25 Dec): its due (a day or moment, by the one date reader dateOf_; a past or unread date said, never
   guessed), its notes, a person (a first name or handle each), written onto it at once (backend post-account.gs postDocketImport_ `edit`). */
/* A TAG'S VALUE AS SENT: a when or deadline by the one date reader, today or later, else null (said); anything else as typed. */
const newTagVal_ = (f, v) => { if (f !== 'when' && f !== 'deadline') return v; const d = dateOf_(v, true), day = new Date(); day.setHours(0, 0, 0, 0); return !d || d < day ? null : newIso_(d); };
/* THE TAGS SHOW AT ONCE (live walk, 26 Dec: When, Notes and People came only after the 5-15 s add): Enter puts the task on the card as added
   (NEW_.last) and its tags under it straight away; the add is saving in place (NEW_.adding), and a tag typed meanwhile waits for it, then is
   sent. An add that fails takes them away and says why. tools/checks/new-task-at-once.js */
function newTaskEdit_(f, v) {
  const val = newTagVal_(f, v); if (val == null) { NEW_.said = { w: 'new-task-date' }; paint(); return; }
  if (!NEW_.last) return; const last = NEW_.last; NEW_.busy = true; NEW_.said = v; paint(); /* A SEND SAYS IT IS WAITING (live walk, 26 Dec): tools/checks/new-task-waits.js */
  Promise.resolve(NEW_.adding).then(ok => { if (ok === false || NEW_.last !== last) { NEW_.busy = false; paint(); return; }
    return saved_(api({ action: 'task', what: 'docket', door: 'fetch', personId: USER.personId || USER.person_id || '', edit: last, f, v: val }), { again: () => newTaskEdit_(f, v), undo: e => { NEW_.busy = false; NEW_.said = e || { w: 'no-connection-retry' }; } })
      .then(d => { NEW_.busy = false; if (!d) { paint(); return; } NEW_.said = d.error || ''; if (!d.error) NEW_.has[f] = [].concat(NEW_.has[f] || [], v); paint(); if (!d.error) Promise.resolve().then(() => load()).catch(e => loadFailed_(String((e && e.message) || e))); }); });
}
/* A SHARED TASK'S TAG (owner.json Sharing: full access; the same tags as the New task card's, settings.json newTask): typed on its Share and
   Enter, written to the one stored task by the backend (post-account.gs docketSharedEdit_), whoever made it; then the tasks loaded again. */
const SHARED_SAID_ = {};
function sharedEdit_(sid, f, v, box) {
  v = String(v || '').normalize('NFKC').replace(/\s+/g, ' ').trim(); if (!USER || !sid || !v) return;
  const val = newTagVal_(f, v); if (val == null) { SHARED_SAID_[sid] = { w: 'new-task-date' }; paint(); return; }
  if (box) box.value = ''; SHARED_SAID_[sid] = v; paint(); /* what was typed stays in view while it is sent */
  saved_(api({ action: 'task', what: 'docket', door: 'fetch', personId: USER.personId || USER.person_id || '', shared: sid, f, v: val }), { again: () => sharedEdit_(sid, f, v), undo: e => { SHARED_SAID_[sid] = e || { w: 'no-connection-retry' }; } })
    .then(d => { if (!d) { paint(); return; } SHARED_SAID_[sid] = d.error || { w: 'saved' }; paint(); if (!d.error) Promise.resolve().then(() => load()).catch(e => loadFailed_(String((e && e.message) || e))); });
}
function newTaskAnswer_(typed, box, f) {
  const v = String(typed || '').normalize('NFKC').replace(/\s+/g, ' ').trim();
  if (!USER || NEW_.busy) return;
  if (!v) { NEW_.said = { w: 'new-task-how' }; paint(); return; }
  if (box) box.value = '';
  if (f && NEW_DETAILS_().indexOf(f) !== -1) { newTaskEdit_(f, v); return; }
  /* WHAT WAS TYPED STAYS IN VIEW WHILE IT IS SENT (live walk, iPhone 13, 26 Dec: the box emptied and the card said only how to type a task
     for the ~9 s the backend took, as if nothing was taken): the card says the words sent until the answer. tools/checks/new-task-waits.js */
  /* ITS OWN CARD AT ONCE, THE BLANK CARD EMPTY AGAIN (live walk, iPhone 13, 27 Dec; as Google Tasks): the task is drawn in the list from Enter
     (view.js askPendingAdd_), above the blank card, which is ready for the next; a failed add takes it out and the card says why. */
  const k = Object.keys(KINDS_()).find(n => [].concat((KINDS_()[n].ask || {}).from || []).some(a => a.item === 'docket:fetch')) || 'task' /* the kind its add lands in: the one asked from the docket */, mine = askPendingAdd_(k, v);
  const has = {}; NEW_.said = ''; NEW_.has = {}; NEW_.last = v; /* the tags at once, the add saving in place (newTaskEdit_ waits for it) */
  const before = NEW_.adding; let done = null; NEW_.adding = new Promise(r => { done = r; }); paint();
  const failed = said => { askPendingDrop_(k, mine); if (NEW_.last === v) { NEW_.last = ''; NEW_.has = {}; } NEW_.said = said; done(false); };
  /* ONE ADD AFTER ANOTHER (live walk, 27 Dec: two typed quickly were stored in the order they reached the backend, the second first): each add is
     sent once the one before it has answered, so the list keeps the order they were typed. tools/checks/new-task-own-card.js */
  Promise.resolve(before).then(() => saved_(api(Object.assign({ action: 'task', what: 'docket', door: 'fetch', personId: USER.personId || USER.person_id || '', words: v }, has, has.people ? { people: JSON.stringify(has.people) } : {})), { again: () => newTaskAnswer_(v, null), undo: e => failed(e || { w: 'no-connection-retry' }) }))
    .then(d => { if (!d) { paint(); return; } if (d.error) failed(d.error); else { done(true); } paint(); if (!d.error) Promise.resolve().then(() => load()).then(() => kindAsks_()).catch(e => loadFailed_(String((e && e.message) || e))); }); /* its own rows asked afresh (never a kept copy of the payload's asks) */
}
/* WHAT WAS TYPED INTO THE TASK'S PILL: "handle PIN" signs in (one handle per account: owner, 9 Dec); signed in, "sign out" signs out.
   The PIN is never kept: it goes in the one verifyLogin and the box is emptied. because: persons */
function signAnswer_(typed, box) {
  /* AS A PHONE'S KEYBOARD TYPES IT (owner, 10 Dec: iPhone): any space (a no-break one, a wide one), wide digits, a full stop the keyboard adds. */
  const v = String(typed || '').normalize('NFKC').replace(/[\s\u00a0\u2000-\u200b\u202f\u205f\u3000\ufeff]+/g, ' ').trim().replace(/[.,;]+$/, '');
  if (SIGN.busy) return; /* one send at a time; the typed text stays in the box, never dropped */
  if (box) box.value = '';
  SIGN.at = 'item'; /* what the site says next is said on this task (Change PIN says its own on one's own card) */
  /* A NAMED PARENT ACCEPTS (owner, 22 Dec): `accept @child` on this same card (backend post-signin.gs postParentAccept_). tools/checks/parent-confirm.js. */
  const acc = USER && /^accept\s+(@?\S+)$/i.exec(v);
  if (acc) { signSend_({ action: 'task', door: 'save', what: 'parent', personId: USER.personId || USER.person_id || '', child: acc[1] }, () => { SIGN.accepted = (SIGN.accepted || []).concat(acc[1].replace(/^@+/, '')); SIGN.said = { w: 'parent-accepted' }; paint(); }); return; }
  if (USER) { if (/^sign\s*out$/i.test(v)) { pathGo_({ t: 'signout' }); return; } SIGN.said = { w: 'sign-out-how' }; paint(); return; }
  /* ANYONE SIGNS UP, ONE WAY FOR EVERYONE (owner, 22 Dec): `new <first name> <PIN> [birthday] [@parent ...]` on this same card makes the
     account and signs it in (backend post-signin.gs postSignUp_); a child names each parent's @handle. tools/checks/sign-up.js. */
  const nu = /^new\s+(\S+)\s+(\d{4})(?:\s+(\d{4}-\d{2}-\d{2}))?((?:\s+@\S+)*)$/i.exec(v);
  if (/^new\s/i.test(v) && !nu) { SIGN.said = { w: 'msg-signup-how' }; paint(); return; }
  const m = nu ? [v, nu[1], nu[2]] : /^@?(\S+)\s+(\d{4})$/.exec(v);
  if (!m) { SIGN.said = { w: 'sign-in-how' }; paint(); return; }
  const who = m[1], pin = m[2];
  /* ONE ROUND TRIP (backend dopost.gs signInWithPayload_): the entry carries the signed-in payload; load() draws from it, asking nothing more. */
  signSend_(nu ? { action: 'signUp', firstName: who, pin, dob: nu[3] || '', parents: JSON.stringify((nu[4] || '').trim().split(/\s+/).filter(Boolean)) } : { action: 'verifyLogin', email: who, name: who, pin, payload: 1 }, d => {
    const pay = d.payload && typeof d.payload === 'object' ? d.payload : null;
    USER = Object.assign({}, d); delete USER.payload; if (!USER.name) USER.name = d.handle || who;
    window.BOOT_GET = pay ? Promise.resolve({ ok: true, json: () => pay }) : null;
    SIGN.who = handleSay_(USER); /* SIGNING IN CHANGES ONLY THE DATA, NEVER WHERE YOU ARE (owner, 5 and 24 Dec) */ saveUser_(); window.PAYLOAD_IN = false; paint(); Promise.resolve().then(load) /* a throw inside load() is a rejection, never a sign-in stuck busy (owner, 11 Dec) */.catch(e => loadFailed_(String((e && e.message) || e))).then(() => { if (!window.PAYLOAD_IN) { window.PAYLOAD_IN = true; paint(); } });
  });
  /* SAID AT ONCE (owner, 10 Dec: a slow sign-in looked like nothing): "Signing in…" on the task until the answer or the error replaces it. */
  if (SIGN.busy) { SIGN.said = { w: 'signing-in' }; paint(); }
}
/* THE TASK'S CARD: its title, what the site said, the one pill and Submit, as on every task. because: site.form */
/* AN ORDINARY CARD (owner, 13 Dec card spec): its picture tag a key, its name tag, its one text tag (how to sign in, or what the site said), the one pill. */
const signCard_ = x => !newTaskOf_(x) ? taskCardOf_({ pic: '\u{1F511}', title: say_({ w: USER ? 'sign-out' : 'sign-in-title' }), html: [
  pill_('line', { text: SIGN.said && SIGN.at === 'item' ? SIGN.said : { w: USER ? 'sign-out-hint' : 'sign-in-how' } }),
  (a => USER && a.length ? pill_('line', { text: { w: 'parent-asks', vars: { who: a.map(h => '@' + h).join(', ') } } }) : null)((DATA.parentAsks || []).filter(h => (SIGN.accepted || []).indexOf(h) === -1)),
  pill_('answer', { html: pill_('line', { html: pill_('box', { attrs: { value: '', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' }, data: { k: SIGN_ITEM_ID, sign: '1' }, label: { w: USER ? 'sign-out' : 'sign-in-title' }, hint: { w: USER ? 'sign-out-hint' : 'sign-in-hint' } }) }) })].filter(Boolean) }) : taskCardOf_({ pic: '\u{270F}\u{FE0F}', title: say_({ w: 'new-task' }), html: [
  pill_('line', { text: NEW_.said || { w: 'new-task-how' } })].concat(NEW_DETAILS_().map(f => [].concat(NEW_.has[f] || []).map(t => pill_('line', { text: String(t) }))).flat(),
  [pill_('answer', { html: pill_('line', { html: pill_('box', { attrs: { value: '', autocomplete: 'off' }, data: { k: NEW_TASK_ID, sign: 'new' }, label: { w: 'new-task' }, hint: { w: 'write' } }) }) })],
  NEW_.last && !NEW_.has.image && switchOn_('taskCreate') ? [pill_('row', { html: pill_('typed', { attrs: { type: 'file', accept: 'image/*', class: 'new-task-pic', 'aria-label': sayRaw_({ w: 'task-photos' }) } }) })] : [], /* a picture makes it a post (newTaskPic_) */
  NEW_.last && !NEW_.has.activity ? [pill_('row', { html: NEW_MAKES_().map(a => pill_('choice', { do: 'new-activity', data: { v: a }, text: TASK_KINDS.activity[a].noun })) })] : [], /* what it is: a LEGO check, a room organiser (kinds `make`) */
  (NEW_.last ? NEW_DETAILS_() : []).map(f => pill_('answer', { html: pill_('line', { html: pill_('box', { attrs: { value: '', autocomplete: 'off' }, data: { k: NEW_TASK_ID + f, sign: 'new', f }, label: label_('task', f), hint: label_('task', f) + '\u2026' }) }) }))) }); /* NO SUBMIT TAG (owner, 13 Dec tag rule): the pill takes Enter */
/* A PICTURE ON THE TASK JUST ADDED (owner, 26 Dec: "you create a task, but it's basically a post. So you can post a picture"): chosen on the
   New task card once Write… has added it, made no bigger than the screen ever shows it (settings.json postPicture), sent through the one file
   door with `edit` naming the task, as its other details are (backend post-account.gs postTaskFile_, kept in the site's Drive by its hash),
   then the tasks loaded again: the card wears it (shell.js taskPic_). tools/checks/posts.js */
function newTaskPic_(file) {
  if (!USER || NEW_.busy || !NEW_.last || !file || !/^image\//.test(file.type || '') || !switchOn_('taskCreate')) return;
  const last = NEW_.last; NEW_.busy = true; NEW_.said = file.name || { w: 'task-photos' }; paint(); /* what was chosen stays in view while it is sent */
  const send = data => Promise.resolve(NEW_.adding).then(ok => (ok === false || NEW_.last !== last ? (NEW_.busy = false, paint()) : saved_(api({ action: 'task', door: 'save', what: 'file', personId: USER.personId || USER.person_id || '', edit: last, name: (file.name || 'picture').replace(/\.[^.]*$/, '') + '.jpg', mime: 'image/jpeg', data }), { again: () => send(data), undo: e => { NEW_.busy = false; NEW_.said = e || { w: 'no-connection-retry' }; } })
    .then(d => { NEW_.busy = false; if (!d) { paint(); return; } NEW_.said = d.error || ''; if (!d.error) { NEW_.has.image = [file.name || '']; if (d.file && typeof PHOTO_KEPT_ === 'object') PHOTO_KEPT_[d.file] = 'data:image/jpeg;base64,' + data; /* DRAWN AT ONCE FROM THE PHONE'S OWN COPY (live walk, 26 Dec: a new post's picture took ~10 s, asked back of Drive by photo:fetch): the picture just sent is the one the card wears, kept for the visit. tools/checks/post-pic-local.js */ } paint(); if (!d.error) Promise.resolve().then(() => load()).catch(e => loadFailed_(String((e && e.message) || e))); }))); /* after its task's add (NEW_.adding) */
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => { const P = SHARED_SETTINGS.postPicture || {}, L = P.width * P.ratio, k = Math.min(1, L / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); send(String(c.toDataURL('image/jpeg', P.quality)).split(',')[1] || ''); };
  img.onerror = () => { URL.revokeObjectURL(url); NEW_.busy = false; NEW_.said = { w: 'no-connection-retry' }; paint(); };
  img.src = url;
}
document.addEventListener('change', e => { const b = e.target; if (b && b.classList && b.classList.contains('new-task-pic') && b.files && b.files[0]) { newTaskPic_(b.files[0]); b.value = ''; } });
document.addEventListener('keydown', e => { const t = e.target; if (t && t.dataset && t.dataset.sign && e.key === 'Enter') { e.preventDefault(); if (t.dataset.sign === 'new') newTaskAnswer_(t.value, t, t.dataset.f); else if (t.dataset.sign === 'shared') sharedEdit_(t.dataset.sid, t.dataset.f, t.value, t); else signAnswer_(t.value, t); } });
/* A DIGIT KEY: only Change PIN has keys now (sign-in is typed into the task's pill). */
function signDigit_(d) { if (!SIGN.busy && /^\d$/.test(d) && USER && SIGN.step === 'change') signPinDigit_(d); }
/* ONE SIGN FLOW (owner, point 42): sign in, change PIN, sign out and an ended session share SIGN (one state) and this one way to
   send: busy while it runs; a entry that is not a match is said inline on the path and the digits start again; no answer at all goes through the
   one error path (store.js saved_): "No connection · tap to retry", the tap sends it again. because: should.now (fewest parts: one error, one way out) */
function signSend_(body, ok, o = {}) {
  const step = SIGN.step, again = () => { SIGN.step = step; SIGN.busy = true; SIGN.said = ''; paint(); send(); };
  const back = () => { SIGN.busy = false; SIGN.pin = []; SIGN.step = step; SIGN.said = { w: 'no-connection-retry' }; }; /* a failure said on the card too, never silent */
  /* NEVER SILENT (owner, 10 Dec): a send with no answer in SIGN_WAIT_MS fails as "No connection · tap to retry", so a tap is never lost to a hung line. */
  const send = () => saved_(Promise.race([api(body), new Promise(r => setTimeout(() => r({ error: 'no answer' }), SIGN_WAIT_MS))]).then(d => (d && d.success === false ? { said: d.error || { w: 'sign-not-matched' } } : d)), { again, undo: back })
    .then(d => { if (!d) return; SIGN.busy = false; SIGN.pin = [];
      if (d.said) { back(); SIGN.said = d.said; paint(); return; }
      SIGN.step = ''; SIGN.said = ''; ok(d); });
  SIGN.busy = true; SIGN.said = ''; paint(); send();
}
/* CHANGE PIN (owner, 4 Dec): on their own settings; the current PIN's four digits, then the new PIN's four, each a dot on the path; the
   eighth saves. A wrong current PIN is one entry pill, and the digits start again. The digits live in SIGN.pin only. because: persons */
function signPinChange_() { if (!USER || SIGN.busy) return; SIGN.at = ''; SIGN.step = SIGN.step === 'change' ? '' : 'change'; SIGN.pin = []; SIGN.said = ''; paint(); }
function signPinDigit_(d) {
  if (SIGN.pin.length >= 2 * SIGN_PIN_LEN) return;
  SIGN.pin.push(d); SIGN.said = '';
  if (SIGN.pin.length < 2 * SIGN_PIN_LEN) { paint(); return; }
  const currentPin = SIGN.pin.slice(0, SIGN_PIN_LEN).join(''), newPin = SIGN.pin.slice(SIGN_PIN_LEN).join('');
  signSend_({ action: 'task', door: 'save', what: 'pin', personId: USER.personId || USER.person_id || '', currentPin, newPin }, d => {
    if (d.token) { USER.token = d.token; saveUser_(); }
    SIGN.said = { w: 'pin-changed' }; paint(); });
}
function signOut_() { USER = null; SIGN.step = ''; SIGN.pin = []; SIGN.said = ''; SIGN.busy = false; saveUser_(); if (typeof STUFF === 'object' && STUFF) STUFF.fresh = true; /* a step the guest has nothing under leaves the address, as on a fresh load (shell.js doorTaken_) */ load(); } /* SIGNING OUT CHANGES ONLY THE DATA, NEVER WHERE YOU ARE (owner, 5 Dec: rule 1). */
/* THE DIGIT KEYS, and any pill beside them. */
const signKeys_ = (more) => pill_('row', { html: '1234567890'.split('') /* a phone's keypad order (the owner's demo, 6 Dec) */.map(d => pill_('choice', { do: 'sign-digit', data: { d }, text: d })).concat(more || []) });
