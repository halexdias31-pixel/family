/* @family. — tools/lib/site-browser.js THE SITE ON A PHONE (UNIFY NEXT 1, 22 Nov): the served site (index.html, the bundles, the library with its
   words where this machine has them, tools/lib/payload.json as the backend's answer) opened on an iPhone 13, signed in as a role, its doors tapped.
   Every check that looks at the site in a browser takes it from here (tools/one-helper.js fails a hand-rolled server or launch).
   ONE SERVER: tools/build.js calls share() first, and every check in the build reuses it (each page its own jsdom window, so no check sees
   another's storage); closeAll() at the end. Run alone, a check's done() closes what it opened. */
'use strict';
const fs = require('fs'), http = require('http'), path = require('path');
const { ROOT } = require('./gen.js');
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png',
               '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
/* SITE_PAYLOAD: the live data's shape with no person in it (tools/shape.js), in place of the fixture. because: should (all shown is true now) */
const PAYLOAD = () => fs.readFileSync(process.env.SITE_PAYLOAD || path.join(ROOT, 'tools/lib/payload.json'), 'utf8');

/* EACH ROLE'S ACCOUNT and whom it reaches: the one made-up set (tools/fixtures/made-up.js). */
const { USERS, REACH } = require('../fixtures/made-up.js');
const KINDS = () => { const s = fs.readFileSync(path.join(ROOT, 'js/kinds.js'), 'utf8'), a = s.indexOf('{'); return JSON.parse(s.slice(a, s.indexOf('\n', a)).replace(/;\s*$/, '')).kinds; };
/* THE PAYLOAD AS THE BACKEND SENDS IT TO ONE VIEWER (backend/items.gs taskMaySee_, the one set rule): a kind's rows go to a viewer its `see.who`
   opens to (anyone, signedIn), else only the rows about a person in the viewer's set by a named relation (self, family, staff); the owner
   gets all. Every role was once handed the owner's whole payload, so a child's home showed the owner's choices. because: should.private */
function shaped(body, user) {
  if (!user || user.personId === USERS.admin.personId) return body;
  const K = KINDS(), p = JSON.parse(body), reach = REACH[user.personId] || { [user.personId]: ['self'] };
  Object.keys(K).forEach(k => { const sh = K[k].sheet || {}, key = [k + 's', sh.tab].find(x => x && Array.isArray(p[x])); if (!key) return;
    const who = String((K[k].see || {}).who || 'admin').split(',').map(w => w.trim().toLowerCase());
    if (who.indexOf('anyone') !== -1 || who.indexOf('signedin') !== -1) return;
    const ids = r => [].concat(...[].concat(sh.owner || [], 'person_id', 'learner_id').map(c => String(r[c] == null ? '' : r[c]).split(',').map(x => x.trim()))).filter(Boolean);
    p[key] = p[key].filter(r => ids(r).some(id => (reach[id] || []).some(h => who.indexOf(h) !== -1))); });
  return JSON.stringify(p);
}
/* EACH VIEWER'S OWN DOCKET AND THE LESSON TASK THEY SHARE (docket:fetch `shared`): one lesson, tomorrow 18:00, the child P-E1 learning,
   P002 teaching, P-E2 paying, made by the owner; none of them is sent its price. Two own tasks each (the lesson is under Shared with me, not Made by me, so a list of one card is not what is drawn). The owner's own Docket stays empty here
   (tools/tree-walk.js offers an empty own list; screen-walk's docket route gives him a lesson of his own). because: should.private+persons */
/* A LIBRARY RECORD'S WORDS, AS THE BACKEND SENDS THEM (backend items.gs postReadTasks_; seed 337453, 11 Dec: the stand-in answered `item get`
   with the whole payload, so every practical a walk drew came back with no words, was hidden for the visit, and a fresh load offered it
   again): the words this machine has (data-private, joined: no lib_has left), else made-up words for each field its lib_has names (CI has none). */
