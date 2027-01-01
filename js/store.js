/* @family. — js/store.js THE STORE (owner, 1 Dec: one fresh front end): the backend's one address, the payload in DATA, the viewer in USER, the
   permissions rows (data/settings/permissions.json) and the one ask, `api`. A guest's saves are never sent (guestUnkept_). because: word:derive (least work: a copy is work that helps nobody) */
/* the owner's settled way (data/settings/settings.json choices): choices:backend. because: owner */
const API = 'https://script.google.com/macros/s/AKfycbyDr5ZsF63_zfgx3tlhqPF3H7U8zSY8TjB8EKY30ZWxBfDIR0QztN4B64V9c-mud7Go/exec';
/* THE ADDRESS CALLED (data/settings/settings.json backendBase, owner 8 Dec): Apps Script's above until the switch says worker and the Worker has one. */
const API_USE = SHARED_SETTINGS.backendBase && SHARED_SETTINGS.backendBase.use === 'worker' && SHARED_SETTINGS.backendBase.worker ? SHARED_SETTINGS.backendBase.worker : API;
let DATA = {};
let USER = null;
try { USER = JSON.parse(localStorage.getItem('familyUser') || 'null'); } catch (e) { USER = null; }
const saveUser_ = () => { try { if (USER) localStorage.setItem('familyUser', JSON.stringify(USER)); else { localStorage.removeItem('familyUser'); localStorage.removeItem('familyLast'); localStorage.removeItem('familyData'); localStorage.removeItem(OUTBOX_KEY_); } } catch (e) { /* no storage: this visit only */ } };
/* ONE LOADER (site.form, owner 4 Dec): every task the device asks for (the payload, a question's words, a Library chapter, a kind's rows, a
   task sent) comes through get_, and nothing else fetches (tools/checks/one-loader.js). ONE ERROR PATH: a failed ask answers null and marks
   STORE.said, so the screen stays as it was and the entry pill says why; with no signal it says "No connection" (owner, Mark 1: no offline
   copy is kept). (pills) because: site.form */
const STORE = { said: null, flying: 0 };
/* THE BOOT FLAGS, NAMED ONCE (the page's handoff to the store, window's own because index.html sets or reads them before any script):
   BOOT_GET the first ask index.html made, PAYLOAD_IN the backend's answer in (or given up), PAYLOAD_KEPT the kept copy drawn, LOAD_FAILED why
   the load failed, DATA_KEEP_FAIL_ why the copy was not kept. No other request state is window's (tools/checks/boot-flags.js reads
   the names from this note: BOOT_GET PAYLOAD_IN PAYLOAD_KEPT LOAD_FAILED DATA_KEEP_FAIL_). */
/* ONE ERROR EVERYWHERE (owner, 4 Dec): any request that fails says "No connection · tap to retry"; a file read again is asked again on the tap, and
   the screen drawn again with what came. because: should.now (fewest parts: one error, one way out) */
/* STORE.flying: the files asked and not yet in (the payload, asked `no-store`, not counted), so work that may wait waits for them (shell.js nextWarm_). */
const get_ = (u, o) => { const n = !(o && o.cache === 'no-store'); if (n) STORE.flying++; return getNow_(u, o).finally(() => { if (n) STORE.flying--; }); };
/* NO ENDLESS WAIT (owner, 23 Dec: "No signal: everything already shown stays, new choices stay dimmed, quiet retry, one small offline tag"; Sweep,
   24 Dec: a tap waited on Apps Script and never settled): a read (a file, or a backend door that only reads, `get`/`list`) not answered within
   STORE_.readMs is given up and taken as no signal, so the offline tag stands and backOnline_ retries by itself. A write is never cut short
   (the backend may already have kept it; the outbox owns its retries). */
const readCut_ = o => (!(o && o.body) || /"door":"(get|list|mark)"/.test(String(o.body))) && typeof AbortSignal === 'function' && AbortSignal.timeout ? Object.assign({}, o, { signal: AbortSignal.timeout(o && o.body ? STORE_.askMs : STORE_.readMs) }) : o; /* a backend read is given longer (live, 24 Dec: a paper's question words took 14–30 s from a cold Apps Script, every ask was cut at 20 s and no card ever came) */
/* A FILE'S FETCH THAT FAILS IS ASKED ONCE MORE AT ONCE (signed walk, 31 Dec, WebKit: a slice's fetch cut "due to access control checks" as its
   service worker's context closed, then asked again only after STORE_.retryMs: twenty screens at a flat 5.5 s, choices offered then gone): a
   file (no body) that fails is asked again straight away before it counts as no signal. tools/checks/file-again.js */
