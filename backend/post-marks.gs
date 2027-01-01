/* post-marks.gs: MARKING HAPPENS IN ONE PLACE, ON THE SERVER (owner, 24 Dec, data/settings/owner.json). The phone sends what was answered and
   gets back the mark; no question's key ever leaves here. The mark itself is js/shared-mark-one.js markOne_ (copied in at deploy by
   backend/files.json, the same file the site serves, so there is one marker). Three places use it:
   - the `mark` door (postTask_): { door: 'mark', what: 'question', tasks: [{ id, answer, verdict, row }] } → { marks: { id: { ok, got, of } } },
     anyone as the `get` door, nothing stored;
   - an attempt saved (postSubmitAnswer_): each question's verdict is this marker's, never the phone's;
   - the `get` door's answer back (libTasksEntry_): a question's words with every answering detail out (markPublic_), a mark scheme's only its own.
   tools/checks/server-marks.js. because: owner */

/* THE ANSWER DEFINITION OF A LIBRARY ID'S KIND (kinds.json question `answer`), or null where its kind answers nothing. */
function marksDefOf_(id) {
  const pre = S(id).split(':')[0], f = Object.keys(LIB_FILES).map(k => LIB_FILES[k]).find(d => d.prefix === pre);
  const K = (typeof TASK_KINDS === 'object' && TASK_KINDS.kinds) || {};
  return f && K[f.kind] && K[f.kind].answer ? K[f.kind].answer : null;
}
/* THE ROW THE PHONE KNOWS (its public details: marks, answer type, paper side), never a detail that answers: those are the server's own. */
function marksRowOf_(row, A) {
  const o = {}, drop = markKeyParts_(A);
  if (row && typeof row === 'object') Object.keys(row).forEach(f => { const v = row[f]; if (drop.indexOf(f) === -1 && /^[a-z_]{1,40}$/.test(f) && (v == null || typeof v !== 'object')) o[f] = v; });
  return o;
}
/* a stored verdict as marked again (js/shared-mark-one.js markVerdict_) */
function marksVerdictOf_(v) { return markVerdict_(v); }
/* EACH ASKED ANSWER MARKED, by id, verdict and answer: `tasks` [{ id, answer, verdict, row }]; the words and the key read once for all of them (libContent_). */
/* `pend`, if given, gets each id the library copy does not hold yet (a question changed by a deploy, before the copy reaches it): asked again
   by the phone a little later, never said unmarkable (owner, 25 Dec). */