let WORDS_ = null;
/* THE STAND-IN'S WORDS FROM ROWS (pure; tools/checks/stand-in-words.js): rows of one library file in, id -> words out. */
function wordsFrom(d, rs, idOf, into) {
  const out = into || new Map();
  /* A ROW THE CLONE HOLDS NO WORDS FOR (a textbook's chapters, lib_pending: their words newer than the pinned commit) is answered with no
     words, as the Ledger answers one whose words were never pushed (live 23 Dec, Astronomy): every check meets that case (js/learn.js learnShort_) */
  (Array.isArray(rs) ? rs : []).forEach(r => { const id = idOf(d, r); if (!id) return; const w = {}, has = r.lib_has;
    (has != null ? String(has).split(/\s+/) : d.private.filter(f => r[f] != null && r[f] !== '')).filter(f => f && d.private.indexOf(f) !== -1).forEach(f => { w[f] = r[f] != null && r[f] !== '' ? r[f] : f === 'html' ? '<p>Made-up ' + f + '</p>' : 'Made-up ' + f; /* markup only where the field is markup (raw-markup: a notes field drew "<p>") */ });
    /* A DRAWING ROW SHARES ITS CHAPTER'S ID (anim, no lib_has): its fields join the chapter's words, never replace them with none (a GCSE
       English chapter's words lost so, the card dropped, its topic gone from the path: sweep 51531215812, path-lost) */
    const k = d.prefix + ':' + id; out.set(k, Object.assign(out.get(k) || {}, w)); });
  return out;
}
function libWords(ids) {
  const L = require('./lib-full.js'), D = L.defs();
  if (!WORDS_) { WORDS_ = new Map(); L.NAMES().forEach(n => { const d = D.files[n]; let rs = null;
    try { rs = L.ABSENT ? null : L.rows(n); } catch (e) { rs = null; } if (!rs) try { rs = JSON.parse(fs.readFileSync(path.join(ROOT, d.file), 'utf8')); } catch (e) { rs = []; }
    wordsFrom(d, rs, L.idOf, WORDS_); }); }
  const items = {}; ids.forEach(t => { if (WORDS_.has(t)) items[t] = WORDS_.get(t); }); return items;
}
/* A FULLER DOCKET (SITE_DOCKET=full; tools/path-dump.js): timed, placed, shared and repeating tasks, so the Finder's task details all split. */
const NOW = Date.UTC(2026, 11, 7, 9, 0); /* ONE FIXED INSTANT (no check rests on the real day, tools/checks/luck-free.js): the fixture's days count from it, every page's clock starts at it (below), and a check that holds the page's clock (`now`) holds it here */
const FIXTURE_DAY_ = n => new Date(NOW + n * 864e5).toISOString().slice(0, 10); /* the fixture's days, from NOW */
const FULL_DOCKET_ = () => { const d = FIXTURE_DAY_; return [
  { title: 'Revise fractions', when: d(1) + 'T16:00', minutes: 30, place: 'home', subject: 'Maths' },
    { title: 'Swim club', when: d(2) + 'T17:30', minutes: 60, place: 'out', every: 1, unit: 'week' },
    { title: 'Read a chapter', when: d(0) + 'T20:00', minutes: 15, place: 'home', subject: 'English', every: 1, unit: 'day' },
    { title: 'Practise with Ada', when: d(3) + 'T10:00', minutes: 45, shared_with: ['P002'], subject: 'Maths' },
    { title: 'Tidy desk', when: d(5), place: 'home' }]; };
/* THE SERVER'S OWN MARKING, STOOD IN BY THE SERVER'S CODE (owner, 24 Dec: marking happens on the server): backend/post-marks.gs run in the
   backend's vm (tools/lib/backend-vm.js) over the stand-in's words, so a page's `get` comes back with no key (marksPublicTasks_) and its `mark`
   is the one marker's (marksOf_), as the live backend answers. */
let SERVER_ = null, SERVER_JS_ = null, GEN_ALL_ = null;
const genAll_ = () => GEN_ALL_ || (GEN_ALL_ = require('./site-data.js').genWords()); /* every generated question with its key, read once a run */
/* a check's planted break in the server's marker: `f(text)` over each site file the backend runs (backend/files.json) */
const serverJs = f => { SERVER_JS_ = f; SERVER_ = null; };
const server = () => SERVER_ || (SERVER_ = (() => { const quiet = { log() {}, warn() {}, error() {} }, VM = require('./backend-vm.js'), dir = path.join(ROOT, 'backend');
  const src = SERVER_JS_ ? Object.fromEntries(VM.sharedJs(dir).map(f => [f, SERVER_JS_(fs.readFileSync(path.join(dir, f), 'utf8'))])) : null;
  const c = VM.load({ console: quiet, src });
  /* as live: a generated question is not in the library; the server reads its set's files from the site (here, from the disk) */
  const GEN = new Set(Object.keys(require('./site-data.js').genWords()).map(id => 'q:' + id));
  c.WORDS_IN_ = ids => ({ tasks: libWords(ids.filter(id => !GEN.has(id))), missing: [] });
  c.SITE_FILE_ = f => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return null; } };
  c.$('libContent_ = ids => WORDS_IN_(ids); libReady_ = () => true; fetchSiteThenRaw_ = (f, take) => { const t = SITE_FILE_(f); return { got: t == null ? null : take(t), url: f, said: [] }; }; genKeysOf_ = p => { const t = SITE_FILE_("data/gen/keys/" + p + ".json"); return t == null ? {} : JSON.parse(t); };'); return c; })());
function serverMarks(tasks) { const c = server(), list = (Array.isArray(tasks) ? tasks : []).filter(t => t && c.marksDefOf_(t.id)), m = JSON.parse(JSON.stringify(c.marksOf_(list))), marks = {};
  list.forEach(t => { const a = c.marksVerdictOf_(t.verdict) + '\u0001' + String(t.answer == null ? '' : t.answer), k = String(t.id) + '\u0001' + a; if (m[k]) (marks[t.id] = marks[t.id] || {})[a] = m[k]; }); return { success: true, marks }; }
