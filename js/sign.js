/* @family. — js/sign.js SIGNING IN (owner, 13 Nov; fresh front end 1 Dec): the name in the box, then four digit keys; the fourth sends the one
   `verifyLogin`. The digits live in SIGN.pin and nowhere else: never the URL, storage or a log. because: word:law (the law where persons are sets who looks after a child and what may be agreed) */
const SIGN = { step: '', who: '', pin: [], busy: false, known: null, open: false, me: false };
function signWho_(box) {
  const who = String((box && box.value) || '').trim();
  if (!who) return;
  SIGN.who = who; SIGN.step = 'pin'; SIGN.pin = []; SIGN.known = null;
  paint();
  api({ action: 'verifyLogin', probe: true, email: who, name: who }).then(d => { if (SIGN.who === who && d && d.probe) { SIGN.known = d.known; paint(); } }).catch(() => {});
}
function signDigit_(d) {
  if (USER || SIGN.step !== 'pin' || SIGN.busy || !/^\d$/.test(d) || SIGN.pin.length >= SIGN_PIN_LEN) return;
  SIGN.pin.push(d); SIGN.said = '';
  if (SIGN.pin.length < SIGN_PIN_LEN) { paint(); return; }
  const who = SIGN.who, pin = SIGN.pin.join('');
  SIGN.busy = true; paint();
  /* the keeper's settled way (data/settings/settings.json choices): choices:sign-in. because: keeper */
  api({ action: 'verifyLogin', email: who, name: who, pin }).then(d => {
    SIGN.busy = false; SIGN.pin = [];
    if (!d || d.error || !d.success) { SIGN.said = (d && d.error) || text_('sign-not-matched'); paint(); return; }
    USER = Object.assign({}, d); if (!USER.name) USER.name = d.handle || who;
    SIGN.step = ''; saveUser_(); load().then(kindAsks_);
  /* A FAILED REQUEST SAYS SO IN WORDS, never a silent reset. because: persons (a person notices change) */
  }).catch(() => { SIGN.busy = false; SIGN.pin = []; SIGN.said = text_('sign-unreached'); paint(); });
}
function signOut_() { USER = null; SIGN.me = false; SIGN.step = ''; SIGN.pin = []; saveUser_(); STUFF.filters = []; load(); }
/* THE SIGN-IN PATH (owner, 3 Dec: signed out, the front page is all pills): the name typed, then each PIN digit (a dot, never the digit), are
   pills on the one path at the top (shell.js paint), each step one more; then the waiting pill, then what the site said. Choosing the name
   pill starts again; a digit tapped is that digit gone. null when no name is on the path. because: site.form (every thing the site shows is a pill) */
/* A GUEST'S PILL: the first choice on the path, right after the site's pill (form: one path). because: site.form */
const guestPill_ = () => (!USER && SIGN.step === 'guest' ? '<button type="button" data-do="sign-restart" aria-pressed="true">' + esc(text_('guest')) + '</button>' : '');
function signPath_() {
  if (!USER && SIGN.step === 'guest') return [waitPill_()];
  if (USER || SIGN.step !== 'pin') return null;
  return ['<button type="button" data-do="sign-restart" aria-pressed="true">' + esc(SIGN.who) + '</button>']
    .concat(SIGN.pin.map((x, i) => '<button type="button" data-do="sign-undigit" data-i="' + i + '" aria-pressed="true">\u2022</button>'), [waitPill_()],
      SIGN.said ? ['<span class="pill">' + esc(SIGN.said) + '</span>'] : []);
}
/* THE SIGN-IN ROW AS HTML: Guest, the name box, or the PIN's keys. */
function signRow_(answering) {
  /* SIGNED IN: the person's own handle is one of the first row's choices (J4, owner 3 Dec: no special entrance); chosen, it is the path, and
     what follows from it is their own settings (paint: sign out, then their language). Once anything else is chosen it is not a next choice. because: word:choice (the site changes what it shows only as what follows from a choice), persons (notices only a few things at once) */
  const me = USER && esc(USER.handle ? '@' + USER.handle : USER.name);
  if (USER) return SIGN.me ? '<p class="sign-row"><button type="button" data-do="sign-unme" aria-pressed="true">' + me + '</button> ' + waitPill_() + '</p>' + ROW_END_ + '<p class="sign-row"><button type="button" data-do="signout">' + esc(text_('sign-out')) + '</button></p>' + ROW_END_ + langPart_() + ROW_END_ + mePart_()
    : STUFF.filters.length || STUFF.pick ? '' : '<p class="sign-row"><button type="button" data-do="sign-me">' + me + '</button></p>';
  /* ANSWERING A QUESTION: sign-in is one word at the top; choosing it shows the name box, what follows from that choice. because: word:notice (notices only a few things at once; does one thing now) */
  /* A GUEST (form: one path): the guest pill is chosen, and the next row holds the pills a person can choose. because: site.form */
  if (SIGN.step === 'guest') return '';
  if (answering && !SIGN.step && !SIGN.open) return '<p class="sign-row"><button type="button" data-do="sign-restart">' + W_('name') + '</button></p>';
  /* THE PIN'S KEYS: the next choices, below the path that holds the name and the digits (signPath_). because: site.form */
  if (SIGN.step === 'pin') return '<p class="chips sign-keys">'
    + '0123456789'.split('').map(d => '<button type="button" data-do="sign-digit" data-d="' + d + '">' + d + '</button>').join(' ') + '</p>';
  /* SIGNED OUT: the name box alone, saying inside it what to type; Enter (or Go) sends it, so no pill beside it does the same, and the guest
     looks round by the pills of the site already in front of them. The language is that of the device until a person signs in and chooses it in
     their own settings. because: site.form (every thing the site shows is a pill) */
  /* THE DOOR (owner, 4 Dec: sign-in is the one path): after the mark, one row, Guest then the name box. because: site.form */
  return '<p class="sign-row"><button type="button" data-do="sign-guest">' + esc(text_('guest')) + '</button> <input id="in-name" class="sign-box" type="text" autocomplete="username" enterkeyhint="go" placeholder="' + esc(W_('name')) + '" aria-label="' + esc(W_('name')) + '" value="' + esc(SIGN.who) + '"></p>';
}
document.addEventListener('keydown', e => { const t = e.target; if (t && t.classList && t.classList.contains('sign-box') && e.key === 'Enter') { e.preventDefault(); asked_(() => signWho_(t)); } });
document.addEventListener('change', e => { const t = e.target; if (t && t.classList && t.classList.contains('sign-box') && !USER && !SIGN.step && String(t.value || '').trim()) asked_(() => signWho_(t)); });
/* A NAME THAT IS A PERSON'S GOES ON BY ITSELF (owner, 4 Dec: the pathway, not buttons): while the name is typed, once the typing rests the site
   asks if it names a person (the probe); if it does, the digit keys come with no pill to press. Enter, Done or leaving the box go on as well. because: site.form */
const SIGN_TYPE_REST_MS = 600; /* because: persons (noticing takes time) */
let signTypeT_ = null;
document.addEventListener('input', e => { const t = e.target; if (!t || !t.classList || !t.classList.contains('sign-box') || USER || SIGN.step) return;
  clearTimeout(signTypeT_); const who = String(t.value || '').trim(); if (!who) return;
  signTypeT_ = setTimeout(() => api({ action: 'verifyLogin', probe: true, email: who, name: who }).then(d => {
    if (d && d.probe && d.known && !USER && !SIGN.step && String(t.value || '').trim() === who) asked_(() => signWho_(t)); }).catch(() => {}), SIGN_TYPE_REST_MS); });
