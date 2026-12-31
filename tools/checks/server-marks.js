/* @family. — tools/checks/server-marks.js MARKING HAPPENS IN ONE PLACE, ON THE SERVER (owner, 24 Dec, data/settings/owner.json: "the phone
   sends the answer and gets back the mark, so no card needs its answer on the phone and every card's words load the same way"). Fails when:
   - the phone marks: a site file other than the marker's own (js/shared-mark-one.js, js/mark-levels.js, js/shared-marking.js, js/mark-draw.js,
     and js/shared-print.js, the emailed sheet the backend marks) calls the marker, or js/learn.js no longer asks the `mark` door;
   - the backend no longer runs the one mark: backend/files.json does not copy the marker in, the `mark` door, the `get` door's keyless words
     (marksPublicTasks_) or an attempt's server verdict (marksVerdicts_) is unwired;
   - an answer field reaches the phone: in the `get` door's reply (the backend in its vm, made-up words holding every field that answers), in
     the `mark` door's reply (anything but ok, got, of), or in a served file a phone loads (data/q/**, data/gen/<set>.json; a set's keys are
     data/gen/keys, read by the backend alone);
   - the server's marks and the one mark run apart differ, over every question this machine holds with its key (every generated question,
     the held words where this machine has them): the backend's `mark` door in its vm against js/shared-mark-one.js markOne_ in its own;
   - an attempt saved keeps the phone's verdict, not the server's.
   Planted: the phone marking again, the door's words with their key, the server marking without the row's marks, a served file with a key, the
   attempt's verdict the phone's. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');
const VM = require('../lib/backend-vm.js'), P = require('../lib/public-words.js');
const MARKER = ['js/shared-mark-one.js', 'js/mark-levels.js', 'js/mark-words.js', 'js/shared-marking.js', 'js/mark-draw.js', 'js/shared-print.js'];
const CALLS = /\b(?:markOne_|markAnswer_|markCriteria_|markDrawn_|markCheck_)\(/;
const quiet = { log() {}, warn() {}, error() {} };
/* THE BACKEND IN ITS VM, its library read from `words` (id -> fields) and its site files from the disk; `src` a planted file. */
function backend(words, src) {
  const c = VM.load({ console: quiet, src });
  c.WORDS_ = ids => { const t = {}; ids.forEach(id => { if (words[id]) t[id] = words[id]; }); return { tasks: t, missing: ids.filter(id => !words[id]) }; };
  c.SITE_FILE_ = f => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return null; } };
  c.$('libContent_ = ids => WORDS_(ids); libReady_ = () => true; jsonOut = o => ({ getContent: () => JSON.stringify(o) });'
    + 'fetchSiteThenRaw_ = (f, take) => { const t = SITE_FILE_(f); return { got: t == null ? null : take(t), url: f, said: [] }; }; genKeysOf_ = p => { const t = SITE_FILE_("data/gen/keys/" + p + ".json"); return t == null ? {} : JSON.parse(t); };');
  return c;
}
/* THE ONE MARK RUN APART: the marker's files in their own vm, with the marking data as the backend builds it (settings markRows, word-freq). */
function apart(read) {
  const box = { module: undefined, WORDS_FILE: {} };
  vm.runInNewContext(['js/shared-lost.js', 'js/shared-marking.js', 'js/mark-levels.js', 'js/mark-words.js', 'js/mark-draw.js', 'js/shared-mark-one.js'].map(read).join('\n') + '\nthis.one = markOne_;', box);
  const D = { rows: require('../lib/marking-rows.js')(read), freq: new Map(JSON.parse(read('data/word-freq.json')).words.map((w, i) => [w, i])) };
  return (x, g, A) => box.one(x, g, 'sent', A, D);
}
/* THE ONE MARK RUN APART, BESIDE (CI, 30 Dec: a shard past its limit; never a bigger limit): the marker's own vm, as apart() makes it, in a
   worker thread started before the server marks, every answer marked there; `at(i)` waits (Atomics, the rule stays synchronous) until the
   worker has written them all, then reads the i-th. The answers and marks are exactly apart()'s, only marked at the same time. */
