/* @family. — js/sign.js SIGNING IN (owner, 9 Dec): the People › Sign in item's one pill takes "handle PIN" and sends the one `verifyLogin`.
   A PIN lives in that send and SIGN.pin (Change PIN) and nowhere else: never the URL, storage or a log. because: word:law (the law where persons are sets who looks after a child and what may be agreed) */
const SIGN = { step: '', who: '', pin: [], busy: false, at: '' };
/* A PERSON'S HANDLE AS SHOWN: its name alone, no "@" (owner, 4 Dec); none, their name. because: should.word */
const handleSay_ = u => String((u && u.handle) || '').replace(/^@+/, '') || (u && u.name) || '';
/* SIGNING IN IS AN ITEM (owner, 9 Dec): no sign-in screen and no Guest button; the site opens on the Finder for everyone, and People holds a
   "Sign in" item whose one pill (the same as every task's) takes "handle PIN". Signed in, the same item says "Sign out" and takes "sign out".
   The item is made here, never stored; shell.js stuffItemsBuild_ puts it among the people. because: site.form (one pill, one way) */
const SIGN_ITEM_ID = '_sign';
/* ONE OBJECT WHILE THE VIEWER IS THE SAME (signed in or not), so what is kept of a path's records (view.js keptKept_) stays kept across paints. */
const SIGN_ITEMS_ = {};
const signItem_ = (k, idf) => { const at = k + '|' + (idf || '') + '|' + (USER ? 1 : 0);
  return SIGN_ITEMS_[at] || (SIGN_ITEMS_[at] = { kind: k, _sign: true, [idf || 'person_id']: SIGN_ITEM_ID, first_name: sayRaw_({ w: USER ? 'sign-out' : 'sign-in-title' }), handle: '' }); };
const signItemOf_ = x => !!(x && x._sign);
/* WHAT WAS TYPED INTO THE ITEM'S PILL: "handle PIN" signs in (one handle per account: owner, 9 Dec); signed in, "sign out" signs out.
   The PIN is never kept: it goes in the one verifyLogin and the box is emptied. because: persons */
function signAnswer_(typed, box) {
  const v = String(typed || '').trim();
  if (box) box.value = '';
  if (SIGN.busy) return;
  SIGN.at = 'item'; /* what the site says next is said on this item (Change PIN says its own on one's own card) */
  if (USER) { if (/^sign\s*out$/i.test(v)) { pathGo_({ t: 'signout' }); return; } SIGN.said = { w: 'sign-out-how' }; paint(); return; }
  const m = /^@?(\S+)\s+(\d{4})$/.exec(v);
  if (!m) { SIGN.said = { w: 'sign-in-how' }; paint(); return; }
  const who = m[1], pin = m[2];
  signSend_({ action: 'verifyLogin', email: who, name: who, pin }, d => {
    USER = Object.assign({}, d); if (!USER.name) USER.name = d.handle || who;
    SIGN.who = handleSay_(USER); saveUser_(); window.PAYLOAD_IN = false; paint(); Promise.resolve(load()).catch(() => {}).then(() => { if (!window.PAYLOAD_IN) { window.PAYLOAD_IN = true; paint(); } });
  });
}
/* THE ITEM'S CARD: its title, what the site said, the one pill and Submit, as on every task. because: site.form */
const signCard_ = x => itemCard_({ title: say_({ w: USER ? 'sign-out' : 'sign-in-title' }), html: [
  SIGN.said && SIGN.at === 'item' ? pill_('line', { text: SIGN.said }) : '',
  pill_('answer', { html: pill_('line', { html: pill_('box', { attrs: { value: '', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' }, data: { k: SIGN_ITEM_ID, sign: '1' }, label: { w: USER ? 'sign-out' : 'sign-in-title' }, hint: { w: USER ? 'sign-out-hint' : 'sign-in-hint' } }) }) }),
  pill_('row', { data: { toggles: true }, html: [pill_('choice', { do: 'card-tool', data: { k: SIGN_ITEM_ID, t: 'submit' }, text: { w: 'submit' } })] })].filter(Boolean) });
document.addEventListener('keydown', e => { const t = e.target; if (t && t.dataset && t.dataset.sign && e.key === 'Enter') { e.preventDefault(); signAnswer_(t.value, t); } });
/* A DIGIT KEY: only Change PIN has keys now (sign-in is typed into the item's pill). */
function signDigit_(d) { if (!SIGN.busy && /^\d$/.test(d) && USER && SIGN.step === 'change') signPinDigit_(d); }
/* ONE SIGN FLOW (owner, item 42): sign in, change PIN, sign out and an ended session share SIGN (one state) and this one way to
   send: busy while it runs; a reply that is not a match is said inline on the path and the digits start again; no answer at all goes through the
   one error path (store.js saved_): "No connection · tap to retry", the tap sends it again. because: should.now (fewest things: one error, one way out) */
function signSend_(body, ok, o = {}) {
  const step = SIGN.step, again = () => { SIGN.step = step; SIGN.busy = true; SIGN.said = ''; paint(); send(); };
  const back = () => { SIGN.busy = false; SIGN.pin = []; SIGN.step = step; };
  const send = () => saved_(api(body).then(d => (d && d.success === false ? { said: d.error || { w: 'sign-not-matched' } } : d)), { again, undo: back })
    .then(d => { if (!d) return; SIGN.busy = false; SIGN.pin = [];
      if (d.said) { back(); SIGN.said = d.said; paint(); return; }
      SIGN.step = ''; ok(d); });
  SIGN.busy = true; SIGN.said = ''; paint(); send();
}
/* NOBODY SIGNS UP (owner.json decisions, People: only the owner makes accounts, through a person's card, backend/post-family.gs
   postPersonSave_): no Create account anywhere. tools/checks/no-signup.js. */
/* CHANGE PIN (owner, 4 Dec): on their own settings; the current PIN's four digits, then the new PIN's four, each a dot on the path; the
   eighth saves. A wrong current PIN is one reply pill, and the digits start again. The digits live in SIGN.pin only. because: persons */
function signPinChange_() { if (!USER || SIGN.busy) return; SIGN.at = ''; SIGN.step = SIGN.step === 'change' ? '' : 'change'; SIGN.pin = []; SIGN.said = ''; paint(); }
function signPinDigit_(d) {
  if (SIGN.pin.length >= 2 * SIGN_PIN_LEN) return;
  SIGN.pin.push(d); SIGN.said = '';
  if (SIGN.pin.length < 2 * SIGN_PIN_LEN) { paint(); return; }
  const currentPin = SIGN.pin.slice(0, SIGN_PIN_LEN).join(''), newPin = SIGN.pin.slice(SIGN_PIN_LEN).join('');
  signSend_({ action: 'item', door: 'save', item: 'pin', personId: USER.personId || USER.person_id || '', currentPin, newPin }, d => {
    if (d.token) { USER.token = d.token; saveUser_(); }
    SIGN.said = { w: 'pin-changed' }; paint(); });
}
function signOut_() { USER = null; SIGN.step = ''; SIGN.pin = []; SIGN.said = ''; SIGN.busy = false; saveUser_(); load(); } /* SIGNING OUT CHANGES ONLY THE DATA, NEVER WHERE YOU ARE (owner, 5 Dec: rule 1). */
/* THE DIGIT KEYS, and any pill beside them. */
const signKeys_ = (more) => pill_('row', { html: '1234567890'.split('') /* a phone's keypad order (the owner's demo, 6 Dec) */.map(d => pill_('choice', { do: 'sign-digit', data: { d }, text: d })).concat(more || []) });
