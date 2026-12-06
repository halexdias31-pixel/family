/* @family. — js/sign.js SIGNING IN (owner, 13 Nov; fresh front end 1 Dec): the name in the box, then four digit keys; the fourth sends the one
   `verifyLogin`. The digits live in SIGN.pin and nowhere else: never the URL, storage or a log. because: word:law (the law where persons are sets who looks after a child and what may be agreed) */
const SIGN = { step: '', who: '', pin: [], busy: false, known: null, open: false, me: false, make: false };
/* A PERSON'S HANDLE AS SHOWN: its name alone, no "@" (owner, 4 Dec); none, their name. because: should.word */
const handleSay_ = u => String((u && u.handle) || '').replace(/^@+/, '') || (u && u.name) || '';
function signWho_(box) {
  const who = String((box && box.value) || '').trim();
  if (!who) return;
  SIGN.who = who; SIGN.step = 'pin'; SIGN.pin = []; SIGN.known = null;
  paint();
  api({ action: 'verifyLogin', probe: true, email: who, name: who }).then(d => { if (SIGN.who === who && d && d.probe) { SIGN.known = d.known; paint(); } }).catch(() => {});
}
function signDigit_(d) {
  if (SIGN.busy || !/^\d$/.test(d)) return;
  if (USER) { if (SIGN.step === 'change') signPinDigit_(d); return; }
  if (SIGN.step !== 'pin' || SIGN.pin.length >= SIGN_PIN_LEN) return;
  SIGN.pin.push(d); SIGN.said = '';
  if (SIGN.pin.length < SIGN_PIN_LEN) { paint(); return; }
  const who = SIGN.who, pin = SIGN.pin.join(''), make = SIGN.make;
  /* HOME AT THE FOURTH DIGIT (owner, item 42): the home is drawn at once (the last-known screen, else grey card shapes) while the PIN is checked
     behind it; a PIN not matched puts the PIN path back with the words inline. because: should.now+world (change takes time) */
  signSend_(make ? { action: 'register', handle: who, pin } : { action: 'verifyLogin', email: who, name: who, pin }, d => {
    USER = Object.assign({}, d); if (!USER.name) USER.name = d.handle || who; SIGN.make = false;
    SIGN.who = handleSay_(USER); saveUser_(); window.PAYLOAD_IN = false; paint(); Promise.resolve(load()).catch(() => {}).then(() => { if (!window.PAYLOAD_IN) { window.PAYLOAD_IN = true; paint(); } });
  }, { home: true });
}
/* ONE SIGN FLOW (owner, item 42): sign in, create account, change PIN, sign out and an ended session share SIGN (one state) and this one way to
   send: busy while it runs; a reply that is not a match is said inline on the path and the digits start again; no answer at all goes through the
   one error path (store.js saved_): "No connection · tap to retry", the tap sends it again. because: should.now (fewest things: one error, one way out) */
function signSend_(body, ok, o = {}) {
  const step = SIGN.step, again = () => { SIGN.step = step; SIGN.busy = true; SIGN.said = ''; paint(); send(); };
  const back = () => { SIGN.busy = false; SIGN.pin = []; SIGN.step = step; };
  const send = () => saved_(api(body).then(d => (d && d.success === false ? { said: d.error || { w: 'sign-not-matched' } } : d)), { again, undo: back })
    .then(d => { if (!d) return; SIGN.busy = false; SIGN.pin = [];
      if (d.said) { back(); SIGN.said = d.said; paint(); return; }
      SIGN.step = ''; ok(d); });
  SIGN.busy = true; SIGN.said = ''; if (o.home) SIGN.step = ''; paint(); send();
}
/* CREATE ACCOUNT, chosen or unchosen: a pill on the path after the handle (owner, 4 Dec). because: site.form */
function signCreate_() { if (USER || SIGN.busy) return; SIGN.make = !SIGN.make; SIGN.pin = []; SIGN.said = ''; paint(); }
/* CHANGE PIN (owner, 4 Dec): on their own settings; the current PIN's four digits, then the new PIN's four, each a dot on the path; the
   eighth saves. A wrong current PIN is one reply pill, and the digits start again. The digits live in SIGN.pin only. because: persons */