/* A SCRIPT ASKED FOR (a game's library, a call's room, the lazy files; stability refactor: one fetch path, no request state in globals):
   through here only, once per address (asked again only after it failed), counted in STORE.flying, given up after STORE_.readMs as a file is,
   its failure the same no-connection state a file's is; each address's state (asking, in, failed) held here, in SCRIPTS_. tools/checks/one-fetch.js,
   tools/checks/one-store.js */
const SCRIPTS_ = new Map();
const scriptAt_ = src => (SCRIPTS_.get(src) || {}).at || '';
const scriptsIn_ = srcs => srcs.every(f => scriptAt_(f) === 'in');
/* EACH REQUEST'S OWN STATE, ONE PLACE (stability refactor: no request state in globals): what an ask said when it failed or answered (a print,
   a shared task's edit, the owner's games list and each game file), and the rows shown while their save is on its way (an asked kind's new
   rows, a deleted task's title), kept here by the feature that asks, never in a global of its own. tools/checks/one-store.js */
const REQ_ = { said: { print: {}, shared: {} }, pending: { ask: {}, deleted: {} }, games: { said: '', why: {} } };
const scriptGet_ = (src, inOrder) => { const had = SCRIPTS_.get(src); if (had && had.at !== 'failed') return had.p;
  const e = { at: 'asking' }; SCRIPTS_.set(src, e); STORE.flying++;
  e.p = new Promise((ok, no) => { const s = document.createElement('script'), cut = setTimeout(() => no(new Error('timeout')), STORE_.readMs);
    s.src = src; s.async = !inOrder; s.onload = () => { clearTimeout(cut); ok(); }; s.onerror = x => { clearTimeout(cut); no(x); }; document.head.appendChild(s); })
    .then(() => { e.at = 'in'; }, x => { e.at = 'failed'; STORE.said = { w: 'no-connection' }; if (typeof waitPaint_ === 'function') waitPaint_(); throw x; })
    .finally(() => { STORE.flying--; });
  return e.p; };
const scriptsGet_ = srcs => srcs.reduce((q, f) => q.then(() => scriptGet_(f, true)), Promise.resolve());
const getNow_ = (u, o, again) => fetch(u, readCut_(o)).then(r => (r && r.ok ? r.json() : null)).catch(e => (!again && !(o && o.body) ? getNow_(u, o, true) : Promise.reject(e))).catch(() => { STORE.said = { w: 'no-connection-retry' };
  if (!(o && o.body) && typeof SAVE === 'object') SAVE.again = () => get_(u, o).then(d => { if (d) { STORE.said = null; SAVE.again = null; if (typeof paint === 'function') paint(); } });
  if (typeof waitPaint_ === 'function') waitPaint_(); /* the offline tag at once, everything else as it was */ return null; });
/* ONE COPY OF THE DATA (site.form): DATA is written here only, by keep_, so no two parts of the screen show two versions of a task. */
/* THE DATA'S VERSION (owner, 13 Dec: 8 s to show a card; every paint built every record again): moved on by every write to DATA, every load,
   every save and every entry, so the records built from it (shell.js stuffTasksBuild_) are built once a version. because: should.now */
let STUFF_V_ = 0;
const stuffDirty_ = () => { STUFF_V_++; };
const keep_ = (k, v) => { DATA[k] = v; stuffDirty_(); return v; };
/* MAY THIS ROLE DO IT: its permissions row, else admin only. because: word:law (the law where persons are sets who looks after a child and what may be agreed) */
const can_ = (role, kind, action) => { const row = (((DATA.permissions || {})[kind] || {})[action]); return row && typeof row[role] === 'boolean' ? row[role] : role === 'admin'; };
/* MAY THEY (owner, 11 Dec: no account is special): `site` for whoever holds the site's settings task (the backend's holdsSite_); every other word, anyone signed in. */
const may_ = (what, u = USER) => (what === 'site' ? !!(u && u.site) : !!u);
/* A GUEST'S WORK IS NOT KEPT (owner, 28 Nov): signed out, a request the guest's tier is refused but a member or the one a guest stands in for may make is never sent. */
/* because: word:law (the law where persons are sets who looks after a child and what may be agreed) */
function guestUnkept_(b) {
  if (USER || !b || !DATA.permissions) return false;
  const it = (b.action === 'item' || b.action === 'task') && (b.what || b.item || b.kind) ? [['item', (b.what || b.item || b.kind) + ':' + (b.door === 'get' ? 'read' : b.door || 'save')]] : []; /* because: word:law (the law where persons are sets who looks after a child and what may be agreed) */
  const r = it.concat([['action', b.action]]).find(([kind, a]) => (DATA.permissions[kind] || {})[a]); /* because: word:law (the law where persons are sets who looks after a child and what may be agreed) */
  return !!r && !can_('anyone', r[0], r[1]) && can_('member', r[0], r[1]);
}
/* WAITING, ONE WAY ON EVERY SCREEN (form, owner 3 Dec): while the site does something a person asked for (a request sent from a tap, Enter or
   change), one more pill, not filled, stands at the end of the path, in the facts' word for it; no other pill changes what it says or does;
   it goes when the request is done. WAIT.n counts those requests; WAIT.asked is set only while a person's own act runs. because: site.form+world (change takes time) */
