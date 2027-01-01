#!/usr/bin/env node
/* @step fast — data/q/w/index.json, empty, where the deploy has not fetched the public words yet (so no read of it ever fails) */
/* @family. — tools/public-words.js THE PUBLIC WORDS, IN THE STATIC FILES (owner, 23 Dec "How the site moves"; live, 24 Dec: past papers took
   20-25 s while their words waited on Apps Script). Every row tools/lib/public-words.js finds public (an info card or a question's shown parts,
   nothing that answers or marks) is asked of the backend's guest door, as any guest's phone asks it, a batch at a time, and its words written
   to data/q/w/<group>.json with data/q/w/index.json naming the files; js/learn.js reads them before it asks the backend. Only the fields the
   row's own `lib_has` names are kept, and a file holding any answer field is never written. `--fetch [--budget S]`: run by
   .github/workflows/public-words.yml until whole (kept on the `public-words` branch) and by pages.yml for a short top-up. Never run by the
   checks (they never wait on the outside world). because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), P = require('./lib/public-words.js');
const ROOT = path.join(__dirname, '..'), J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const API = (/^const API = '([^']+)'/m.exec(fs.readFileSync(path.join(ROOT, 'js/store.js'), 'utf8')) || [])[1]; /* the backend's one address (js/store.js) */
const S = require('./lib/schema-text.js').object(), R = P.rule(S), PER = J('data/settings/settings.json').storeLimits.value.libPerCall, WIDE = +(process.env.PUBLIC_WORDS_WIDE || 8), REFRESH_S = 900; /* eight at once leaves the backend room for people's own asks */
/* `--groups RE`: only the groups whose name matches, fetched again whatever is held (a fix the server made to some questions' flags, live at once:
   31 Dec, Greek 1906-1F's asks.unmarked waited hours behind a whole refetch) */
const ONLY = (a => a > 0 && process.argv[a + 1] ? new RegExp(process.argv[a + 1], 'i') : null)(process.argv.indexOf('--groups'));
const BUDGET_S = +((a => a > 0 ? process.argv[a + 1] : 0)(process.argv.indexOf('--budget')) || 300); /* seconds of fetching a run: the deploy tops up for a few minutes; public-words.yml fetches until whole */
/* WHAT TO ASK: per activity, its public rows by wire id, each with its group and the fields it holds. */
function wanted() {
  const out = [];
  Object.keys(S.activities || {}).forEach(act => { const A = S.activities[act]; if (!A || !A.library || !A.prefix || !A.file || !fs.existsSync(path.join(ROOT, A.file))) return;
    let rows = J(A.file); rows = Array.isArray(rows) ? rows : (rows.rows || []);
    const papers = {}; rows.forEach(r => { if (r && r.kind === 'document') papers[r.paper_id] = r; });
    rows.forEach(r => { if (r && r.active !== 'False' && !P.ownFile(r) && R.qualifies(r, papers[r.paper_id])) out.push({ act, wire: P.wire(r, A), group: A.prefix + '|' + P.group(r, A), keep: R.keep(r) }); }); });
  return out;
}
const post = body => fetch(API, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body), signal: AbortSignal.timeout(60000) })
  .then(r => r.json()).catch(e => ({ error: String(e && e.message || e) }));