function fixtureAnswer(q, user) {
  if (q.action === 'task' && q.door === 'get' && Array.isArray(q.ids)) { const c = server(); return { success: true, tasks: JSON.parse(JSON.stringify(c.marksPublicTasks_(q.ids, c.marksGenTasks_(q.ids, libWords(c.marksBaseIds_(q.ids)), q.papers)))) }; }
  if (q.action === 'task' && q.door === 'mark') return serverMarks(q.tasks);
  /* THE KEYS, FOR A CHECK ALONE (no real door: the live backend never sends one): what to type to prove a key scores, never put on a card. */
  if (q.action === 'task' && q.door === 'keys' && Array.isArray(q.ids)) { const w = libWords(q.ids), rows = q.rows || {}, c = server(), markable = {}, G = genAll_();
    q.ids.forEach(id => { const g = G[String(id).slice(String(id).indexOf(':') + 1)]; if (g) w[id] = g; }); /* a generated question's key, as the server reads it (data/gen/keys) */
    /* and whether the server's marker can mark each at all (its key, a rule, its type; a drawn key whose example scores), by the backend's own code */
    q.ids.forEach(id => { const A = c.marksDefOf_(id); if (!A || !w[id]) return; const x = Object.assign({}, rows[id] || {}, w[id]), F = A.form || {};
      try { markable[id] = !!(F.drawn && x[F.drawn] ? c.markDrawnSound_(x[F.drawn], x[F.figure], x.marks) : c.$("markKeyed_")(x, A, c.$("sheetMarkData_()"))); } catch (e) { markable[id] = false; } });
    return { success: true, tasks: w, markable }; }
  if (!user || user.personId === USERS.admin.personId) return null;
  if (!(q.action === 'task' && q.what + ':' + q.door === 'docket:fetch')) return null;
  /* THE LESSON THEY SHARE IS A TASK (owner, 13 Dec): tomorrow 18:00, made by the site's holder, the tutor, the child and the payer on it; its
     price to its maker alone (backend sharedRowPure_), so none of these viewers is sent it. */
  const d = FIXTURE_DAY_(1), at = d + 'T18:00';
  const ls = { id: 'shared-L-1', sharedId: 'L-1', when: [at], length: 60, end: d, made_by: USERS.admin.personId, people: ['P002', 'P-E1', 'P-E2'], subject: 'Maths', title: 'Maths' };
  return { success: true, todo: { v: 1, lists: [{ name: 'Docket', tasks: [{ title: 'Pack the kit bag' }, { title: 'Water the plants', when: d }].concat(process.env.SITE_DOCKET === 'full' ? FULL_DOCKET_() : []) }] }, shared: [ls] };
}

let shared = false, srv = null, base = '', SERVING_ = null;

/* THE STATIC SERVER, on a free port. */
function serve() {
  if (srv) return SERVING_; /* the one listen, awaited by every page (pages now open a seat apart, not in one tick) */
  const lib = require('./lib-full.js');
  srv = http.createServer((q, s) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    /* UNDER /plain/: the library as the repository has it, metadata only (open({ words: false })). */
    const plain = p.startsWith('/plain/'); if (plain) p = p.slice(6);
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT)) { s.writeHead(404); return s.end(); }
    let body = null; if (!plain) try { body = lib.serve(file); } catch (e) { body = null; }
    if (body !== null) { s.writeHead(200, { 'content-type': 'application/json' }); return s.end(body); }
    fs.readFile(file, (e, b) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(b); });
  });
  /* NO CONNECTION, AND WHY (path-walk's fresh load: "No connection · tap to retry"): the page's fetch (Node's, undici) keeps a socket for reuse
     after an answer, and this server closed an idle one after Node's 5 s default; a request sent on it as it closed came back ECONNRESET, and
     the site said No connection. The server keeps an idle socket longer than any client does, so it never closes one under a request. */
  srv.keepAliveTimeout = 120000; srv.headersTimeout = 125000;
  return (SERVING_ = new Promise(ok => srv.listen(0, '127.0.0.1', () => { base = 'http://localhost:' + srv.address().port; ok(base); })));
}

/* NO BROWSER (owner, 30 Nov: no browser checks): the page is jsdom, the code the phone runs, with the few things a finger and a keyboard do
   (tap, type, Enter, leaving a box) done as their DOM events; nothing to install. `engine` is kept for callers and ignored. */
const browser = () => Promise.resolve(null);
const wait = ms => new Promise(o => setTimeout(o, ms));
async function poll(fn, timeout, every) {
  const t0 = performance.now();
  for (;;) { let v; try { v = await fn(); } catch (e) { v = false; } if (v) return v;
    if (performance.now() - t0 > timeout) throw new Error('timed out after ' + timeout + 'ms'); await wait(every || 100); }
}