function marksOf_(tasks, pend) {
  const want = [];
  tasks.forEach(t => { const id = S(t && t.id); if (marksDefOf_(id) && want.indexOf(id) === -1) want.push(id); });
  if (!want.length) return {};
  /* A GENERATED QUESTION (its row id Q-GEN-, made by the site's build: tools/machine-cards.js) is never looked for in the books (live walk,
     31 Dec: a guest's 6-mark answer waited 13-16 s, 12 s of it a whole id column read fresh for an id no book holds). tools/checks/gen-scheme-first.js */
  const lib = want.filter(id => id.slice(id.indexOf(':') + 1).indexOf(MARKS_GEN_ROW_) !== 0);
  const got = lib.length ? libContent_(lib).tasks || {} : {}, D = sheetMarkData_(), out = {};
  /* A GENERATED QUESTION IS NOT IN THE LIBRARY (made from its template at each build): its words and key from its set's files on the site */
  const gen = {}; tasks.forEach(t => { const id = S(t && t.id), pid = S(t && t.row && t.row[colName_('paperId')]); if (!got[id] && pid && marksDefOf_(id)) (gen[pid] = gen[pid] || []).push(id); });
  /* (the phone sent each question's words in its row: its keys alone mark it, no read of the site; live 1 Jan, the site's read timed out) */
  const sentWords = id => tasks.some(t => S(t && t.id) === id && t.row && S(t.row.html));
  Object.keys(gen).forEach(pid => { if (!gen[pid].every(sentWords)) return; const K = genKeysOf_(pid); const drawnF = id => ((marksDefOf_(id) || {}).form || {}).drawn, kOf = id => K[id.slice(id.indexOf(':') + 1)];
    if (gen[pid].every(id => kOf(id) && !(drawnF(id) && kOf(id)[drawnF(id)]))) {   /* (a drawn answer's marking needs its set's figure, never in a row: read) */ gen[pid].forEach(id => { got[id] = Object.assign({}, K[id.slice(id.indexOf(':') + 1)]); }); delete gen[pid]; } });
  Object.keys(gen).forEach(pid => { let set = marksGenSet_(pid); if (gen[pid].some(id => !set[id.slice(id.indexOf(':') + 1)])) set = marksGenSet_(pid, true); /* a question newer than the kept set: read afresh */ gen[pid].forEach(id => { const r = set[id.slice(id.indexOf(':') + 1)]; if (r) got[id] = r; }); });
  if (pend) want.forEach(id => { if (!got[id] && pend.indexOf(id) === -1) pend.push(id); });
  tasks.forEach(t => { const id = S(t && t.id), A = marksDefOf_(id), c = got[id]; if (!A || !c) return;
    const x = Object.assign(marksRowOf_(t.row, A), c), given = S(t.answer), v = marksVerdictOf_(t.verdict), E = marksEarlierOf_(t.earlier);
    let m; try { m = markOne_(x, given, v, A, D, E); } catch (err) { m = { ok: null }; }
    out[id + '\u0001' + v + '\u0001' + given + (E ? '\u0001' + JSON.stringify(E) : '')] = m; });
  return out;
}
/* THE EARLIER PARTS' ANSWERS THE PHONE SENT (follow-through, owner 25 Dec): part letters to their first line, words only; null where none. */
function marksEarlierOf_(e) {
  if (!e || typeof e !== 'object' || Array.isArray(e)) return null; const o = {};
  Object.keys(e).forEach(k => { if (MARK_PART_LABEL_.test(k)) o[k] = S(e[k]).split('\n')[0]; });
  return Object.keys(o).length ? o : null;
}
/* A GENERATED SET'S WORDS WITH THEIR KEYS (tools/gen-questions.js: data/gen/<set>.json, what a phone loads, and its keys, kept by the backend alone, gen-keys.gs), from the site, kept a while (CacheService; a set too big to keep is read again). {} where the site has none. */
const MARKS_GEN_ROW_ = 'Q-GEN-'; /* a generated question's row id begins so (tools/gen: every data/gen set's ids) */
function marksGenSet_(pid, fresh) {
  const p = S(pid).replace(/[^A-Za-z0-9_.-]/g, ''); if (!p) return {};
  const cache = rowCache_(), k = 'mg1:' + p;
  if (!fresh) try { const hit = cache.get(k); if (hit) return JSON.parse(hit); } catch (err) { /* read again */ }
  const read = f => fetchSiteThenRaw_(f, t => { const j = JSON.parse(t); return j && typeof j === 'object' ? j : null; }).got || {};
  const words = read('data/gen/' + p + '.json'), keys = genKeysOf_(p), out = {};
  Object.keys(words).forEach(id => { out[id] = Object.assign({}, words[id], keys[id] || {}); });
  /* THE SITE NOT READ, THE KEYS HELD (live 1 Jan: every guest answer to a set not yet kept waited 40 s and was never marked: Apps Script's
     fetches of the site and of GitHub each timed out at ~9.5 s): the set's keys alone, the words being the row the phone sent (marksRowOf_);
     never kept, so the words are read once the site answers. tools/checks/gen-mark-keys.js */
  if (!Object.keys(words).length) { Object.keys(keys).forEach(id => { out[id] = Object.assign({}, keys[id]); }); return out; }
  /* NEVER KEEP A SET NOT YET READ WHOLE (live 25 Dec: a fetch that failed, or a deploy's new set not yet served, was kept empty for the settings' time, so its questions read "Can not be marked yet"): only a set with its keys is kept */
  if (Object.keys(out).length && Object.keys(keys).length) try { cache.put(k, JSON.stringify(out), MARKS_GEN_KEEP_S); } catch (err) { /* too big to keep: read again next time */ }
  return out;
}
/* KEPT THE CACHE'S LONGEST (26 Dec: reading a set from the site took Apps Script 20-35 s live, and a set kept 10 minutes was read again that
   often): a set's question ids carry their own hash, so a deploy's new question is not in the kept copy and is read afresh (marksGenTasks_). */
