/* @family. — js/find-account.js BOOKINGS, THE FEED AND YOUR ACCOUNT AS PAGES (cut from find-levels.js; Find is read as one by tools/find-src.js). */
/* THE FRONT MENU'S ANSWER, read through `DOOR_FIELD` (find-finder.js) — the one name every writer and reader of it uses (1040 friction). */

const jobRoomForm_ = j => cardBlock_({ type: 'group', look: 'rc-form room-form', blocks: [
  { type: 'field', cap: 'the room in the venue — the family sees it', blocks: [{ type: 'control', attrs: { class: 'room-name', value: j.room || '', autocomplete: 'off', maxlength: ((ITEM_KINDS.kinds.booking.fields || []).find(F => F.f === 'room') || {}).max } }] },
  { type: 'group', look: 'btn-row', tiles: [{ form: true, act: 'job-room', data: { id: String(j.id) } }] },
  { type: 'group', tag: 'p', look: 'note room-said', attrs: { 'aria-live': 'polite' } }] });
on('job-room', el => {
  const f = el.closest('.room-form');
  const room = ((f && (f.querySelector('.room-name') || {}).value) || '').trim();
  const said = f && f.querySelector('.room-said');
  el.disabled = true;
  api({ action: 'setRoom', jobId: el.dataset.id, room, name: USER.name, personId: USER.personId })
    .then(d => {
      if (!d || d.error) { if (said) said.textContent = (d && d.error) || text_('not-saved'); el.disabled = false; return; }
      const j = (DATA.liveJobs || DATA.jobs || []).find(x => String(x.id) === String(el.dataset.id));
      if (j) j.room = room;
      toast(text_('room-saved')); repaint();
    })
    .catch(() => { el.disabled = false; toast(text_('not-saved')); });
});
/* ---------- SIGNING IN AND OUT, ON A PAGE OF ITS OWN § */
/* ---------- WHICH ROW IS YOU, ASKED IN ONE PLACE § */
function mineIs_(t, u = USER) {
  /* ---------- AND A STRANGER HAS NO ROW, WHICH THIS DID NOT HAVE TO KNOW BEFORE § */
  if (!u) return false;
  /* ---------- AN ID ON BOTH SIDES DECIDES, AND THE NAME IS ONLY FOR A ROW WITHOUT ONE § */
  if (t && u.personId && t.personId) return String(t.personId) === String(u.personId);
  return !!t && (
    (u.handle && t.handle && norm(t.handle) === norm(u.handle)) ||
    (u.name && t.title && norm(t.title) === norm(u.name)) ||
    (u.name && t.name && norm(t.name) === norm(u.name)));
}
/* ---------- YOUR OWN ROW, WHEREVER IT COMES FROM § */
function myCardRow_(u = USER) {
  return (DATA.tutors || []).filter(t => mineIs_(t, u))[0] || {
    /* ---------- THE HANDLE IS PRINTED UNDER THE NAME, SO IT IS NOT SAID IN IT TOO § */
    title: nameBesideHandle_(u.name, u.handle) || 'Signed in',
    role:  roleOf(u.role || 'student'),
    handle: u.handle,
    /* YOUR PICTURE AS THE PICKER LAST KEPT IT (`profile.photo`, written by `pfpTake_`), else the sign-in reply's. § */
    image: (u.profile && typeof u.profile.photo === 'string') ? u.profile.photo : (u.image || u.photo || ''),
    avatar: u.avatar || '',
    rate:  u.rate,
    teaches: [],
    personId: u.personId,
    /* ---------- `dbs` IS DELIBERATELY ABSENT HERE, AND ABSENT IS NOT `false` § */
  };
}
/* YOUR FAMILY AS `doGet` SENT IT, less you; `famMine` only when it was sent for you. */

/* ONE FAMILY MEMBER'S CARD, their tutor row under it when they teach. */

/* FOR AN ADMIN, EVERYBODY ELSE IN THIS COLUMN, each with New PIN. */

/* YOUR OWN CARD, IN A LIST OF ONE OR NONE. */

/* `col` IS THE PEOPLE COLUMN (453): 'students' or 'parents' — a card per person you may already see, by category. */