/* THE PAGE: a Playwright-shaped handle on one jsdom window. */
function page(dom, net) {
  const w = dom.window, d = w.document;
  /* A TAP'S FRAME, PASSED (js/shell.js tapSeen_): every click on the page, by a check or the walk, runs the work its frame would, so a test reads
     what the person sees once the browser has painted. The one helper. */
  { const C = w.HTMLElement.prototype.click; w.HTMLElement.prototype.click = function () { C.call(this); try { w.eval('typeof tapsNow_ === "function" && tapsNow_()'); } catch (_) {} }; }
  const call = (fn, arg) => w.eval('(' + fn.toString() + ')(' + (arg === undefined ? '' : JSON.stringify(arg)) + ')');
  const shown = el => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { if (e.hidden || e.classList.contains('hidden')) return false;
    try { if (w.getComputedStyle(e).display === 'none') return false; } catch (x) {} } return true; };
  const ev = (el, T, type, o) => el.dispatchEvent(new w[T](type, Object.assign({ bubbles: true, cancelable: true, composed: true }, o || {})));
  const tapEl = el => { ev(el, 'PointerEvent' in w ? 'PointerEvent' : 'MouseEvent', 'pointerdown'); ev(el, 'MouseEvent', 'mousedown');
    if (typeof el.focus === 'function') el.focus(); ev(el, 'PointerEvent' in w ? 'PointerEvent' : 'MouseEvent', 'pointerup'); ev(el, 'MouseEvent', 'mouseup'); el.click(); };
  const handle = find => ({ first: () => handle(() => find().slice(0, 1)), count: async () => find().length,
    tap: async o => { const el = await poll(() => find()[0], (o && o.timeout) || 8000); tapEl(el); },
    click: async o => { const el = await poll(() => find().filter(shown)[0], (o && o.timeout) || 8000); tapEl(el); },
    focus: async o => { const el = await poll(() => find()[0], (o && o.timeout) || 8000); el.focus(); },
    locator: () => handle(() => find().filter(shown)) });
  const key = (type, k) => { const el = d.activeElement || d.body;
    return ev(el, 'KeyboardEvent', type, { key: k, code: k.length === 1 ? 'Key' + k.toUpperCase() : k, keyCode: k === 'Enter' ? 13 : k.charCodeAt(0) }); };
  return {
    evaluate: async (fn, arg) => call(fn, arg),
    waitForFunction: (fn, arg, o) => poll(() => call(fn, arg), (o && o.timeout) || 30000, (o && o.polling) || 100),
    waitForTimeout: ms => wait(ms),
    /* quiet for 500 ms, looked at every 100 ms (not a whole half second per look) */
    waitForLoadState: (s, o) => { let quiet = 0; return poll(() => { quiet = net.n ? 0 : quiet || performance.now(); return !net.n && performance.now() - quiet >= 500; }, (o && o.timeout) || 30000, 100); },
    locator: sel => handle(() => [...d.querySelectorAll(sel)]),
    getByText: t => handle(() => [...d.body.querySelectorAll('*')].filter(e => (e.textContent || '').trim() === t && ![...e.children].some(c => (c.textContent || '').trim() === t))),
    keyboard: {
      type: async text => { for (const ch of text) { const el = d.activeElement; if (key('keydown', ch) && el && 'value' in el) { key('keypress', ch); el.value += ch;
        ev(el, 'InputEvent', 'input', { data: ch, inputType: 'insertText' }); } key('keyup', ch); } },
      press: async k => { const el = d.activeElement; const go = key('keydown', k); if (go) key('keypress', k);
        if (go && k === 'Enter' && el && 'value' in el && el.value !== el._sbWas) { el._sbWas = el.value; ev(el, 'Event', 'change'); } key('keyup', k); },
    },
    pending: () => net.n,
    /* CLOSED, THEN TORN DOWN ONCE ITS LAST WORK HAS RUN (CI, 9 Dec, #2015: work already under way when close() came, a page event jsdom had
       queued or an answer already read, painted into the torn-down window, "location is not defined", and the page process died): close()
       stops every timer and ask at once (above); the window itself goes a few seconds later, so what was already running ends in a live window. */
    close: async () => { net.closed = true; const t = setTimeout(() => { try { w.close(); } catch (e) {} }, 3000); if (t.unref) t.unref(); },
  };
}

/* open(opts): a fresh phone-sized page on the site, signed in, the backend answering `payload`.
   as        a USERS account (admin), or user: an account of its own
   at        the address after the site root ('' or '?card=...')
   ready     a predicate run in the page until true (default: DATA has tutors); ready:false waits for nothing
   settle    ms to wait once ready (1500)
   words     false: the library without its words (the repository's files)
   answer    q => object|null: the backend's answer to one call, by its body (else the payload)
   show      the library switch flipped in every script;  js  every script as this check rewrites it */
async function open(opts) { const T0 = performance.now(); const pg = await open0(opts); if (process.env.SB_TRACE) require('fs').appendFileSync(process.env.SB_TRACE, [require('path').basename(process.argv[1]), process.argv[2] || '', Math.round(performance.now() - T0), process.pid].join('\t') + '\n'); return pg; }
/* A FEW PAGES ON THE MACHINE AT ONCE (CI, 28 Dec: a page is 1-3.5 GB; four rule workers, each opening pages side by side, ran a 16 GB runner
   into swap and its shards past 6 minutes): a process takes one of SLOTS_ seats (a directory each, under the system's temp, named by the
   process that holds it; a seat whose process is gone is free) before its first page, and leaves it on exit. A process waits at most
   SEAT_WAIT_ ms, then opens anyway: a parent holding a seat while its child waits can never stall the run. */