async function main() {
  if (!API) { console.log('public-words: no backend address'); return; }
  const want = wanted(), byAct = {};
  want.forEach(w => { (byAct[w.act] = byAct[w.act] || []).push(w); });
  /* FETCHED UNTIL WHOLE, OFF THE DEPLOY (live, 24 Dec: five minutes a deploy reached ~460 of ~3,300 groups, so papers waited 20-25 s on the
     backend): .github/workflows/public-words.yml fetches on its own schedule until every group is held under the current KEY (the library's
     generation and this rule's own files), keeps the files on the `public-words` branch, and starts a deploy when they changed; a deploy
     restores them and tops up only what is newer. What the files already hold is kept and served until fetched again under the new key.
     A row the backend says it does not hold is kept as {} (the backend's own answer), so it is asked once a key, never at every tap. */
  const dir = path.join(ROOT, P.DIR), files = {}, wantBy = new Map(want.map(w => [w.wire, w]));
  if (fs.existsSync(dir)) fs.readdirSync(dir).filter(n => n.endsWith('.json') && n !== 'index.json' && n !== STATE).forEach(n => { let o = {}; try { o = JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8')); } catch (e) { o = {}; }
    Object.keys(o || {}).forEach(t => { const w = wantBy.get(t); if (w) (files[w.group] = files[w.group] || {})[t] = o[t]; }); });
  const key = keyNow(want), gen = await genNow();
  /* THE ROWS ARE READ (deploy speed, 26 Dec): every read of the library's files (wanted(), here and in genNow) is done by now, so the deploy,
     which fetches in the background beside the build, starts the build once this file exists (PUBLIC_WORDS_READ; tools/checks/deploy-overlap.js). */
  if (process.env.PUBLIC_WORDS_READ) fs.writeFileSync(process.env.PUBLIC_WORDS_READ, 'read');
  const st = readState(), at = st.key === key ? st.at : {}, had = st.key === key ? st.sums : {}, SUMS = sumsNow(), sums = {}; /* each whole group's library generation, under this rule */
  const whole = g => !!files[g] && byGroup.get(g).every(w => files[g][w.wire] !== undefined), byGroup = new Map();
  want.forEach(w => (byGroup.get(w.group) || byGroup.set(w.group, []).get(w.group)).push(w));
  /* A ROW WHOSE WORDS CHANGED IS FETCHED AGAIN, ALWAYS (live, 25 Dec: AQA 2019 1H re-read into the Ledger still served its old words, and its
     graph parts vanished, their new `diagram` named but not held): each row's Ledger checksum (data/machine/sums.json, tools/ledger-cards.sh)
     is kept with its words; a group holding a row whose checksum moved is not whole, so it is fetched first, with the groups never fetched. */
  const moved = w => SUMS && SUMS[sumId(w.wire)] != null && had[w.wire] !== SUMS[sumId(w.wire)];
  want.forEach(w => { if (!moved(w) && had[w.wire] != null) sums[w.wire] = had[w.wire]; });
  const changed = new Set(want.filter(moved).map(w => w.group));
  /* A MARKER FIX RE-JUDGES WHAT IT WITHHELD (1 Jan: the marker learnt unit words and ranges, 100 of 132 "key does not mark its own answer" now
     marked right on the server, but their held words kept the old flags, so they stayed withheld): where the marker's code changed since the
     last fetch, each group holding a row the server flagged (asks.selfWrong, asks.unmarked) is fetched again. tools/checks/marker-refetch.js */
  reflagged(files, [...byGroup.keys()], st.marker, markerSum()).forEach(g => changed.add(g));
  const done = new Set([...byGroup.keys()].filter(g => at[g] && whole(g) && !changed.has(g) && !(ONLY && ONLY.test(g))));
  /* THE GROUPS NOT WHOLE FIRST, for the whole budget; then those fetched under an older library generation, oldest first, for at most
     REFRESH_S a run (a library write bumps the generation; its words rarely change, so the backend is never kept busy for them). */
  /* A LISTED PAPER HALF-SERVED FIRST (30 Dec: AQA 8462 June 2024 1F re-read, its new rows 031-038 held by no file while 24 changed groups,
     whose old words still serve, went first; the PMT set built on them opened with no card for 20 s): a group with a row no file holds
     (never fetched, or new) goes first, then a changed row's group, then one with no file at all */
  const half = g => !!files[g] && byGroup.get(g).some(w => files[g][w.wire] === undefined);
  const todo = [...byGroup.keys()].filter(g => !done.has(g) && (!ONLY || ONLY.test(g))).sort((a, b) => (half(b) - half(a)) || (changed.has(b) - changed.has(a)) || ((!!files[a]) - (!!files[b])));
  const empty = g => Object.values(files[g] || {}).some(o => !o || !Object.keys(o).length); /* a row the backend did not hold: the likeliest to have come since */
  const stale = ONLY ? [] : [...done].filter(g => at[g] !== gen).sort((a, b) => (empty(b) - empty(a)) || String(at[a]).localeCompare(String(at[b])));
  const jobs = []; todo.forEach(g => { const byA = {}; byGroup.get(g).forEach(w => (byA[w.act] = byA[w.act] || []).push(w));
    Object.keys(byA).forEach(act => { for (let i = 0; i < byA[act].length; i += PER) jobs.push({ act, g, ws: byA[act].slice(i, i + PER), old: done.has(g) }); }); });
  stale.forEach(g => { const byA = {}; byGroup.get(g).forEach(w => (byA[w.act] = byA[w.act] || []).push(w));
    Object.keys(byA).forEach(act => { for (let i = 0; i < byA[act].length; i += PER) jobs.push({ act, g, ws: byA[act].slice(i, i + PER), old: true }); }); });
  const t0 = Date.now(); let failed = 0, next = 0, t1 = 0; const bad_ = new Set(), tOld = () => t1 || (t1 = Date.now());
  const worker = async () => { while (next < jobs.length && Date.now() - t0 < BUDGET_S * 1000 && !(jobs[next].old && Date.now() - tOld() > REFRESH_S * 1000)) { const j = jobs[next++];
    let d = await post({ action: 'task', door: 'get', activity: j.act, ids: j.ws.map(w => w.wire), device: 'deploy', flags: 1 });
    if (!d || !d.tasks) d = await post({ action: 'task', door: 'get', activity: j.act, ids: j.ws.map(w => w.wire), device: 'deploy', flags: 1 });
    /* A CALL TOO HEAVY FOR ITS TIME IS SPLIT (30 Dec: AQA 8462 June 2024 1F's pictured rows, a call of them past the 60 s limit twice every
       run, so the group was never whole and the PMT set built on its questions opened with no card): its halves asked next, until one row */
    if ((!d || !d.tasks) && j.ws.length > 1) { const h = Math.ceil(j.ws.length / 2); jobs.splice(next, 0, Object.assign({}, j, { ws: j.ws.slice(0, h) }), Object.assign({}, j, { ws: j.ws.slice(h) })); continue; }
    if (!d || !d.tasks) { failed++; bad_.add(j.g); continue; }
    const fresh_ = {}; j.ws.forEach(w => { const got = d.tasks[w.wire]; const o = {};
      if (got && typeof got === 'object') w.keep.forEach(f => { if (got[f] != null && got[f] !== '' && !R.answers.has(f)) o[f] = got[f]; });
      fresh_[w.wire] = o; if (SUMS && SUMS[sumId(w.wire)] != null) sums[w.wire] = SUMS[sumId(w.wire)]; });
    Object.assign(files[j.g] = files[j.g] || {}, fresh_); } };
  await Promise.all(Array.from({ length: WIDE }, worker));
  const left = jobs.length - next; fs.mkdirSync(dir, { recursive: true });
  /* a group is fresh once every job of it came back in this run or an earlier one under this key */
  const ran = new Set(jobs.slice(0, next).map(j => j.g)), unrun = new Set(jobs.slice(next).map(j => j.g));
  ran.forEach(g => { if (!bad_.has(g) && !unrun.has(g) && whole(g)) { done.add(g); at[g] = gen; } });
  /* ONE ROW'S WORDS, WHEREVER IT SHOWS (live check, 30 Dec: PMT's 3.1 Chemical Measurements borrows AQA 8462 June 2024 1F's questions 31-38; the AQA
     group held their words, the PMT group not yet, so its cards asked a busy backend and none came in 20 s): a row a group lacks is filled from
     any group that holds it, before the files are written. tools/checks/public-words.js */
  shareWords(files, byGroup);
  const index = {}; let bad = 0, n = 0;
  Object.keys(files).sort().forEach(g => { if (!byGroup.has(g)) return; const leak = P.answersIn(files[g], R.answers, g); if (leak.length) { bad++; done.delete(g); console.error('public-words: refused ' + g + ': ' + leak.slice(0, 3).join(', ')); delete at[g]; return; }
    const f = P.DIR + '/' + P.slug(g) + '.json'; fs.writeFileSync(path.join(ROOT, f), JSON.stringify(files[g])); index[g] = f; n += Object.keys(files[g]).length; });
  fs.writeFileSync(path.join(ROOT, P.DIR, 'index.json'), JSON.stringify(index));
  const served = new Set(Object.values(index).map(f => path.basename(f))); fs.readdirSync(dir).forEach(n => { if (n.endsWith('.json') && n !== 'index.json' && n !== STATE && !served.has(n)) fs.unlinkSync(path.join(dir, n)); }); /* a group gone from the library leaves no file */
  fs.writeFileSync(path.join(dir, STATE), JSON.stringify({ key, marker: markerSum(), sums: Object.fromEntries(Object.keys(sums).filter(t => wantBy.has(t)).sort().map(t => [t, sums[t]])), at: Object.fromEntries([...done].sort().map(g => [g, at[g]])), groups: byGroup.size, held: Object.keys(index).length }));
  const all = done.size === byGroup.size;
  console.log('public-words: ' + Object.keys(index).length + ' of ' + byGroup.size + ' groups held (' + done.size + ' whole under ' + key + ', ' + [...done].filter(g => at[g] !== gen).length + ' from an older library than ' + gen + '; ' + changed.size + ' had changed rows), ' + n + ' of ' + want.length + ' rows; ' + next + ' calls (' + failed + ' failed, ' + left + ' left), ' + Math.round((Date.now() - t0) / 1000) + ' s' + (all ? '; all whole' : ''));
  if (bad) process.exit(1);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'whole=' + all + '\nheld=' + Object.keys(index).length + '\ngroups=' + byGroup.size + '\n');
}
/* THE STATE (data/q/w/state.json): the key the groups were fetched under, and which are whole under it. Served too: it holds no words. */
const STATE = 'state.json';
/* the groups to fetch again for the marker: none while it is unchanged; else each holding a row the server flagged */
const reflagged = (files, groups, was, now) => was === now ? [] : groups.filter(g => Object.values(files[g] || {}).some(o => o && o.asks && (o.asks.selfWrong || o.asks.unmarked)));
/* THE MARKER'S CODE, summed: every js file that judges an answer (shared-mark*, mark-*), the server's marker being built from them */
function markerSum() { const h = require('crypto').createHash('sha256'), J_ = path.join(ROOT, 'js');
  fs.readdirSync(J_).filter(n => /^(shared-mark|mark-)[\w-]*\.js$/.test(n)).sort().forEach(n => { h.update(n); h.update(fs.readFileSync(path.join(J_, n))); }); return h.digest('hex').slice(0, 12); }