/* ---------- SIGNING IN IS FIND'S FIRST STEP (owner, 13 Nov; 15 Nov) ---------- */
/* Signed out, the first menu is only the blank tag, typed on the site's keypad; then the digits, each picked one a * tag; tapping it takes it off. */
/* The digits live in `SIGN.pin` for the call and nowhere else: never a chip's value, the URL, history, storage or a log. */
/* A wrong PIN says nothing and clears nothing, as a Find path that matches nothing: the person takes ● tags off themselves. */
const SIGN = { step: '', who: '', pin: [], busy: false, wrong: false, known: null, card: '', dots: 0 };
/* A SHARED LINK OPENS ITS CARD (owner, 30 Nov): arriving signed out on `?card=`/`?tutor=` is arriving as a guest, never stopped at the sign-in tags. */
try { if (/[?&](card|tutor)=/.test(location.search)) SIGN.step = 'guest'; } catch (e) { /* no address: the sign-in tags as ever */ }
/* ITS TWO FIELDS ARE kinds.json's person form `sign-in` (the name, then the PIN's digits), drawn by the one tag maker `askTags_` (form.js). */
const signField_ = f => formAsk_('sign-in', f);
const signAsking_ = () => !USER && SIGN.step !== 'guest';
const signPaint_ = () => finderEach_(() => paintStuff());
function signMenu_() {
  if (!signAsking_()) return null;
  if (SIGN.busy) return [{ type: 'wait', on: true }];
  /* MAKE AN ACCOUNT IS ASKED HERE A FIELD A STEP (`sign-join`, askMenu_); sending it says what the link does. */
  const join = () => askMenu_('sign-join', { done: REG_NOTE[askOf_('sign-join').v.who] || '' });
  if (SIGN.step === 'join') return join();
  if (SIGN.step === 'pin') {
    if (SIGN.card === 'forgot' && typeof signForgotSpec_ === 'function') return [{ type: 'card', spec: signForgotSpec_() }];
    if (SIGN.card === 'join') return join();
    /* FOUR PICKED AND NOT IN: nothing at all, as a path that matches nothing. */
    /* A NAME NO ACCOUNT ANSWERS TO keeps Make an account on offer, and nothing else. */
    if (SIGN.wrong || SIGN.pin.length >= SIGN_PIN_LEN) return SIGN.known === false && !SIGN.busy
      ? [{ type: 'choices', rows: [{ look: 'sign-more', options: [{ text: text_('make-an-account'), act: 'sign-join-card' }] }] }] : [];
    const more = [SIGN.pin.length ? null : { text: 'Forgot PIN', act: 'sign-forgot' },
      SIGN.known === false ? { text: text_('make-an-account'), act: 'sign-join-card' } : null].filter(Boolean);
    return [{ type: 'choices', rows: [
      askTags_('sign-in', signField_('pin'), { act: 'sign-digit' }), { look: 'sign-pin-row', options: [signPinBox_()] }]
      .concat(more.length ? [{ look: 'sign-more', options: more }] : []) }];
  }
  /* ONE BOX ON ONE FINDER: Find's carries the id the checks read. */
  /* THE BLANK TAG YOU TYPE YOUR NAME ON, AND ONE TAG BESIDE IT, Guest (owner, 16 Nov): one way in, no Google row. */
  const box = signBoxOpt_(FINDER === FINDERS.stuff);
  return [{ type: 'choices', rows: [{ look: 'sign-who', options: [{ text: 'Guest', act: 'sign-guest' }, box, signPinBox_()] }] }];
}
/* THE PIN AS A REAL PASSWORD BOX BEHIND THE DIGIT TAGS (owner, 1 Dec: Keychain fills it): its meaning is the schema's (`means`, acOf_), the tags
   write into it, and a fill (Keychain, or typing) is read as those taps would be. Unseen and untappable; it is there for the phone to find. */
const signPinBox_ = () => ({ look: 'sign-type sign-pin-type', box: { id: 'in-pin', cls: 'sign-pin-box', type: 'password', inputmode: 'numeric',
  autocomplete: acOf_(signField_('pin')), label: 'PIN', value: (SIGN.pin || []).join('') } });