const SEATS_ = require('./page-seats.json'), SLOTS_ = Math.max(SEATS_.least, Math.floor(require('os').totalmem() / SEATS_.bytes)), SEAT_WAIT_ = SEATS_.waitMs;
let SEAT_ = null, SEATS_N_ = 0;
/* one seat taken: answers its release (a no-op once the wait ran out) */
async function takeSeat() {
  const os = require('os'), dir = path.join(os.tmpdir(), 'family-page-seats'), alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
  fs.mkdirSync(dir, { recursive: true }); const until = performance.now() + SEAT_WAIT_, me = process.pid + ':' + (++SEATS_N_);
  while (performance.now() < until) {
    for (let i = 0; i < SLOTS_; i++) { const f = path.join(dir, String(i));
      try { fs.writeFileSync(f, me, { flag: 'wx' }); let gone = false; const free = () => { if (gone) return; gone = true; try { if (fs.readFileSync(f, 'utf8') === me) fs.unlinkSync(f); } catch (e) {} };
        process.on('exit', free); return free; }
      catch (e) { let pid = 0; try { pid = parseInt(fs.readFileSync(f, 'utf8'), 10); } catch (x) {} if (pid && !alive(pid)) { try { fs.unlinkSync(f); } catch (x) {} } } }
    await wait(SEATS_.pollMs * (1 + (process.pid % SLOTS_) / SLOTS_)); /* processes apart by their pid, not by luck */
  }
  return () => {};
}
/* a page's own process takes one seat before its first page, unless the runner that started it took one for it (FAMILY_PAGE_SEAT) */
const seat_ = () => SEAT_ || (SEAT_ = process.env.FAMILY_PAGE_SEAT ? Promise.resolve() : takeSeat());
async function open0(opts) {
  await seat_();
  const o = opts || {}, { JSDOM, ResourceLoader, VirtualConsole } = require('jsdom');
  await serve();
  const body = o.payload || shaped(PAYLOAD(), o.as === 'none' ? null : (o.user || USERS[o.as || 'admin']));
  const net = { n: 0 };
  /* A PLANTED PAGE MUST BE PLANTED (tools/lib/plant-strict.js): every literal search text of `js` found in at least one script, or the page does not open. */
  const PP = o.js ? require('./plant-strict.js').pagePlant(o.js) : null;
  /* THE FIXTURE IS THE WHOLE BACKEND (31 Dec): the deploy's snapshot of the live guest payload (tools/kinds-guest.js) never mixes into a made-up one; `o.snap` keeps it */
  const unsnap = t => (o.snap ? t : t.replace('const GUEST_LISTS = ', 'const GUEST_LISTS = {} || ').replace('const GUEST_SNAP = ', 'const GUEST_SNAP = {} || '));
  const rewrite = t => { t = unsnap(t); if (o.show) t = t.replace(/"library":\{"show":("[^"]*"|\[[^\]]*\])\}/g, '"library":{"show":' + JSON.stringify(o.show) + '}'); return PP ? PP.apply(t) : t; };
  class Loader extends ResourceLoader {
    fetch(url, op) { const p = super.fetch(url, op); if (!p || !/\.js(\?|$)/.test(url)) return p;
      const q = p.then(b => Buffer.from(rewrite(b.toString()))); q.abort = () => p.abort && p.abort(); return q; }
  }
  const vc = new VirtualConsole(), errors = [];
  vc.on('jsdomError', e => errors.push(String((e && e.message) || e)));
  const user = o.as === 'none' ? null : (o.user || USERS[o.as || 'admin']);
  const dom = await JSDOM.fromURL(base + (o.words === false ? '/plain/' : '/') + (o.at || ''), {
    runScripts: 'dangerously', resources: new Loader(), pretendToBeVisual: true, virtualConsole: vc,
    beforeParse: w => {
      if (user) try { w.localStorage.setItem('familyUser', JSON.stringify(user)); } catch (e) {}
      /* `seed`: more of the phone's storage as a past visit left it (the kept payload, store.js dataKeep_). */
      Object.keys(o.seed || {}).forEach(k => { try { w.localStorage.setItem(k, o.seed[k]); } catch (e) {} });
      Object.defineProperty(w.HTMLElement.prototype, 'innerText', { configurable: true, get() { const c = this.cloneNode(true);
        c.querySelectorAll('script,style').forEach(x => x.remove()); return c.textContent; }, set(v) { this.textContent = v; } });
      w.matchMedia = w.matchMedia || (q => ({ matches: !!o.dark && /dark/.test(q), media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }));
      /* `now`: THE PAGE'S CLOCK HELD AT ONE INSTANT (path-walk: two loads of one address a minute apart drew "17 h 59" and "17 h 58"; the screen is a
         function of the address, the data and the time, so two screens are compared at the same time). The test's own waits are its own clock. */
      if (o.now != null) { const R = w.Date, at = +o.now; class Held extends R { constructor(...a) { if (a.length) super(...a); else super(at); } static now() { return at; } } w.Date = Held; }
      /* AND WITH NO `now`, THE PAGE'S CLOCK STARTS AT NOW AND RUNS ON (its waits and timers keep their real lengths; the day is never the real one) */
      else { const R = w.Date, off = NOW - R.now(); class Shifted extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } } w.Date = Shifted; }
      /* A PHONE IN BRITAIN (owner, 25 Dec: dates and times in the phone's region format): its language setting en-GB unless `region` says otherwise */
      Object.defineProperty(w.navigator, 'language', { configurable: true, get: () => o.region || 'en-GB' });
      Object.defineProperty(w.navigator, 'languages', { configurable: true, get: () => [o.region || 'en-GB'] }); /* the phone's languages are its one setting (js/shared-country.js langNow_ reads them first) */
      /* THE WHOLE SITE IN A CHECK'S PAGE: the files loaded on demand (js/shell.js lazyJs_) asked for once it has loaded, unless `lazy: false` (tools/checks/first-bytes.js, lazy-files.js) */
      if (o.lazy !== false) w.addEventListener('load', () => { if (typeof w.lazyJs_ === 'function') w.lazyJs_(); });
      /* A PHONE WITH NO 2-D CANVAS (path-walk seed 665498, 29 Dec): jsdom has no canvas and reports every getContext as a page error; the site
         is held to treat a canvas it cannot draw on as a phone without one (getContext gives null), so a check's page says exactly that */
      w.HTMLCanvasElement.prototype.getContext = function () { return null; };
      w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = function () {};
      ['IntersectionObserver', 'ResizeObserver'].forEach(n => { if (!w[n]) w[n] = class { observe() {} unobserve() {} disconnect() {} }; });
      Object.defineProperty(w, 'innerWidth', { configurable: true, value: o.desk ? 1280 : 390 }); Object.defineProperty(w, 'innerHeight', { configurable: true, value: o.desk ? 800 : 844 });
      /* LEAVING A BOX FIRES change, as a phone does when its value changed while it held the focus. */
      w.document.addEventListener('focusin', e => { if (e.target && 'value' in e.target) e.target._sbWas = e.target.value; }, true);
      w.document.addEventListener('focusout', e => { const t = e.target; if (t && 'value' in t && t.value !== t._sbWas) { t._sbWas = t.value;
        t.dispatchEvent(new w.Event('change', { bubbles: true })); } }, true);
      /* A CLOSED PAGE HEARS NO ANSWER (CI, 9 Dec: instant's page closed while the library index was still coming; its answer then painted into
         the closed window, "location is not defined", and the whole page process died): an answer that lands after close() is never delivered. */
      /* NOR ASKS ANYTHING, NOR RUNS A LATE TIMER (CI, 9 Dec: a timer set before close() asked a fetch after it, and the closed window had no
         location): after close() a new ask never settles and a timer's callback does nothing. */
      ['setTimeout', 'setInterval', 'requestAnimationFrame', 'queueMicrotask'].forEach(n => { const f = w[n]; if (typeof f !== 'function') return;
        w[n] = function (cb, ...a) { return f.call(w, typeof cb === 'function' ? function (...b) { if (!net.closed) return cb.apply(this, b); } : cb, ...a); }; });
      w.fetch = (u, op) => { if (net.closed) return new Promise(() => {}); const p = fetch1(u, op); return p.then(r => (net.closed ? new Promise(() => {}) : r), e => (net.closed ? new Promise(() => {}) : Promise.reject(e))); };
      const fetch1 = (u, op) => { const url = new URL(String(u && u.url || u), w.location.href).href; net.n++;
        if (o.seen) o.seen.push({ url }); /* `seen`: every address the page asks, in order (tools/checks/first-bytes.js) */
        /* the answer as the page's own objects (its JSON.parse), so `instanceof` inside the page holds */
        const fin = r => { const t = r.text(); t.then(() => net.n--, () => net.n--); return { ok: r.ok, status: r.status, headers: r.headers, text: () => t, json: () => t.then(x => w.JSON.parse(x)) }; };
        /* `stall`: the backend never answers (a slow phone line), to prove what is drawn before it does. */
        if (o.stall && require('./patterns.js').APPS_SCRIPT_HOST.test(url)) return new Promise(() => {});
        if (require('./patterns.js').APPS_SCRIPT_HOST.test(url)) { let a = null;
          let q = {}; try { q = JSON.parse((op && op.body) || '{}'); } catch (e) { q = {}; }
          if (o.answer) try { a = o.answer(q, url); } catch (e) { a = null; }
          if (!a && !o.payload) a = fixtureAnswer(q, user);
          /* `fail`: this ask finds no network (it rejects, as fetch does offline); `delay`: its answer comes this many ms late (a cold backend). */
          if (o.fail && o.fail(q, url)) { net.n--; return Promise.reject(new w.TypeError('Failed to fetch')); }
          /* `hold`: a promise the answer waits for (the test releases it when the page has reached a state), so an order of events is set, never a timer. */
          const held = o.hold ? o.hold(q, url) : null;
          if (held) return Promise.resolve(held).then(() => fin(new Response(a ? JSON.stringify(a) : body, { status: 200, headers: { 'content-type': 'application/json' } })));
          const late = o.delay ? +o.delay(q, url) || 0 : 0;
          if (late) return new Promise(r => setTimeout(r, late)).then(() => fin(new Response(a ? JSON.stringify(a) : body, { status: 200, headers: { 'content-type': 'application/json' } })));
          return Promise.resolve(fin(new Response(a ? JSON.stringify(a) : body, { status: 200, headers: { 'content-type': 'application/json' } }))); }
        return fetch(url, op && { method: op.method, body: op.body }).then(fin, e => { net.n--; if (process.env.SB_TRACE) require('fs').appendFileSync(process.env.SB_TRACE, 'FETCHFAIL\t' + require('path').basename(process.argv[1]) + ' ' + (process.argv[2] || '') + '\t' + url + '\t' + String(e && (e.cause && e.cause.code || e.message)) + '\n'); throw e; }); };
    },
  });
  const pg = page(dom, net); pg.errors = errors;
  const unplanted = () => { const m = PP ? PP.missed() : []; return m.length ? new Error(require('./plant-strict.js').MARK + ': ' + JSON.stringify(m[0].slice(0, 120)) + ' is in none of the site\'s scripts (the bundle drops comments and indents)') : null; };
  dom.window.addEventListener('error', e => errors.push(String((e && e.message) || 'page error')));
  try {
    if (o.ready !== false) await pg.waitForFunction(o.ready || (() => typeof DATA !== 'undefined' && DATA && (DATA.tutors || []).length), null, { timeout: o.timeout || 90000 });
    /* AND THE LATE FILES IN (25 Nov): opened is settled: no request left, and no repaint still due. */
    if (o.ready !== false) {
      await pg.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {});
      await pg.waitForFunction(() => typeof WRITING_PAINT === 'undefined' || !WRITING_PAINT, null, { timeout: 30000 }).catch(() => {});
    }
    /* ready, nothing in flight, no repaint due: a breath for a timer the paint set, not a second and a half (138 pages a run) */
    await pg.waitForTimeout(o.settle == null ? 250 : o.settle);
    const no = unplanted(); if (no) throw no;
    return pg;
  } catch (e) { await pg.close(); throw e; }
}