function signPinChange_() { if (!USER || SIGN.busy) return; SIGN.step = SIGN.step === 'change' ? '' : 'change'; SIGN.pin = []; SIGN.said = ''; paint(); }
function signPinDigit_(d) {
  if (SIGN.pin.length >= 2 * SIGN_PIN_LEN) return;
  SIGN.pin.push(d); SIGN.said = '';
  if (SIGN.pin.length < 2 * SIGN_PIN_LEN) { paint(); return; }
  const currentPin = SIGN.pin.slice(0, SIGN_PIN_LEN).join(''), newPin = SIGN.pin.slice(SIGN_PIN_LEN).join('');
  signSend_({ action: 'changePin', personId: USER.personId || USER.person_id || '', currentPin, newPin }, d => {
    if (d.token) { USER.token = d.token; saveUser_(); }
    SIGN.said = { w: 'pin-changed' }; paint(); });
}
function signOut_() { USER = null; SIGN.me = false; SIGN.step = ''; SIGN.pin = []; SIGN.said = ''; SIGN.busy = false; saveUser_(); load(); } /* SIGNING OUT CHANGES ONLY THE DATA, NEVER WHERE YOU ARE (owner, 5 Dec: rule 1). */
/* THE SIGN-IN PATH (owner, 3 Dec: signed out, the front page is all pills): the name typed, then each PIN digit (a dot, never the digit), are
   pills on the one path at the top (shell.js paint), each step one more; then the waiting pill, then what the site said. Choosing the name
   pill starts again; a digit tapped is that digit gone. null when no name is on the path. because: site.form (every thing the site shows is a pill) */