document.addEventListener('input', e => {
  const t = e.target;
  if (!t || !t.classList || !t.classList.contains('sign-pin-box') || USER) return;
  const digits = String(t.value || '').replace(/\D/g, '').slice(0, SIGN_PIN_LEN);
  if (SIGN.step !== 'pin') { const name = document.querySelector('.sign-box'); if (!name || !String(name.value || '').trim()) return; signWho_(name); }
  if (digits.length < SIGN_PIN_LEN) return;
  SIGN.pin = []; SIGN.wrong = false;
  digits.split('').forEach(signDigit_);
});
/* THE BLANK TAG AS DATA (the checks draw it alone through `signBox_`); a text box, so the site's keypad opens on its letters. */
const signBoxOpt_ = mine => askTags_('sign-in', signField_('who'), { id: mine ? 'in-name' : '', cls: 'sign-box', value: SIGN.who });
/* THE STEP'S CHIPS, first in the row: the name, then a ● per digit, each with its own ×; they stay once signed in (owner, 15 Nov). */
function signChips_() {
  /* DATA FOR THE MENU CARD'S TAGS: a ● says only how many digits, never which. */
  const chip = (text, act, label) => ({ base: 'chip', look: 'sm sign-chip', text: text, act: act, label: label, x: { label: label }, colour: false });
  /* A * PER DIGIT (owner, 16 Nov); the whole tag is the button that takes that digit off, its × only shows it. */
  const dot = i => ({ base: 'chip', look: 'sm sign-dot', text: '*', act: 'sign-dot-drop', data: { i: i }, label: 'Remove this digit', x: { label: 'Remove this digit' }, colour: false });
  if (USER) {
    /* THE LOGIN HANDLE, ONE FORM EVERYWHERE (owner, 17 Nov); the ● tags kept on the stored sign-in, so a refresh keeps them. */
    const h = String(USER.handle || '').replace(/^@/, '').trim();
    const who = h ? '@' + h : (SIGN.who || String(USER.name || '').trim());
    const n = USER.pinDots == null ? SIGN_PIN_LEN : USER.pinDots;
    return [Object.assign(chip(who, 'me-open', 'Your account'), { x: { label: 'Sign out ' + who, act: 'signout' } })].concat(Array.from({ length: n }, (_, i) => dot(i)));
  }
  if (SIGN.step === 'guest') return [chip('Guest', 'sign-restart', 'Sign in instead')];
  if (SIGN.step === 'join') return [chip(text_('make-an-account'), 'sign-restart', 'Back to sign in')].concat(askChips_('sign-join'));
  if (SIGN.step !== 'pin') return [];
  const card = SIGN.card === 'forgot' ? [chip('Forgot PIN', 'sign-card-off', 'Back to the PIN')]
    : SIGN.card === 'join' ? [chip(text_('make-an-account'), 'sign-card-off', 'Back to the PIN')].concat(askChips_('sign-join')) : [];
  return [chip(SIGN.who, 'sign-restart', 'Not ' + SIGN.who)].concat(SIGN.pin.map((_, i) => dot(i)), card);
}
on('sign-guest', () => { SIGN.step = 'guest'; SIGN.pin = []; signPaint_(); });
on('sign-join', () => { SIGN.step = 'join'; SIGN.pin = []; signJoinStart_(SIGN.who); signPaint_(); });
on('sign-forgot', () => { if (SIGN.step === 'pin' && !SIGN.pin.length) { SIGN.card = 'forgot'; signPaint_(); } });
on('sign-join-card', () => { if (SIGN.step === 'pin') { SIGN.card = 'join'; signJoinStart_(SIGN.who); signPaint_(); } });
on('sign-card-off', () => { SIGN.card = ''; signPaint_(); });
on('sign-restart', () => {
  SIGN.step = ''; SIGN.pin = []; SIGN.wrong = false; SIGN.known = null; SIGN.card = '';
  finderEach_(F => finderSet_(F, { paint: false }));
  signPaint_();
});
/* A ● TAG'S ×: that digit off. Signed in, the tag only goes; signed out, the digits ask again. */
on('sign-dot-drop', el => {
  const i = Number((el && el.dataset && el.dataset.i) || 0);
  /* SIGNED IN, A ● OFF IS A STEP BACK like any tag (owner, 18 Nov): signed out, back on the PIN step under the same name. */
  if (USER) {
    const h = String(USER.handle || '').replace(/^@/, '').trim(), who = h || SIGN.who || String(USER.name || '').trim();
    signOut_();
    SIGN.who = who; SIGN.step = 'pin'; SIGN.pin = []; SIGN.wrong = false; SIGN.known = true; SIGN.card = '';
    signPaint_(); return;
  }
  if (SIGN.step !== 'pin' || SIGN.busy) return;
  SIGN.pin.splice(i >= 0 && i < SIGN.pin.length ? i : SIGN.pin.length - 1, 1);
  SIGN.wrong = false;
  signPaint_();
});
/* AN ACCOUNT MADE FROM FIND'S Make an account goes straight on to its PIN, under the name it signs in with. */
function signAfterJoin_(who) {
  if (USER || !who || (SIGN.step !== 'join' && SIGN.card !== 'join')) return;
  SIGN.who = who; SIGN.step = 'pin'; SIGN.pin = []; SIGN.card = ''; SIGN.known = true; SIGN.wrong = false;
  signPaint_();
}
function signWho_(box) {
  const who = String((box && box.value) || '').trim();
  if (!who) { toast(text_('type-your-name-username-or-email')); return; }
  SIGN.who = who; SIGN.step = 'pin'; SIGN.pin = []; SIGN.wrong = false; SIGN.known = null; SIGN.card = '';
  signPaint_();
  /* IS IT AN ACCOUNT? Asked quietly; no answer (an older backend) offers nothing more. */
  try {
    api({ action: 'verifyLogin', probe: true, email: who, name: who }).then(d => {
      if (SIGN.who !== who || !d || !d.probe || typeof d.known !== 'boolean') return;
      SIGN.known = d.known; if (!USER) signPaint_();
    }).catch(() => {});
  } catch (e) { /* the PIN step works without it */ }
}
/* ENTER IN THE BOX (the keypad's ✓ is its Enter) PICKS THE NAME, as a tap picks a tag. */
document.addEventListener('keydown', e => {
  const t = e.target;
  if (!t || !t.classList || !t.classList.contains('sign-box') || !/^Enter$/.test(e.key)) return;
  e.preventDefault();
  signWho_(t);
});
/* AND LEAVING THE BOX WITH A NAME IN IT PICKS IT TOO (owner, 1 Dec: an iPhone closed by its Done, or filled by its autofill, sends no Enter, so the
   name sat there and no PIN keys ever came). `change` fires once per edit on blur; on the name step only, so Enter's own repaint never doubles it. */