/* A TAP AS A FINGER MAKES IT: the visible words, then a breath; a door with no such step is no failure. */
async function tap(pg, t) {
  try { await pg.getByText(t, { exact: true }).locator('visible=true').first().click({ timeout: 4000 }); await pg.waitForTimeout(1500); } catch (e) { /* no such step */ }
}

/* A DOOR'S CARDS, OPENED AGAIN IF A TAP WAS MISSED (22 Nov: under load a phone-sized page misses taps): `look()` is tried up to 1 + tries
   times, until ok(result); the last result is returned whatever it is. */
async function retry(look, ok, tries) {
  let r;
  for (let i = 0; i <= (tries == null ? 2 : tries); i++) { r = await look(i); if (ok(r)) return r; }
  return r;
}

/* N AT ONCE: `todo` worked through by n workers (three: more and a phone-sized page under load misses its taps). */
async function pool(todo, n, fn) {
  const left = todo.slice(), out = [];
  await Promise.all(Array.from({ length: n || 3 }, async () => { while (left.length) { const x = left.shift(); out.push(await fn(x)); } }));
  return out;
}

const share = () => { shared = true; };
async function closeAll() { if (srv) { srv.close(); srv = null; } }
/* A CHECK'S LAST LINE: alone, it closes what it opened; in the build, the build does. */
const done = () => (shared ? Promise.resolve() : closeAll());

