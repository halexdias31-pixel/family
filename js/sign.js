/* @family. — js/sign.js SIGNING IN (owner, 13 Nov; fresh front end 1 Dec): the name in the box, then four digit keys; the fourth sends the one
   `verifyLogin`. The digits live in SIGN.pin and nowhere else: never the URL, storage or a log. because: should+persons (the law where persons are sets who looks after a child and what may be agreed) */
const SIGN = { step: '', who: '', pin: [], busy: false, known: null, open: false };
function signWho_(box) {
  const who = String((box && box.value) || '').trim();
  if (!who) return;
  SIGN.who = who; SIGN.step = 'pin'; SIGN.pin = []; SIGN.known = null;
  paint();
  api({ action: 'verifyLogin', probe: true, email: who, name: who }).then(d => { if (SIGN.who === who && d && d.probe) { SIGN.known = d.known; paint(); } }).catch(() => {});
}
function signDigit_(d) {
  if (USER || SIGN.step !== 'pin' || SIGN.busy || !/^\d$/.test(d) || SIGN.pin.length >= SIGN_PIN_LEN) return;
  SIGN.pin.push(d);
  if (SIGN.pin.length < SIGN_PIN_LEN) { paint(); return; }
  const who = SIGN.who, pin = SIGN.pin.join('');
  SIGN.busy = true; paint();
  api({ action: 'verifyLogin', email: who, name: who, pin }).then(d => {
    SIGN.busy = false; SIGN.pin = [];
    if (!d || d.error || !d.success) { SIGN.said = (d && d.error) || ''; paint(); return; }
    USER = Object.assign({}, d); if (!USER.name) USER.name = d.handle || who;
    SIGN.step = ''; saveUser_(); load().then(kindAsks_);
  }).catch(() => { SIGN.busy = false; SIGN.pin = []; paint(); });
}
function signOut_() { USER = null; SIGN.step = ''; SIGN.pin = []; saveUser_(); STUFF.filters = []; load(); }
/* THE SIGN-IN ROW AS HTML: Guest, the name box, or the PIN's keys. */
function signRow_(answering) {
  /* SIGNED IN: the person's handle once, at the top; Sign out only when they open it. because: persons (notices only a few things at once) */
  if (USER) return '<details class="sign-me"><summary>' + esc(USER.handle ? '@' + USER.handle : USER.name) + '</summary><button type="button" data-do="signout">Sign out</button></details>';
  /* ANSWERING A QUESTION: sign-in is one word at the top; its box opens when tapped. because: persons (notices only a few things at once; does one thing now) */
  if (SIGN.step === 'guest' || (answering && !SIGN.step && !SIGN.open)) return '<p class="sign-row"><button type="button" data-do="sign-restart">Sign in</button></p>';
  if (SIGN.step === 'pin') return '<p class="sign-row"><button type="button" data-do="sign-restart">' + esc(SIGN.who) + '</button> '
    + SIGN.pin.map(() => '*').join('') + (SIGN.said ? ' ' + esc(SIGN.said) : '') + '</p><p class="sign-keys">'
    + '1234567890'.split('').map(d => '<button type="button" data-do="sign-digit" data-d="' + d + '">' + d + '</button>').join('') + '</p>';
  return '<p class="sign-row"><button type="button" data-do="sign-guest">Guest</button> <input id="in-name" class="sign-box" type="text" autocomplete="username" aria-label="Name" value="' + esc(SIGN.who) + '"></p>';
}
document.addEventListener('keydown', e => { const t = e.target; if (t && t.classList && t.classList.contains('sign-box') && e.key === 'Enter') { e.preventDefault(); signWho_(t); } });
document.addEventListener('change', e => { const t = e.target; if (t && t.classList && t.classList.contains('sign-box') && !USER && !SIGN.step && String(t.value || '').trim()) signWho_(t); });