document.addEventListener('change', e => {
  const t = e.target;
  if (!t || !t.classList || !t.classList.contains('sign-box') || USER || SIGN.step || !String(t.value || '').trim()) return;
  signWho_(t);
});
/* THE FOURTH DIGIT SENDS: the same `verifyLogin`, so the server's attempt limits are the ones it always had. */
on('sign-digit', el => signDigit_(String((el && el.dataset && el.dataset.d) || '')));
function signDigit_(d) {
  if (USER || SIGN.step !== 'pin' || SIGN.busy || SIGN.wrong || !SIGN.who || !/^\d$/.test(d) || SIGN.pin.length >= SIGN_PIN_LEN) return;
  SIGN.pin.push(d);
  if (SIGN.pin.length < SIGN_PIN_LEN) { signPaint_(); return; }
  const who = SIGN.who, pin = SIGN.pin.join('');
  SIGN.busy = true;
  signPaint_();
  /* A REFUSAL SAYS WHY AND CLEARS THE DIGITS (owner, 18 Nov: four dots and nothing was a dead end). */
  const miss = (why, said) => {
    SIGN.busy = false; SIGN.pin = []; SIGN.wrong = false;
    if (why === 'not-an-email' || why === 'no-such-email') SIGN.known = false;
    toast(said || 'Could not sign in — check your connection and try again.');
    signPaint_();
  };
  api({ action: 'verifyLogin', email: who, name: who, pin: pin })
    .then(d2 => {
      if (!d2 || d2.error || !d2.success) { miss(d2 && d2.why, d2 && d2.error); return; }
      const dots = SIGN.pin.length;
      /* THE TAGS STAY (owner, 15 Nov): the name as typed and a ● per digit (`signedIn_`'s quiet sign-out keeps them). */
      SIGN.busy = false; SIGN.pin = []; SIGN.step = ''; SIGN.wrong = false; SIGN.card = ''; SIGN.who = who; SIGN.dots = dots;
      signedIn_(d2, who);
      if (USER) { USER.pinDots = dots; saveUser_(); }
    })
    .catch(() => miss(''));
}