/* SETTLED, NOT WAITED FOR (CI's three minutes: a fixed second and a half after every tap, in every check, was most of the run): nothing in
   flight, no slice of the library still coming, and the screen the same for `quiet` ms; up to `timeout`. A check waits for the page, not a clock. */
async function settled(pg, o) {
  const quiet = (o && o.quiet) || 300, until = performance.now() + ((o && o.timeout) || 15000); let was = null, since = performance.now(), seen = null, what = '';
  while (performance.now() < until) {
    const now = await pg.evaluate(() => [document.body ? document.body.innerHTML.length + ':' + (document.querySelector('#s-stuff') || document.body).textContent.length : '',
      typeof LEARN === 'object' && LEARN.slices ? Object.values(LEARN.slices).some(s => s && s.coming) : false].join('|'));
    const busy = pg.pending() > 0 || /\|true$/.test(now);
    if (now !== was && was !== null) { const h = await pg.evaluate(() => (document.body ? document.body.innerHTML : '')); if (seen != null && h !== seen) { let a = 0, z = 0; while (a < h.length && h[a] === seen[a]) a++; while (z < h.length - a && z < seen.length - a && h[h.length - 1 - z] === seen[seen.length - 1 - z]) z++; what = '"' + seen.slice(a, seen.length - z) + '" became "' + h.slice(a, h.length - z) + '"'; /* just what differs */ } seen = h; }
    if (busy || now !== was) { was = now; since = performance.now(); } else if (performance.now() - since >= quiet) return true;
    await wait(50);
  }
  /* NEVER SETTLED IS A FAILURE, SAID (9 Dec: a walk went on and compared a half-loaded screen when this returned quietly), with what changed last
     (31 Dec: pt-no-english once never settled on the runner, "the screen kept changing", and nothing said what) */
  throw new Error('the page never settled in ' + ((o && o.timeout) || 15000) + ' ms (' + (pg.pending() ? pg.pending() + ' request(s) in flight' : 'the screen kept changing' + (what ? ', last: ' + what.replace(/\s+/g, ' ') : '')) + ')');
}
/* A CHECK'S PAGES SIDE BY SIDE (CI's three minutes: a check opened its page, then each planted page, one after another): `pages(file,
   inputs)` runs `node file --page` once per input, two at a time, each given its input on stdin, and answers each one's stdout read as JSON
   (or { error }), in the inputs' order. Kept per file and input, so a check's run and its breaks open each page once. */