/* A GUEST'S PILL: the first choice on the path, right after the site's pill (form: one path). because: site.form */
const guestPill_ = () => (!USER && SIGN.step === 'guest' ? pill_('choice', { do: 'sign-restart', on: true, text: { w: 'guest' } }) : '');
function signPath_() {
  if (!USER && SIGN.step === 'guest') return [waitPill_()];
  if (USER || SIGN.step !== 'pin') return null;
  return [waitPill_()]; /* the name, the PIN's boxes and what the site said are in the one sign-in card (signCard_). because: site.form */
}
/* THE DIGIT KEYS, and any pill beside them. */
const signKeys_ = (more) => pill_('row', { html: '1234567890'.split('') /* a phone's keypad order (the owner's demo, 6 Dec) */.map(d => pill_('choice', { do: 'sign-digit', data: { d }, text: d })).concat(more || []) });
/* THE SIGN-IN ROW AS HTML: Guest, the name box, or the PIN's keys. */
function signRow_(answering) {
  /* SIGNED IN: the person's own handle is one of the first row's choices (J4, owner 3 Dec: no special entrance); chosen, it is the path, and
     what follows from it is their own settings (paint: sign out). Once anything else is chosen it is not a next choice. because: word:choice (the site changes what it shows only as what follows from a choice), persons (notices only a few things at once) */
  const me = USER && handleSay_(USER);
  const dots = from => SIGN.pin.map((x, i) => pill_('choice', { do: 'sign-undigit', data: { i }, on: true, text: '\u2022' })).slice(from, from + SIGN_PIN_LEN);
  const said = SIGN.said ? [pill_('said', { text: SIGN.said })] : [];
  if (USER && SIGN.me && SIGN.step === 'change') return pill_('row', { html: [pill_('choice', { do: 'sign-unme', on: true, text: me }), pill_('choice', { do: 'sign-pin-change', on: true, text: { w: 'change-pin' } })]
    .concat(dots(0), dots(SIGN_PIN_LEN), [waitPill_()], said) }) + ROW_END_ + signKeys_(); /* … › Change PIN › • • • • › • • • • (owner, 4 Dec). because: site.form */
  if (USER) return SIGN.me ? pill_('row', { html: [pill_('choice', { do: 'sign-unme', on: true, text: me }), pill_('choice', { do: 'sign-unme', on: true, text: { w: 'me' } }) /* ME ON THE PATH (owner, 5 Dec): drawn as every screen, its pill filled */, waitPill_()].concat(said) }) + ROW_END_ + pill_('row', { html: [pill_('choice', { do: 'signout', text: { w: 'sign-out' } }), pill_('choice', { do: 'sign-pin-change', text: { w: 'change-pin' } })] }) + ROW_END_ + mePart_()
    : ''; /* the handle is a path pill (shell.js paint), never a next choice. because: site.form */
  /* ANSWERING A QUESTION: sign-in is one word at the top; choosing it shows the name box, what follows from that choice. because: word:notice (notices only a few things at once; does one thing now) */
  /* A GUEST (form: one path): the guest pill is chosen, and the next row holds the pills a person can choose. because: site.form */
  if (SIGN.step === 'guest') return '';
  if (answering && !SIGN.step && !SIGN.open) return pill_('row', { html: [pill_('choice', { do: 'sign-restart', text: { fact: 'name' } })] });
  /* THE PIN'S KEYS: the next choices, below the path that holds the name and the digits (signPath_). because: site.form */
  /* A HANDLE NOBODY HAS YET: Create account beside the digits, until it or a digit is chosen (owner, 4 Dec). because: site.form */
  if (SIGN.step === 'pin') return signCard_([pill_('choice', { do: 'sign-restart', on: true, text: SIGN.who, label: { w: 'sign-name-label' } }),
    pill_('line', { text: { w: 'sign-pin-label' } }),
    pill_('row', { html: Array.from({ length: SIGN_PIN_LEN }, (x, i) => (i < SIGN.pin.length ? pill_('choice', { do: 'sign-undigit', data: { i }, on: true, text: '\u25cf' }) : pill_('said', { text: '\u25cb' }))) }),
    SIGN.said ? pill_('line', { text: SIGN.said }) : '',
    /* THE KEYS IN THE CARD (the owner's demo, 6 Dec): the name, the four boxes and the digits one card. because: should (the owner's approval) */
    signKeys_((SIGN.known === false || SIGN.make) && !SIGN.pin.length ? [pill_('choice', { do: 'sign-create', on: SIGN.make, text: { w: 'create-account' } })] : [])]);
  /* SIGNED OUT: the name box alone, saying inside it what to type; Enter (or Go) sends it, so no pill beside it does the same, and the guest
     looks round by the pills of the site already in front of them. The language is that of the device until a person signs in and chooses it in
     their own settings. because: site.form (every thing the site shows is a pill) */
  /* THE DOOR (owner, 4 Dec: sign-in is the one path): after the mark, one row, Guest then the name box. because: site.form */
  return signCard_([pill_('line', { text: { w: 'sign-name-label' } }),
    pill_('name', { attrs: { id: 'in-name', value: SIGN.who }, hint: { w: 'sign-name-hint' }, label: { w: 'sign-name-label' } }),
    pill_('row', { html: [pill_('choice', { do: 'sign-create', on: SIGN.make, text: { w: 'sign-new-here' } }), pill_('choice', { do: 'sign-guest', text: { w: 'guest' } })] })]);
}
/* THE ONE SIGN-IN CARD (owner, item 42: a clear title, a labelled name, then the PIN's four boxes; "New here? Create account" quiet beside
   it): a card as every card, its first line the title. because: site.form+persons (see clearly only what stands out) */
const signCard_ = body => itemCard_({ title: say_({ w: SIGN.make ? 'create-account' : 'sign-in-title' }), html: [].concat(body).filter(Boolean) }); /* THE ONE CARD (view.js itemCard_, item 20): no slot, no circle. because: site.form */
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