function readState() { try { const s = JSON.parse(fs.readFileSync(path.join(ROOT, P.DIR, STATE), 'utf8')); return { key: String(s.key || ''), marker: String(s.marker || ''), at: s.at && typeof s.at === 'object' ? s.at : {}, sums: s.sums && typeof s.sums === 'object' ? s.sums : {} }; } catch (e) { return { key: '', at: {}, sums: {} }; } }
/* EACH ROW'S LEDGER CHECKSUM by its id ({} read as none: then only the generation refreshes); a wire id is `prefix:id`. */
function sumsNow() { try { const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/machine/sums.json'), 'utf8')); return j && typeof j === 'object' && !Array.isArray(j) && Object.keys(j).length ? j : null; } catch (e) { return null; } }
const sumId = t => String(t).slice(String(t).indexOf(':') + 1);
/* THE KEY: what a fetch keeps, not the file that says it (31 Dec: a new reader of the asks flags changed tools/lib/public-words.js, so every
   group was fetched again, hours, while the server's fix waited): the fields each row keeps and the fields never kept. A change to either
   fetches every group again; anything else in the rule's file does not. The library's generation is kept per group (`at`); a server fix to some
   groups is fetched at once with --groups. tools/checks/public-words-key.js */
function keyOf(want, answers) { const h = require('crypto').createHash('sha256'), keeps = new Set();
  (want || []).forEach(w => keeps.add(w.act + ':' + [...(w.keep || [])].sort().join(' ')));
  h.update(JSON.stringify({ keeps: [...keeps].sort(), answers: [...(answers || [])].sort() })); return h.digest('hex').slice(0, 12); }
const keyNow = want => keyOf(want, R.answers);
async function genNow() { const w = wanted()[0]; if (!API || !w) return 'none';
  const d = await post({ action: 'task', door: 'get', activity: w.act, ids: [w.wire], device: 'deploy' }); return d && d.gen != null ? String(d.gen).replace(/[^\w.-]/g, '') || 'none' : 'none'; }
/* THE BUILD'S STEP: an empty index where none was fetched, so js/learn.js always finds one (an empty one sends every card to the backend). */
function shareWords(files, byGroup) { const held = new Map(); Object.keys(files).forEach(g => Object.keys(files[g] || {}).forEach(t => { const o = files[g][t]; if (o && Object.keys(o).length && !held.has(t)) held.set(t, o); }));
  let n = 0; byGroup.forEach((ws, g) => ws.forEach(w => { const f = files[g] || {}; if ((f[w.wire] === undefined || !Object.keys(f[w.wire] || {}).length) && held.has(w.wire)) { const o = {}, h = held.get(w.wire); w.keep.forEach(k => { if (h[k] != null) o[k] = h[k]; }); if (Object.keys(o).length) { (files[g] = f)[w.wire] = o; n++; } } })); return n; }
/* THE INDEX NAMES ONLY FILES THAT ARE THERE (live sweep, 30 Dec: AQA 7572's words index named q-p-aqa-7572-*.json while the deploy served none, six
   404s a screen): whatever wrote it (the kept branch, a top-up cut short), an entry whose file is not beside it is dropped before the site is
   served, and its cards ask the backend as before. Run by pages.yml after the build, before the check; `whole(dir)` gives what it dropped. */
function whole(dir) { const f = path.join(dir, 'index.json'); if (!fs.existsSync(f)) return [];
  const ix = JSON.parse(fs.readFileSync(f, 'utf8')), gone = Object.keys(ix).filter(g => !fs.existsSync(path.join(dir, path.basename(ix[g]))));
  if (gone.length) { gone.forEach(g => { delete ix[g]; }); fs.writeFileSync(f, JSON.stringify(ix)); } return gone; }
function run() { const f = path.join(ROOT, P.DIR, 'index.json'); if (!fs.existsSync(f)) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, '{}'); } }
if (require.main === module) { if (process.argv.includes('--fetch')) main(); else if (process.argv.includes('--whole')) { const g = whole(path.join(ROOT, P.DIR)); console.log(g.length ? '::warning::public-words: ' + g.length + ' index entries named no file, dropped (' + g.slice(0, 5).join(', ') + ')' : 'public-words: every index entry has its file'); } else run(); }
module.exports = { wanted, keyOf, reflagged, markerSum, run, whole, shareWords, io: { reads: ['data/q/index.json'], writes: ['data/q/w/index.json'] } };