function beside(all, A) {
  const { Worker } = require('worker_threads'), os = require('os'), file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sm-')), 'apart.json'), flag = new Int32Array(new SharedArrayBuffer(4));
  new Worker("const { workerData: W } = require('worker_threads'), fs = require('fs'), path = require('path'); let r;"
    + "try { const one = require(W.me).apart(f => fs.readFileSync(path.join(W.root, f), 'utf8')); r = W.all.map(t => one(t.x, t.answer, W.A)); } catch (e) { r = { error: String(e && e.stack || e) }; }"
    + "fs.writeFileSync(W.file, JSON.stringify(r)); Atomics.store(W.flag, 0, 1); Atomics.notify(W.flag, 0);",
    { eval: true, workerData: { all: all.map(t => ({ x: t.x, answer: t.answer })), A, me: __filename, root: ROOT, file, flag } }).unref();
  let got = null;
  return i => { if (!got) { while (Atomics.load(flag, 0) === 0) Atomics.wait(flag, 0, 0, 1000); got = JSON.parse(fs.readFileSync(file, 'utf8')); fs.rmSync(path.dirname(file), { recursive: true, force: true });
      if (got.error) throw new Error('server-marks: the mark run apart failed: ' + got.error); } return got[i]; };
}
const json = f => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')); } catch (e) { return null; } };
function faults(read, tracked, plant) {
  const out = [], p = plant && plant.p, R = f => (plant && plant.files && plant.files[f] != null ? plant.files[f] : read(f));
  /* THE PHONE NEVER MARKS */
  tracked.filter(f => /^js\/[\w-]+\.js$/.test(f) && MARKER.indexOf(f) === -1).forEach(f => {
    if (CALLS.test(require('../lib/gen.js').bare(R(f), { comments: 'js' }))) out.push(f + ' marks an answer itself (the server marks: backend/post-marks.gs)'); });
  /* THE BACKEND RUNS THE ONE MARK */
  /* NO ANSWER FIELD IN A DOOR'S REPLY: made-up words holding every field that answers, asked as a guest's phone asks */
  const ANS = P.answerFields(), made = { html: '<p>What is 2 + 3?</p>', diagram: '<svg></svg>' }; ANS.forEach(f => { made[f] = f === 'answer' ? '5' : f === 'accept' ? 'five' : 'Made-up ' + f; });
  let c; try { c = backend({ 'q:MADE-1': made, 'q:MADE-2': Object.assign({}, made, { answer: '\ue001' }), 'q:MADE-3': { html: '<p>What is 2 + 3?</p>', answer: '5', accept: 'five' } }, p === 'a lost key marked' ? { '../js/shared-mark-one.js': read('js/shared-mark-one.js').replace('|| markKeyLost_(x, A)) return { ok: null };', ') return { ok: null }; if (markKeyLost_(x, A)) return { ok: false };') } : p === 'no generated scheme' ? { 'post-marks.gs': read('backend/post-marks.gs').replace('if (x) out[b] = x;', '') } : p === 'key in the reply' ? { 'post-marks.gs': read('backend/post-marks.gs').replace("b ? markSchemeWords_(x, A) : markPublic_(x, A, judge)", 'x') } : null); } catch (e) { return out.concat(['the backend does not load: ' + e.message]); }
  /* the backend as Apps Script runs it (backend/files.json) holds the whole marker: typed, written, drawn, and the one mark */
  ['markOne_', 'markAnswer_', 'markWordsMark_', 'markDrawnSound_'].forEach(n => { let t; try { t = c.$('typeof ' + n); } catch (e) { t = 'none'; } if (t !== 'function') out.push('the backend does not run ' + n + ' (backend/files.json no longer copies its file in)'); });
  let got; try { got = JSON.parse(c.$("postTask_({ door: 'get', activity: 'question', ids: ['q:MADE-1', 'q:MADE-1|Mark scheme', 'q:MADE-2'], device: 'check' }).getContent()")); } catch (e) { got = { error: e.message }; }
  if (!got || !got.tasks || !got.tasks['q:MADE-1']) out.push("the `get` door did not answer a guest's question: " + JSON.stringify(got).slice(0, 160));
  else { P.answersIn({ q: got.tasks['q:MADE-1'], lost: got.tasks['q:MADE-2'] }, ANS, 'get').forEach(x => out.push('the `get` door sends a field that answers: ' + x));
    if (!got.tasks['q:MADE-1'].html) out.push("the `get` door sends a question without its words");
    if (!(got.tasks['q:MADE-1'].asks || {}).keypad) out.push("the `get` door does not say a number key's keypad (asks)");
    if (!(got.tasks['q:MADE-2'].asks || {}).unmarked) out.push('the `get` door does not say a lost key can not be marked (asks)');
    if ((got.tasks['q:MADE-1|Mark scheme'] || {}).answer !== '5') out.push("a mark scheme card no longer gets its scheme (asked by its own id)"); }
  /* A GENERATED QUESTION'S MARK SCHEME comes from the server with its key (data/gen/keys), asked by its id and its paper */
  { const kd = path.join(ROOT, 'data/gen/keys'), f = fs.existsSync(kd) ? fs.readdirSync(kd).find(n => /\.json$/.test(n)) : '', pid = f ? f.replace(/\.json$/, '') : '';
    const K = pid ? JSON.parse(fs.readFileSync(path.join(kd, f), 'utf8')) : {}, q = Object.keys(K).find(id => K[id] && K[id].answer), sid = q ? 'q:' + q + '|Mark scheme' : '';
    let gs; try { gs = sid ? JSON.parse(c.$('postTask_(' + JSON.stringify({ door: 'get', activity: 'question', ids: [sid], papers: { [sid]: pid }, device: 'check' }) + ').getContent()')) : null; } catch (e) { gs = { error: e.message }; }
    if (sid && !((gs && gs.tasks && gs.tasks[sid]) || {}).answer) out.push("a generated question's mark scheme does not come from the server (" + sid + '): ' + JSON.stringify(gs).slice(0, 160)); }
  /* A KEY NO CODE CAN MARK (its words lost: a glyph no font draws) is never said wrong: can not be marked yet */
  { let lk; try { lk = JSON.parse(c.$("postTask_({ door: 'mark', what: 'question', tasks: [{ id: 'q:MADE-2', answer: 'zzqx 987654321', verdict: 'sent', row: { marks: '1' } }], device: 'check' }).getContent()")); } catch (e) { lk = { error: e.message }; }
    const L = ((lk && lk.marks && lk.marks['q:MADE-2']) || {})['sent\u0001zzqx 987654321'];
    if (!L || L.ok != null || L.got != null) out.push('a key no code can mark is marked (not "can not be marked yet"): ' + JSON.stringify(lk).slice(0, 160)); }
  let mk; try { mk = JSON.parse(c.$("postTask_({ door: 'mark', what: 'question', tasks: [{ id: 'q:MADE-3', answer: '5', verdict: 'sent', row: { marks: '2' } }, { id: 'q:MADE-3', answer: '6', row: { marks: '2', answer: 'six', accept: '6' } }], device: 'check' }).getContent()")); } catch (e) { mk = { error: e.message }; }
  const M = (mk && mk.marks && mk.marks['q:MADE-3']) || {};
  if (!M['sent\u00015'] || M['sent\u00015'].ok !== true || M['sent\u00015'].got !== 2 || !M['sent\u00016'] || M['sent\u00016'].ok !== false) out.push('the `mark` door does not mark a right and a wrong answer (or trusts a key the phone sends): ' + JSON.stringify(mk).slice(0, 200));
  Object.keys(M).forEach(k => Object.keys(M[k] || {}).forEach(f => { if (['ok', 'got', 'of'].indexOf(f) === -1) out.push('the `mark` door sends more than the mark: ' + f); }));
  /* AN ATTEMPT'S VERDICT IS THE SERVER'S */
  /* sent as a signed-in child sends an attempt (answersLocked_, every answer's way in), the entries as the lock would write them */
  let v; try { c.$("findPerson = () => ({ person_id: 'p' }); withWriteLock_ = () => null;"); v = JSON.parse(JSON.stringify(c.$("(B => { answersLocked_(B, 'none', () => ({})); return B.items; })({ personId: 'p', items: [{ id: 's1', key: 'q:MADE-3', answer: '5', verdict: 'wrong', row: { marks: '1' } }, { id: 's2', key: 'q:MADE-3', answer: '7', verdict: 'right' }, { id: 's3', key: 'habit:x', answer: 'done', verdict: 'right' }] })"))); } catch (e) { v = [String(e.message)]; }
  if (p === 'the phone\'s verdict') v = [{ verdict: 'wrong' }, { verdict: 'right' }, { verdict: 'right' }];
  if (!(v[0] && v[0].verdict === 'right' && v[1] && v[1].verdict === 'wrong' && v[2] && v[2].verdict === 'right' && !('row' in v[0]))) out.push("an attempt saved keeps the phone's verdict, not the server's: " + JSON.stringify(v).slice(0, 160));
  /* NO KEY IN A SERVED FILE A PHONE LOADS: data/q/** and each generated set's words (its keys are data/gen/keys, the backend's) */
  const served = [];
  (function walk(d) { if (!fs.existsSync(path.join(ROOT, d))) return; fs.readdirSync(path.join(ROOT, d)).forEach(n => { const f = d + '/' + n; if (fs.statSync(path.join(ROOT, f)).isDirectory()) { if (f !== 'data/gen/keys') walk(f); } else if (/\.json$/.test(n)) served.push(f); }); })('data/q');
  if (fs.existsSync(path.join(ROOT, 'data/gen'))) fs.readdirSync(path.join(ROOT, 'data/gen')).filter(n => /\.json$/.test(n)).forEach(n => served.push('data/gen/' + n));
  const texts = served.map(f => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]).concat(p === 'a key served' ? [['data/gen/made-up.json', '{"Q-1":{"html":"<p>2+3</p>","accept":"5"}}']] : []);
  const keyRe = new RegExp('"(?:' + [...ANS].join('|') + ')":');
  texts.forEach(([f, t]) => { if (!keyRe.test(t)) return; let j; try { j = JSON.parse(t); } catch (e) { return; } P.answersIn(j, ANS, f).slice(0, 2).forEach(x => out.push('a served file holds a field that answers: ' + x)); });
  /* THE SERVER'S MARKS ARE THE ONE MARK'S, OVER EVERY QUESTION HELD WITH ITS KEY */
  /* (a planted run shows its own break caught: only the break planted in this comparison runs it, so the other plants do not mark
     thousands of answers each for nothing; the whole is compared once, unplanted) */
  if (plant && p !== 'marked without the row') return out;
  const qs = JSON.parse(read('data/questions.json')), rows = {}; (Array.isArray(qs) ? qs : qs.rows || []).forEach(r => { if (r && r.kind === 'question') rows[r.row_id] = r; });
  const gen = require('../lib/site-data.js').genWords(), held = (!require('../lib/lib-full.js').ABSENT && json('data-private/questions.json')) || {}, words = {}, asked = [];
  Object.keys(held).forEach(id => { if (rows[id]) words['q:' + id] = held[id]; });
  Object.keys(gen).concat(Object.keys(held)).forEach(id => { const r = rows[id], w = gen[id] || held[id]; if (!r || !w || (w.answer == null && w.accept == null) || w.draw_answer) return;
    const key = String(w.accept || '').split('|').map(a => a.trim()).find(a => a && !/^rule:/i.test(a)) || String(w.answer).replace(/<[^>]*>/g, ' ').trim();
    const row = {}; Object.keys(r).forEach(f => { if (r[f] == null || typeof r[f] !== 'object') row[f] = r[f]; });
    [key, 'zzqx 987654321'].forEach(g => asked.push({ id: 'q:' + id, answer: g, verdict: 'sent', row, x: Object.assign({}, row, w) })); });
  if (asked.length < 1000) out.push('too few questions held with their keys to compare (' + asked.length + ')');
  let s; try { s = backend(words, p === 'marked without the row' ? { 'post-marks.gs': read('backend/post-marks.gs').replace('Object.assign(marksRowOf_(t.row, A), c)', 'Object.assign({}, c)') } : null); } catch (e) { return out.concat(['the backend does not load: ' + e.message]); }
  const A = s.$("JSON.parse(JSON.stringify(marksDefOf_('q:x')))"); let differ = 0; const eg = [], srv = [];
  const all = plant ? asked.slice(0, 2000) : asked; /* a planted run compares a part: the whole is compared once, unplanted */
  const one = beside(all, A);   /* the one mark run apart, in its own thread while the server marks here (the rule's wall is the longer, not the sum) */
  const per = s.$('LIB_PER_CALL'); for (let i = 0; i < all.length; i += per) { const part = all.slice(i, i + per); s.ASK_ = part.map(t => ({ id: t.id, answer: t.answer, verdict: t.verdict, row: t.row }));
    const m = JSON.parse(s.$('postMarkTasks_({ tasks: ASK_, device: "check" }).getContent()').replace(/^/, '')) || {};
    part.forEach(t => srv.push(((m.marks || {})[t.id] || {})['sent\u0001' + t.answer])); }
  /* then, the server's all in, each against the one mark's (waiting here, not in the loop, so the two mark at once) */
  all.forEach((t, i) => { const a = srv[i], b = one(i);
    if (JSON.stringify(a || null) !== JSON.stringify(b)) { differ++; if (eg.length < 3) eg.push(t.id + ' ' + JSON.stringify(t.answer).slice(0, 30) + ': server ' + JSON.stringify(a) + ', apart ' + JSON.stringify(b)); } });
  if (differ) out.push(differ + ' of ' + all.length + " answers marked differently by the server and the one mark run apart, e.g. " + eg.join('; '));
  if (!plant) console.log('server-marks: ' + asked.length + ' answers (' + Object.keys(gen).length + ' generated, ' + Object.keys(words).length + ' held) marked alike on the server and apart; ' + served.length + ' served files hold no key');
  return out;
}
module.exports = { apart, fail: 'the phone may mark, or a key may reach it', pass: 'marked in one place, on the server; no key reaches the phone',
  run: (read, tracked, plant) => faults(read, tracked, plant),
  breaks: [{ what: 'the phone marking again', files: { 'js/shell.js': 'const ok = markAnswer_(x, given, "sent", A, D);' } },
    { what: "the door's words with their key", p: 'key in the reply' }, { what: "the server marking without the row's marks", p: 'marked without the row' },
    { what: 'a served file with a key', p: 'a key served' }, { what: "the attempt's verdict the phone's", p: "the phone's verdict" },
    { what: "a generated question's scheme not read from its set", p: 'no generated scheme' }, { what: 'a key no code can mark said wrong', p: 'a lost key marked' }] };
if (require.main === module) { const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), tracked = require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(Boolean);
  const f = faults(read, tracked, null); f.forEach(x => console.error('server-marks: ' + x)); console.log('server-marks: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