const WAIT = { n: 0, shown: 0, asked: false, due: false, since: 0 }; /* the dots only after 500 ms: a quick answer shows no wait at all (owner, 4 Dec). because: persons (noticing takes time) */
const asked_ = f => { WAIT.asked = true; try { return f(); } finally { WAIT.asked = false; } };
const waitPaint_ = () => { if (WAIT.due) return; WAIT.due = true; Promise.resolve().then(() => { WAIT.due = false; if (typeof paint === 'function') paint(); }); };
/* its marks are not a word (owner, 4 Dec: a word on it read as a pill to tap): the dots say the site is at work. because: site.form */
/* ONE PENDING LOOK (owner, 13 Dec, replacing "no loading indicator" of 7 Dec): what is coming is the one pending outline (view.js pending_); the entry in words is a retry or what went wrong. tools/checks/no-loading.js, tools/checks/pending-one.js */
/* ONE FAILURE LOOK (owner, 21 Dec: "No connection, tap to retry" looked off-theme): offline, load failed and save failed are each one plain
   tag in the normal tag style where the step's content goes, no banner, box, colour or font of their own; it retries by itself (the outbox,
   and every failure again once the device is back online) and the tag itself, tapped, retries now. tools/checks/fail-look.js. because: site.form */
const failTag_ = (go, text) => pill_('row', { html: [pill_('choice', { do: go, text })] });
const waitPill_ = () => SAVE.again && STORE.said ? pill_('choice', { do: 'retry', text: STORE.said }) : STORE.said ? pill_('said', { text: STORE.said }) : '';
/* UNDO AT THE BOTTOM (point 20): for five seconds after a tap, "Done · Undo" stands under what was changed, at the end of the screen, never in the path. because: should.now */
const undoPill_ = () => (SAVE.undo && Date.now() < SAVE.until ? pill_('row', { html: [pill_('choice', { do: 'undo', text: { w: 'done-undo' } })] }) : '');
/* A TAP SHOWS AT ONCE, SAVED BEHIND IT (owner, 4 Dec): the screen changes on the tap and the save runs after; a save that fails puts the screen
   back (undo) and the one entry pill says "No connection · tap to retry", which runs the tap again (again). FOR FIVE SECONDS AFTER (owner, 4 Dec)
   the one entry pill is "Done · Undo", which takes the tap back (back). because: should.now+world (change takes time) */
const SAVE = { again: null, undo: null, until: 0 };
/* A SAVE ALREADY SHOWN IS NO WAIT (owner, 5 Dec: a tick blanked the Docket): its request counts in WAIT.shown, so the screen stays and no dots show. because: should.now */
/* THE STORE'S OWN TIMES AND SIZES, ONE TABLE (owner, 14 Dec: a module's numbers named once): how long an undo is offered (`undoMs`), the
   pause before an outbox reload (`reloadMs`) and before a wait is said (`waitMs`), how much of a failure is kept (`failSaid`), and the
   base a queued id is written in (`idBase`). */
const STORE_ = { undoMs: 5000, reloadMs: 300, waitMs: 500, failSaid: 200, idBase: 36, outboxTries: 6, outboxWaitMs: [1000, 2000, 4000, 8000, 16000, 30000], loadWaitMs: 20000, loadGraceMs: 500, retryMs: 5000, readMs: 20000, askMs: 60000, missTries: 3 };
/* A FILE THAT DID NOT COME, ASKED AGAIN A FEW TIMES, THEN SAID (31 Dec: a shelf or a lazy group that never came was asked again every 2 s for
   ever, repainting the screen each time, so a page never settled and no one was told): `missAgain_(key, again)` runs `again` after a wait,
   longer each time, STORE_.missTries times; then the key is missed, the one failure tag says so (shell.js), and its tap asks every missed
   key again. A key that came is cleared with missGot_. tools/checks/miss-again.js */