const MARKS_GEN_KEEP_S = CORE_.cacheS;
/* THE `mark` DOOR: anyone, a guest too (kinds.json `see.who: anyone`, as the `get` door reads questions); a dead token is signed out. Nothing stored. */
function postMarkTasks_(body) {
  const who = S(body.token) ? authWhoIs_(body.token) : null;
  if (S(body.token) && !who) return refuse_('err-sign-in-again', 'signed-out');
  const tasks = (Array.isArray(body.tasks) ? body.tasks : []).filter(t => t && marksDefOf_(t.id)).slice(0, LIB_PER_CALL);
  if (!tasks.length) return jsonOut({ error: text_('msg-no-answer') });
  if (!libReady_()) return jsonOut({ error: text_('msg-the-library-is-still-being-copied'), why: 'lib-not-ready' });
  const pending = [], m = marksOf_(tasks, pending), marks = {};
  tasks.forEach(t => { const E = marksEarlierOf_(t.earlier), a = marksVerdictOf_(t.verdict) + '\u0001' + S(t.answer) + (E ? '\u0001' + JSON.stringify(E) : ''), k = S(t.id) + '\u0001' + a; if (m[k]) (marks[S(t.id)] = marks[S(t.id)] || {})[a] = m[k]; });
  return jsonOut(Object.assign({ success: true, marks: marks }, pending.length ? { pending: pending } : {}));
}
/* AN ATTEMPT'S VERDICT IS THE SERVER'S: each question among the entries marked here, its verdict right, wrong, or sent (can not be marked
   yet); the phone's row is taken off every entry. The request's own entries are changed in place. */
function marksVerdicts_(es) {
  const qs = es.filter(it => it && marksDefOf_(it.key) && !/^(back|said|forgot)$/.test(S(it.verdict)));
  let m = {}; if (qs.length) try { m = marksOf_(qs.map(it => ({ id: S(it.key), answer: S(it.answer), row: it.row }))); } catch (err) { m = {}; }
  es.forEach(it => { if (!it || typeof it !== 'object') return; const q = qs.indexOf(it) !== -1; delete it.row; if (!q) return;
    const r = m[S(it.key) + '\u0001sent\u0001' + S(it.answer)]; if (r) it.verdict = r.ok === true ? 'right' : r.ok === false ? 'wrong' : 'sent'; });
  return es;
}
/* A MARK SCHEME IS ASKED BY ITS OWN ID (js/learn.js learnWire_: the question's, then `|` and the scheme's word, answer.side scheme): its words
   are read from the question's row; `schemeBase_` gives that row's id, or '' for any other id. */
function marksSchemeBase_(id) {
  const A = marksDefOf_(id), tail = A && A.side ? '|' + A.side.scheme : '';
  return tail && S(id).slice(-tail.length) === tail ? S(id).slice(0, -tail.length) : '';
}
/* THE IDS TO READ for those asked: a mark scheme's question in its place, each once. */
function marksBaseIds_(ids) { const out = []; ids.forEach(id => { const b = marksSchemeBase_(id) || id; if (out.indexOf(b) === -1) out.push(b); }); return out; }
/* THE `get` DOOR'S WORDS, by the ids asked: a question's without what answers it; a mark scheme's only the scheme's own. */
function marksPublicTasks_(ids, tasks, judge) { /* judge: the marker judges each key (the public-words fetch's `flags`; never a student's get: 31 Dec, 50 ids took up to 134 s) */
  const out = {}, D = judge ? sheetMarkData_() : null; /* the marking data made once a request, not twice a question (31 Dec: a 20,000-word map each time) */
  ids.forEach(id => { const b = marksSchemeBase_(id), A = marksDefOf_(id), x = (tasks || {})[b || id]; if (x == null) return;
    out[id] = !A ? x : b ? markSchemeWords_(x, A) : markPublic_(x, A, D); });
  return out;
}
/* A GENERATED QUESTION'S MARK SCHEME (data/gen: its words on the site, its key the backend's own, data/gen/keys): asked by its own id with its
   paper (`papers`, id -> paper id, the generated file it is in), read from that set; any other id as the Ledger gave it. */
function marksGenTasks_(ids, tasks, papers) {
  const out = Object.assign({}, tasks || {}), P = papers && typeof papers === 'object' ? papers : {};
  const sets = {}; /* each set read once a request, however many of its questions are asked (26 Dec: one read per scheme asked) */
  ids.forEach(id => { const b = marksSchemeBase_(id); if (!b || out[b] != null || !P[id]) return; const q = b.slice(b.indexOf(':') + 1); let g = sets[P[id]] || (sets[P[id]] = marksGenSet_(P[id]));
    if (!g[q] && !g.__fresh) { g = sets[P[id]] = Object.assign(marksGenSet_(P[id], true), { __fresh: true }); } /* a kept set without this question (a deploy's new one): read again once */
    const x = g[q]; if (x) out[b] = x; });
  return out;
}
