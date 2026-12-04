/* @family. — js/sign.js SIGNING IN (owner, 13 Nov; fresh front end 1 Dec): the name in the box, then four digit keys; the fourth sends the one
   `verifyLogin`. The digits live in SIGN.pin and nowhere else: never the URL, storage or a log. because: word:law (the law where persons are sets who looks after a child and what may be agreed) */
const SIGN = { step: '', who: '', pin: [], busy: false, known: null, open: false, me: false };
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
  if (USER || SIGN.step !== 'pin' || SIGN.busy || !/^\d$/.test(d) || SIGN.pin.length >= SIGN_PIN_LEN) return;
  SIGN.pin.push(d); SIGN.said = '';
  if (SIGN.pin.length < SIGN_PIN_LEN) { paint(); return; }
  const who = SIGN.who, pin = SIGN.pin.join('');
  SIGN.busy = true; paint();
  /* the keeper's settled way (data/settings/settings.json choices): choices:sign-in. because: keeper */
  api({ action: 'verifyLogin', email: who, name: who, pin }).then(d => {
    SIGN.busy = false; SIGN.pin = [];
    if (!d || d.error || !d.success) { SIGN.said = (d && d.error) || { w: 'sign-not-matched' }; paint(); return; }
    USER = Object.assign({}, d); if (!USER.name) USER.name = d.handle || who;
    SIGN.step = ''; SIGN.who = handleSay_(USER); saveUser_(); window.PAYLOAD_IN = false; paint(); Promise.resolve(load()).catch(() => {}).then(() => { if (!window.PAYLOAD_IN) { window.PAYLOAD_IN = true; paint(); } }); /* SIGNED IN AT ONCE (never left waiting if the payload is not reached: load says No connection) (owner, 4 Dec): the path is [@f.] [handle] […] now, and load paints the home when their payload is in; without this paint the PIN screen stood until the next tap. because: persons (a person notices change) */ /* one name: the alias typed gives way to their handle at once (owner, 4 Dec). because: should.word */
  /* A FAILED REQUEST SAYS SO IN WORDS, never a silent reset. because: persons (a person notices change) */
  }).catch(() => { SIGN.busy = false; SIGN.pin = []; SIGN.said = { w: 'sign-unreached' }; paint(); });
}
function signOut_() { USER = null; SIGN.me = false; SIGN.step = ''; SIGN.pin = []; saveUser_(); STUFF.filters = []; load(); }
/* THE SIGN-IN PATH (owner, 3 Dec: signed out, the front page is all pills): the name typed, then each PIN digit (a dot, never the digit), are
   pills on the one path at the top (shell.js paint), each step one more; then the waiting pill, then what the site said. Choosing the name
   pill starts again; a digit tapped is that digit gone. null when no name is on the path. because: site.form (every thing the site shows is a pill) */
/* A GUEST'S PILL: the first choice on the path, right after the site's pill (form: one path). because: site.form */
const guestPill_ = () => (!USER && SIGN.step === 'guest' ? pill_('choice', { do: 'sign-restart', on: true, text: { w: 'guest' } }) : '');
function signPath_() {
  if (!USER && SIGN.step === 'guest') return [waitPill_()];
  if (USER || SIGN.step !== 'pin') return null;
  return [pill_('choice', { do: 'sign-restart', on: true, text: SIGN.who })] /* the pills. because: site.form */
    .concat(SIGN.pin.map((x, i) => pill_('choice', { do: 'sign-undigit', data: { i }, on: true, text: '\u2022' })), [waitPill_()],
      SIGN.said ? [pill_('said', { text: SIGN.said })] : []); /* the pills. because: site.form */
}
/* THE SIGN-IN ROW AS HTML: Guest, the name box, or the PIN's keys. */
function signRow_(answering) {
  /* SIGNED IN: the person's own handle is one of the first row's choices (J4, owner 3 Dec: no special entrance); chosen, it is the path, and
     what follows from it is their own settings (paint: sign out). Once anything else is chosen it is not a next choice. because: word:choice (the site changes what it shows only as what follows from a choice), persons (notices only a few things at once) */
  const me = USER && handleSay_(USER);
  if (USER) return SIGN.me ? pill_('row', { html: [pill_('choice', { do: 'sign-unme', on: true, text: me }), waitPill_()] }) + ROW_END_ + pill_('row', { html: [pill_('choice', { do: 'signout', text: { w: 'sign-out' } })] }) + ROW_END_ + mePart_()
    : ''; /* the handle is a path pill (shell.js paint), never a next choice. because: site.form */
  /* ANSWERING A QUESTION: sign-in is one word at the top; choosing it shows the name box, what follows from that choice. because: word:notice (notices only a few things at once; does one thing now) */
  /* A GUEST (form: one path): the guest pill is chosen, and the next row holds the pills a person can choose. because: site.form */
  if (SIGN.step === 'guest') return '';
  if (answering && !SIGN.step && !SIGN.open) return pill_('row', { html: [pill_('choice', { do: 'sign-restart', text: { fact: 'name' } })] });
  /* THE PIN'S KEYS: the next choices, below the path that holds the name and the digits (signPath_). because: site.form */
  if (SIGN.step === 'pin') return pill_('row', { html: '0123456789'.split('').map(d => pill_('choice', { do: 'sign-digit', data: { d }, text: d })) });
  /* SIGNED OUT: the name box alone, saying inside it what to type; Enter (or Go) sends it, so no pill beside it does the same, and the guest
     looks round by the pills of the site already in front of them. The language is that of the device until a person signs in and chooses it in
     their own settings. because: site.form (every thing the site shows is a pill) */
  /* THE DOOR (owner, 4 Dec: sign-in is the one path): after the mark, one row, Guest then the name box. because: site.form */
  return pill_('row', { html: [pill_('choice', { do: 'sign-guest', text: { w: 'guest' } }), pill_('name', { attrs: { id: 'in-name', value: SIGN.who }, hint: { fact: 'name' }, label: { fact: 'name' } })] });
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