const MISSED_ = {};
const missAgain_ = (key, again) => { const m = MISSED_[key] || (MISSED_[key] = { n: 0 }); m.again = again;
  if (++m.n <= STORE_.missTries) { clearTimeout(m.t); m.t = setTimeout(again, STORE_.retryMs * m.n); } else { m.said = true; if (typeof paint === 'function') paint(); } };
const missGot_ = key => { if (MISSED_[key]) { clearTimeout(MISSED_[key].t); delete MISSED_[key]; } };
const missedNow_ = () => Object.keys(MISSED_).filter(k => MISSED_[k].said);
const missRetry_ = () => missedNow_().forEach(k => { const m = MISSED_[k]; m.n = 0; m.said = false; m.again(); });
/* WITH NO SIGNAL, EVERYTHING SHOWN STAYS AND IT RETRIES BY ITSELF (owner, 23 Dec: "keep showing, retry quietly"): the one offline tag stands in
   the path (waitPill_), and once the device says it is back, or every retryMs while the tag stands, the same retry runs: a save sent again,
   a file asked again by the next paint, a failed load loaded again in place (never a page reload, which would blank the screen). because: persons */
const offlineNow_ = () => !!((STORE.said && /^no-connection/.test(STORE.said.w || '')) || window.LOAD_FAILED === 'no-connection');
const backOnline_ = () => { try { if (SAVE.again) SAVE.again(); /* the tag stays until the retry answers (it clears it, or a second failure says it again) */ else if (STORE.said) { STORE.said = null; waitPaint_(); } /* a file: asked again by the paint */
  if (window.LOAD_FAILED === 'no-connection' && typeof DO_ === 'object' && DO_.reload) DO_.reload(); } catch (e) { /* the tag still retries on a tap */ } };
if (typeof window === 'object' && window.addEventListener) { window.addEventListener('online', backOnline_);
  setInterval(() => { if (offlineNow_() && !(typeof navigator === 'object' && navigator.onLine === false)) backOnline_(); }, STORE_.retryMs); }
const saved_ = (p, o = {}) => { stuffDirty_(); Promise.resolve(p).then(stuffDirty_, stuffDirty_); if (o.back) { SAVE.undo = o.back; SAVE.until = Date.now() + STORE_.undoMs; setTimeout(waitPaint_, STORE_.undoMs + STORE_.waitMs / 10); }
  const own = WAIT.asked && WAIT.n > WAIT.shown; if (own) WAIT.shown++;
  /* A REFUSAL IS SAID AS THE BACKEND SAID IT, NEVER AS NO CONNECTION (live walk, 26 Dec: People named nobody and the card said "Offline · retrying"):
     an answer with `error` is that error, undone and not sent again; only no answer is no connection. tools/checks/saved-refusal.js. because: should.now */
  return Promise.resolve(p).finally(() => { if (own) WAIT.shown--; }).then(r => { if (r && !r.error && Object.keys(r).length) return r; const e = new Error('not saved'); if (r && r.error) e.said = String(r.error); throw e; })
  .catch(e => { const said = e && e.said; if (o.undo) o.undo(said); if (SAVE.undo === o.back) SAVE.undo = null; SAVE.again = said ? null : o.again || null; STORE.said = said || { w: 'no-connection-retry' }; waitPaint_(); return null; }); };
/* THE OUTBOX (owner, 8 Dec: "make it instant"): every save a person makes (a tick, an answer, a task set) is shown at once, written here, and
   sent behind; no answer (no signal, a cold backend) is no failure yet: it is sent again after 1, 2, 4 … 30 s, and survives a reload (the next
   open sends what is left, then loads again so the screen holds it). Only after OUTBOX_TRIES with no answer, or the backend's own refusal, is
   it failed: the one entry pill says "No connection · tap to retry" and the tap sends every failed one again. Never a token in storage beyond
   familyUser's own; a sign-out empties it. outbox_ answers a promise of the entry, as api does, so saved_ is the one save path. because: should.now */
/* WHAT THIS BROWSER KEEPS, ONE PATH (owner, 14 Dec: one cache/outbox/fetch path): every value the page keeps in the browser is read, written and
   dropped here (a value as JSON; no storage, nothing kept, never an error); and the push service worker's one cached file. tools/checks/one-store.js */