const PAGES_ = new Map();
function pages(file, inputs, wide, ms) { /* ms: each page's own time box (a planted page that never settles is killed then, and said as an error) */
  const key = file + '\n' + JSON.stringify(inputs);
  if (PAGES_.has(key)) return PAGES_.get(key);
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--pages', file, String(wide || 2), String(ms || '')], { input: JSON.stringify(inputs), encoding: 'utf8', timeout: 400000, maxBuffer: 1 << 27 });
  let out; try { out = JSON.parse(r.stdout); } catch (e) { out = inputs.map(() => ({ error: 'the pages did not open: ' + String(r.stderr || r.stdout).slice(0, 300) })); }
  PAGES_.set(key, out); return out;
}
if (require.main === module && process.argv[2] === '--pages') {
  const { spawn } = require('child_process'), file = process.argv[3], wide = +process.argv[4] || 2, ms = +process.argv[5] || 200000; let s = '';
  process.stdin.on('data', c => { s += c; }).on('end', () => { const inputs = JSON.parse(s), out = new Array(inputs.length); let next = 0;
    const one = () => { if (next >= inputs.length) return Promise.resolve(); const i = next++;
      return takeSeat().then(free => new Promise(res => { const c = spawn(process.execPath, [file, '--page'], { env: Object.assign({}, process.env, { FAMILY_PAGE_SEAT: '1' }) }); let o = '', e = '';
        c.stdout.on('data', d => { o += d; }); c.stderr.on('data', d => { e += d; }); const kill = setTimeout(() => c.kill(), ms);
        c.on('close', () => { clearTimeout(kill); free(); try { out[i] = JSON.parse(o); } catch (x) { out[i] = { error: String(e || o).slice(0, 300) }; } res(); });
        c.stdin.end(JSON.stringify(inputs[i])); })).then(one); };
    Promise.all(Array.from({ length: wide }, one)).then(() => process.stdout.write(JSON.stringify(out), () => process.exit(0))); }); /* exit once written: a pipe takes a large write in parts, and an exit at once cut it short */
}
/* SIGNING IN THROUGH THE PERSON › SIGN IN ITEM (owner, 9 Dec: no sign-in screen): a person's value of the first split (js/shell.js kindSay_) tapped (when the item is not in view), then
   "handle PIN" typed into its one pill and sent with Enter. `home` then goes back to the Finder's home (the path cleared). */
async function signInItem(pg, handle, pin, o = {}) {
  /* the Sign in card through Person's steps (owner, 15 Dec: no Sign in exception; tools/lib/own-card.js SIGN_STEP), each step waited for */
  const { SIGN_STEP, STEPS } = require('./own-card.js');
  if (!(await pg.evaluate(() => !!document.querySelector('#s-stuff [data-sign]')))) {
    await pg.waitForFunction(() => typeof kindSay_ === 'function' && typeof DATA !== 'undefined', null, { timeout: 60000 }).catch(() => {});
    await pg.evaluate(() => { location.hash = 'type=' + encodeURIComponent(kindSay_({ kind: Object.keys(KINDS_()).find(kindSignsIn_) || 'person' })); addrRead_(); paint(); });
    await settled(pg).catch(() => {});
    for (let i = 0; i < STEPS; i++) { const r = await pg.evaluate(SIGN_STEP); if (r === 'there' || !/^chose /.test(r)) break; await settled(pg).catch(() => {}); } }
  const ok = await pg.evaluate(t => { const b = document.querySelector('#s-stuff [data-sign]'); if (!b) return false; b.value = t; b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return true; }, handle + ' ' + pin);
  if (ok && o.home) { await pg.waitForFunction(() => !!USER, null, { timeout: 60000 }).catch(() => {}); await pg.evaluate(() => { if (USER) pathGo_({ t: 'clear' }); }); }
  return ok;
}
/* ONE'S OWN CARD THROUGH PERSON'S STEPS (owner, 14 Dec: no own-card exception; tools/lib/own-card.js): Person opened, then each step's
   choice that keeps one's own card, until its Sign out is in view. '' when there, else why not. */
async function ownCard(pg) {
  const { OWN_STEP, STEPS } = require('./own-card.js');
  await pg.evaluate(() => { location.hash = 'type=' + encodeURIComponent(kindSay_({ kind: Object.keys(KINDS_()).find(kindSignsIn_) || 'person' })); addrRead_(); paint(); });
  await settled(pg).catch(() => {}); let r = '';
  for (let i = 0; i < STEPS; i++) { r = await pg.evaluate(OWN_STEP); if (r === 'there') return ''; if (!/^chose /.test(r)) return r; await settled(pg).catch(() => {}); }
  return 'not there after ' + STEPS + ' steps (' + r + ')';
}
module.exports = { takeSeat, serverMarks, server, serverJs, wordsFrom, NOW, ownCard, signInItem, shaped, REACH, open, tap, retry, pool, browser, serve, share, done, closeAll, settled, pages, USERS, PAYLOAD, fixtureAnswer }; /* fixtureAnswer: the stand-in backend, for a real browser too (tools/sweep.js: a library record asks its words as live does) */