const keepGet_ = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const keepSet_ = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const keepDrop_ = k => { try { localStorage.removeItem(k); } catch (e) { /* no storage */ } };
const keepFile_ = (cache, url, o) => caches.open(cache).then(c => c.put(url, new Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json' } })));
/* WHAT IS ASKED, ONE PLACE (owner, 14 Dec: no request state in globals): a key asked of the network is marked here (askOnce_: true the first
   time, askDone_ forgets it so it may be asked again), asking_ says whether it is, and askBatch_ gathers the keys asked within one turn into one
   call (run(keys), at most `most` at a time). tools/checks/one-store.js */
const ASKS_ = { on: new Set(), batch: {}, rows: {} }; /* rows: each kind's asked rows as they last came (view.js kindAsks_). */
const asking_ = k => ASKS_.on.has(k);
const askOnce_ = k => (ASKS_.on.has(k) ? false : (ASKS_.on.add(k), true));
const askDone_ = k => { ASKS_.on.delete(k); };
const askCount_ = pre => [...ASKS_.on].filter(k => k.indexOf(pre) === 0).length; /* how many of one sort are asked */
const askClear_ = pre => [...ASKS_.on].filter(k => k.indexOf(pre) === 0).forEach(askDone_);
const askBatch_ = (name, k, run, most) => { const b = ASKS_.batch[name]; if (b) { b.push(k); return; } ASKS_.batch[name] = [k];
  Promise.resolve().then(() => { const keys = ASKS_.batch[name].splice(0, most || 60); delete ASKS_.batch[name]; run(keys); }); };
const OUTBOX_KEY_ = 'familyOutbox', OUTBOX_TRIES = STORE_.outboxTries, OUTBOX_WAIT_MS = STORE_.outboxWaitMs;
const OUTBOX = { live: {}, timer: null };
const outboxRead_ = () => { try { const a = JSON.parse(localStorage.getItem(OUTBOX_KEY_) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const outboxWrite_ = a => { try { if (a.length) localStorage.setItem(OUTBOX_KEY_, JSON.stringify(a)); else localStorage.removeItem(OUTBOX_KEY_); } catch (e) { /* no storage: this visit only */ } };
const outboxSet_ = (id, f) => outboxWrite_(outboxRead_().map(x => (x.id === id ? f(x) : x)).filter(Boolean));
/* no answer at all (offline, a dropped line, a timeout): worth sending again; a entry with words in it is the backend's own and final. */
const outboxLost_ = r => !r || r.offline || !Object.keys(r).length;
function outboxSend_(e, first) {
  return (first ? api : apiSend_)(Object.assign({}, e.b)).then(r => {
    const done = OUTBOX.live[e.id];
    if (!outboxLost_(r)) { outboxSet_(e.id, () => null); delete OUTBOX.live[e.id]; if (done) done(r); else outboxReload_(); return r; }
    const n = (e.n || 0) + 1;
    /* failed: one this page made goes back to its tap (saved_: undo, and the tap's own again); one a past visit left stays, marked, for the retry pill */
    if (n >= OUTBOX_TRIES) { delete OUTBOX.live[e.id];
      if (done) { outboxSet_(e.id, () => null); done(null); }
      else { outboxSet_(e.id, x => Object.assign(x, { n, failed: true })); SAVE.again = outboxRetry_; STORE.said = { w: 'no-connection-retry' }; waitPaint_(); }
      return null; }
    outboxSet_(e.id, x => Object.assign(x, { n }));
    return new Promise(ok => setTimeout(ok, OUTBOX_WAIT_MS[Math.min(n - 1, OUTBOX_WAIT_MS.length - 1)])).then(() => outboxSend_(Object.assign({}, e, { n })));
  });
}
function outbox_(body) {
  if (guestUnkept_(body)) return apiSend_(body);
  const e = { id: 'o' + Date.now().toString(STORE_.idBase) + Math.random().toString(STORE_.idBase).slice(2, 7), p: USER ? USER.personId || '' : '', b: body, n: 0 };
  outboxWrite_(outboxRead_().concat(e));
  const own = new Promise(ok => { OUTBOX.live[e.id] = ok; });
  outboxSend_(e, WAIT.asked); /* the first try is the person's own wait (api), the later ones never */
  return own;
}
/* a save a past visit left, now in: the screen is loaded again (once for a run of them) so it holds it. */
const outboxReload_ = () => { clearTimeout(OUTBOX.timer); OUTBOX.timer = setTimeout(() => { if (typeof load === 'function') load(); }, STORE_.reloadMs); };
/* WHAT A PAST VISIT LEFT (or a tap on retry): this person's own entries sent again, oldest first; another person's are never sent. */
function outboxFlush_(failedOnly) {
  const me = USER ? USER.personId || '' : '';
  /* IN ORDER (instant feel, 29 Dec): each sent only once the one before it has answered (or given up), so two saves of one task land as made */
  outboxRead_().filter(x => x.p === me && !(x.id in OUTBOX.live) && (!failedOnly || x.failed)).reduce((before, x) => {
    OUTBOX.live[x.id] = null; outboxSet_(x.id, y => Object.assign(y, { n: 0, failed: false }));
    return before.then(() => outboxSend_(Object.assign({}, x, { n: 0 }))).then(() => { if (OUTBOX.live[x.id] === null) delete OUTBOX.live[x.id]; }, () => {}); }, Promise.resolve());
}
const outboxRetry_ = () => { STORE.said = null; SAVE.again = null; outboxFlush_(true); waitPaint_(); };
/* A READ MOVES NO DATA (CI, 1 Jan: answer-path 190 s; each library words or marks answer made the ~17,000 records afresh, shell.js REC_V_):
   a request that changes nothing the server keeps (`read`) leaves STUFF_V_ alone; what its answer fills moves its own version (learn.js
   WORDS_V_, TRIED_V_). tools/checks/read-no-dirty.js */
function api(body, read) {
  const dirty = read ? () => {} : stuffDirty_;
  dirty(); /* a request may change what is shown; its entry too */
  if (!WAIT.asked) return apiSend_(body).finally(dirty);
  if (!WAIT.n) WAIT.since = Date.now(); WAIT.n++; waitPaint_(); setTimeout(waitPaint_, STORE_.waitMs);
  return apiSend_(body).finally(() => { dirty(); WAIT.n--; waitPaint_(); });
}
function apiSend_(body) {
  if (guestUnkept_(body)) return Promise.resolve({ ok: true, kept: false });
  if (typeof navigator === 'object' && navigator.onLine === false) { STORE.said = { w: 'no-connection' }; return Promise.resolve({ error: sayRaw_({ w: 'no-connection' }), offline: true }); } /* (pills) because: site.form */
  const b = Object.assign({}, body);
  if (!b.token && USER && USER.token) b.token = USER.token;
  /* THE PHONE'S LANGUAGE GOES WITH EVERY ASK (live walk, pt-BR, 26 Dec: New task answered "Added … to Docket." in English, as the backend said
     its words in the record's language only): the backend says its answer in it (backend/dopost.gs). tools/checks/backend-lang.js. because: persons */
  if (!b.lang && typeof lang_ === 'function' && lang_() !== 'en') b.lang = lang_();
  /* A DRIVEN BROWSER SAYS SO (1 Jan: the day's Drive fetches spent by walks and sweeps reading every picture cold): navigator.webdriver, set
     by Playwright, goes as `bot`; the backend reads its pictures through DriveApp and counts its fetches apart. tools/checks/fetch-caller.js */
  if (typeof navigator === 'object' && navigator.webdriver) b.bot = 1;
  return get_(API_USE, { method: 'POST', cache: 'no-store', body: JSON.stringify(b) }).then(d => {
    if (d && d.why === 'signed-out' && USER && b.token && USER.token === b.token) sessionEnded_();
    return d || {}; });
}
/* A SESSION THE BACKEND HAS ENDED IS ENDED HERE TOO (owner's screen 2 Dec: signed in, his handle at the top, yet only a guest's kinds, because
   the backend no longer knew his token and answered as to a guest). The payload says whose it is (`familyFor`, doget.gs familyOf_: '' when
   no token was known); a signed-in viewer it is not for is asked for their PIN again, never shown a guest's view under their name. because: word:shows */
const payloadNotMine_ = d => !!(USER && USER.token && d && typeof d === 'object' && Object.prototype.hasOwnProperty.call(d, 'familyFor')
  && String(d.familyFor || '') !== String(USER.personId || ''));
function sessionEnded_() {
  const who = (USER && (USER.email || USER.handle || USER.name)) || '';
  USER = null; saveUser_();
  if (typeof SIGN === 'object') { SIGN.step = ''; SIGN.at = 'item'; SIGN.who = who; SIGN.pin = []; SIGN.said = { w: 'signed-out-please-sign-in-again' }; } /* said on the People › Sign in task */
}
/* THE PAYLOAD (index.html asked for it already as BOOT_GET) and the permissions rows, then the screen is drawn again. */
/* ANSWERS APPLY IN ORDER (owner, point 42: Learn's full list was replaced by a short one): each load is tagged; an answer older than the
   last one applied, or one asked for another viewer, is dropped, so a stale or partial entry never overwrites a fuller, newer one. because: should.now (all shown is true now) */
const LOADS = { asked: 0, applied: 0, whoIn: null };
const LOAD_WAIT_MS = STORE_.loadWaitMs;
/* THE LAST GOOD PAYLOAD, KEPT PER PERSON (owner, 5 Dec: a signed-in open showed empty card shapes for 6-10 s; owner, 9 Dec: a child's phone
   remembers their Docket just as the owner's does, one path for every signed-in person): drawn at once on the next open, then the fresh one
   replaces it quietly. Only what the backend sent this same person, kept whole (prices are hidden from nobody, owner 9 Dec). Cleared on sign-out
   (saveUser_). Storage may be missing or full: then none. because: persons */
const DATA_KEEP_ = 'familyData';
/* AND A GUEST'S (owner, 8 Dec: "the site is unusable because it loads so slowly"): the payload the backend sends to anyone, signed out, kept under
   its own key, so a return visit's Learn is drawn at once from it; it holds nothing a guest is not already sent. because: should.now */
const GUEST_KEEP_ = 'familyGuest';
function dataKeep_(d, perms) {
  const k = USER ? DATA_KEEP_ : GUEST_KEEP_;
  try { localStorage.setItem(k, JSON.stringify({ p: USER ? USER.personId || '' : '', d, m: perms })); }
  catch (e) { window.DATA_KEEP_FAIL_ = String((e && e.name) || e); /* why the copy was not kept (the signed walk reads it) */ try { localStorage.removeItem(k); } catch (x) { /* no storage */ } }
}
function dataKept_() {
  let c = null; try { c = JSON.parse(localStorage.getItem(USER ? DATA_KEEP_ : GUEST_KEEP_) || 'null'); } catch (e) { c = null; }
  return c && c.p === (USER ? USER.personId || '' : '') && c.d && typeof c.d === 'object' ? c : null;
}
function load() {
  const tag = ++LOADS.asked, who = USER ? USER.personId || '' : '';
  /* WHAT A PAST VISIT LEFT IN THE OUTBOX goes out now, once per person per open. */
  if (USER && LOADS.flushed !== who) { LOADS.flushed = who; outboxFlush_(false); }
  /* THE KEPT COPY FIRST: this person's payload not yet in hand (a cold open, or just signed in) and their last one kept, it is drawn now (its asks with it); the fresh load below wins. */
  const kept = LOADS.whoIn !== who ? dataKept_() : null;
  window.PAYLOAD_KEPT = false;
  if (kept) { DATA = Object.assign({}, kept.d, { permissions: kept.m || {} }); stuffDirty_(); window.PAYLOAD_KEPT = true;
    /* drawn now, the asks after (1 Jan, WebKit signed: Task › Any › ENEM › 2024 and OCR › Ancient History waited 7 s, the backend's time, for
       the kept asks' round trips before their first paint). tools/checks/kept-paints.js */
    try { paint(); if (USER && typeof kindAsks_ === 'function') kindAsks_(tag); } catch (e) { DATA = {}; window.PAYLOAD_KEPT = false; } }
  /* A GUEST'S FIRST VISIT DRAWS THE DEPLOY'S SNAPSHOT (live, 31 Dec: Place cards waited ~4.1 s on Apps Script): what names no one and counts
     nothing live (tools/kinds-guest.js GUEST_SNAP), drawn as a kept copy is; the live answer below replaces it. tools/checks/guest-snap.js */
  else if (!USER && LOADS.whoIn !== who && typeof GUEST_SNAP === 'object' && GUEST_SNAP && Object.keys(GUEST_SNAP).length) { DATA = Object.assign({}, GUEST_SNAP, { permissions: DATA.permissions || {} }); stuffDirty_(); window.PAYLOAD_KEPT = true; try { paint(); } catch (e) { DATA = {}; window.PAYLOAD_KEPT = false; } }
  const q = USER ? '?person=' + encodeURIComponent(USER.personId || '') + '&token=' + encodeURIComponent(USER.token || '') + '&asks=1&' : '?';
  /* NEVER WAITING FOR EVER (hotfix 5 Dec: a phone showed only empty card shapes): no answer in LOAD_WAIT_MS is no connection, said so. because: persons (a person notices change) */
  /* A LATE ANSWER STILL COUNTS (owner, 6 Dec: his first open after a deploy failed; the backend's first answer after a new version takes longer
     than LOAD_WAIT_MS): the limit below says "no connection" on time, but the answer is never thrown away; when it comes, it is drawn. */
  const got = window.BOOT_GET && API_USE === API ? window.BOOT_GET.then(r => (r && r.ok ? r.json() : null)).catch(() => null) : get_(API_USE + q + '_=' + Date.now(), { cache: 'no-store' });
  window.BOOT_GET = null;
  /* A HARD LIMIT (owner, 5 Dec): whatever hangs (the payload, the permissions, a throw), no payload in LOAD_WAIT_MS is said as a failure. */
  setTimeout(() => { if (window.PAYLOAD_IN || tag !== LOADS.asked) return;
    if (USER && !window.PAYLOAD_KEPT) loadFailed_('no-connection');
    else if (!USER && !STORE.said && !window.PAYLOAD_KEPT) { STORE.said = { w: 'no-connection' }; try { paint(); } catch (e) { /* drawn at the next paint */ } } }, LOAD_WAIT_MS + STORE_.loadGraceMs);
  const perms = get_('data/settings/permissions.json' + (window.LOAD ? '?t=' + window.LOAD : ''));
  /* THE PERMISSIONS THE MOMENT THEY COME (owner, 13 Dec: a guest at Questions waited 7 s for the backend, the library hidden meanwhile because
     no permissions row yet opened it to anyone): the rows are a static file of the site, so they are put in hand at once, and a guest's screen
     drawn from them, while the payload is still on its way; the payload, when in, keeps them. because: should.now */
  perms.then(p => { if (!p || tag !== LOADS.asked || (DATA.permissions && Object.keys(DATA.permissions).length)) return; keep_('permissions', permsOf_(p)); if (!USER && !window.PAYLOAD_IN) { try { paint(); } catch (e) { /* drawn at the next paint */ } } });
  /* both answers in. because: should.now */
  return Promise.all([got, perms]).then(([d, p]) => {
    if (tag < LOADS.applied || who !== (USER ? USER.personId || '' : '')) return;
    const permissions = permsOf_(p);
    if (payloadNotMine_(d)) sessionEnded_();
    /* NOT LOADED: the screen as it was, and the pill says "No connection" (no offline copy, owner, Mark 1). (pills) because: site.form */
    if (!d && !STORE.said) STORE.said = { w: 'no-connection' };
    /* A FAILED LOAD IS SAID, NEVER SHAPES FOR EVER (owner, 5 Dec): no answer and nothing in hand, or the backend's own error, is drawn with its reason and Sign in again (shell.js). */
    if (USER && ((!d && LOADS.whoIn !== who && !window.PAYLOAD_KEPT) || (d && d.error && !d.success && Object.keys(d).length <= 3))) return loadFailed_(d ? d.error : 'no-connection');
    if (!d) { window.PAYLOAD_IN = true; const sc = document.getElementById('s-stuff'); if (sc) sc.removeAttribute('data-was'); }
    if (!d && Object.keys(DATA).length) { paint(); return; }
    DATA = Object.assign({}, d || {}, { permissions: p ? permissions : DATA.permissions || permissions }); stuffDirty_();
    LOADS.applied = tag; LOADS.whoIn = who; window.PAYLOAD_IN = true; window.LOAD_FAILED = '';
    if (d && STORE.said && STORE.said.w === 'no-connection') STORE.said = null; /* a late answer ends the timeout's words */
    if (d && !d.error) dataKeep_(d, DATA.permissions);
    /* ONE DRAW PER LOAD: a signed-in person's own rows are asked with it, and the screen is drawn once, when all are in. because: site.form */
    return USER && typeof kindAsks_ === 'function' ? kindAsks_(tag) : paint();
  }).catch(e => loadFailed_(String((e && e.message) || e)));
}
/* THE PERMISSIONS ROWS AS THE ONE TABLE can_ READS: { kind: { action: { role: allowed } } }. */
const permsOf_ = p => (p || []).reduce((o, r) => { ((o[r.kind || 'action'] = o[r.kind || 'action'] || {})[r.action] = o[r.kind || 'action'][r.action] || {})[r.role] = r.allow === true; return o; }, {});
function loadFailed_(why) {
  window.LOAD_FAILED = String(why || 'error').slice(0, STORE_.failSaid); window.PAYLOAD_IN = true; window.PAYLOAD_KEPT = false;
  /* AND TOLD TO THE LOG (backend postClientError_), once per open: what failed and where, never a token. */
  if (!loadFailed_.sent) { loadFailed_.sent = true;
    try { get_(API_USE, { method: 'POST', cache: 'no-store', body: JSON.stringify({ action: 'clientError', personId: USER ? USER.personId || '' : '', what: 'load: ' + window.LOAD_FAILED, at: location.hash, ua: navigator.userAgent }) }).catch(() => {}); } catch (e) { /* the screen says it already */ } }
  try { paint(); } catch (e) { /* the shell's own failure card is drawn by paint; nothing more to try */ }
}
