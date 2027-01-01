#!/usr/bin/env node
/* @family. — tools/send-packs.js THE PAPERS' PACKS SENT TO THE LEDGER (.github/workflows/papers.yml "Put them in the Ledger").
   A PACK TOO BIG FOR ONE CALL IS HALVED, NOT SENT AGAIN WHOLE (push run 52187864017, 28 Dec: machine-000, 300 rows, ran past the six minutes
   Apps Script gives a call; the connection dropped, was taken for the import lock being held, and the same pack went five more times, 36
   minutes, the step timing out at 50 with nothing in the Ledger). Now:
   - a refusal that says the lock is held (busy, waiting, a 5xx) waits and tries the same pack again, as before;
   - a call that drops or answers no JSON (the six minutes passed) splits the pack in two, on a paper's edge, and sends each half; a single
     paper that still drops is refused, named, and the rest go on;
   - each part that lands records its own papers in sent.json at once, so nothing that landed is sent again.
   tools/checks/send-packs.js drives it with a pretend Ledger that drops any call of more than so many rows. */
'use strict';
const fs = require('fs'), path = require('path');

/* the papers (or booklets) a pack's rows belong to, by the pack's .sent record: a row's id names its paper (Q-<paper>-01, D-<paper>) */
function groups(pack, sentRec) {
  const keys = Object.keys(sentRec).sort((a, b) => b.length - a.length);
  const kind = (pack.files || {}).questions ? 'questions' : 'inserts', rows = (pack.files || {})[kind] || [];
  /* (a paper's key is its id, P-AQA-7677-2206-1; its rows are Q-AQA-7677-2206-1-01 and D-P-AQA-7677-2206-1: matched without the P-, on a
     whole id's edge, so P-X-1 never takes P-X-12's rows; a booklet's key is its own row's id) */
  const own = (id, k) => { const b = k.replace(/^P-/, ''); return id === k || ROW_HEADS.some(p => id === p + b || id.startsWith(p + b + '-')); };
  const of = r => keys.find(k => own(String(r.id), k)) || '';
  const by = new Map(); rows.forEach(r => { const k = of(r); (by.get(k) || by.set(k, []).get(k)).push(r); });
  return { kind, list: [...by].map(([k, rs]) => ({ key: k, rows: rs })) };
}
/* a pack of some of those groups, its vouched cards only its own rows' */
function packOf(pack, kind, gs) {
  const rows = [].concat(...gs.map(g => g.rows)), ids = new Set(rows.map(r => String(r.id)));
  const out = Object.assign({}, pack, { note: gs.length + (kind === 'questions' ? ' papers' : ' reading booklets'), files: { [kind]: rows } });
  const v = ((pack.cards || {}).questions || []).filter(c => ids.has(String(c.id)));
  if (v.length) out.cards = { questions: v }; else delete out.cards;
  return out;
}
const DROPPED = /^dropped: |^not json/;
const ROW_HEADS = ['Q-', 'D-P-', 'D-']; /* a paper's rows: its questions Q-<id less P->, its document card D-<id> */
const BUSY = /busy|waiting|\(5\d\d\)/i;

/* send(pack, sentRec): post(pack) -> {error}|{counts}; landed(rec) records what went; returns the refusals */
async function sendOne(pack, sentRec, o) {
  const { kind, list } = groups(pack, sentRec), bad = [];
  const go = async gs => {
    const p = packOf(pack, kind, gs); let d;
    for (let t = 0; t < o.tries; t++) {
      const t0 = Date.now(); d = await o.post(p);
      /* (each try's time and what held it, so the time outside the door is seen: 30 Dec, packs of ~90 s inside took up to 240 s) */
      if (d.error || t) o.log('  try ' + (t + 1) + ': ' + Math.round((Date.now() - t0) / 1000) + ' s' + (d.error ? ' (' + String(d.error).split(' — ')[0] + (d.holder ? ', held by ' + d.holder + ' since ' + d.since : '') + ')' : ''));
      if (!d.error || DROPPED.test(d.error) || !BUSY.test(d.error)) break;
      await o.wait(t, d.retryMs); /* (a held import says how long it has left: waited once, not tried again and again) */
    }
    if (d.error && DROPPED.test(d.error) && gs.length > 1) {
      o.log('  ' + gs.length + ' ' + (kind === 'questions' ? 'papers' : 'booklets') + ' too many for one call (' + d.error + '): sent in two');
      const h = Math.ceil(gs.length / 2); await go(gs.slice(0, h)); await go(gs.slice(h)); return;
    }
    const keys = gs.map(g => g.key).filter(Boolean);
    if (d.error) { bad.push(keys.join(' ') + ': ' + d.error); o.log('  refused (' + keys.join(' ') + '): ' + d.error); return; }
    o.landed(Object.fromEntries(keys.map(k => [k, sentRec[k]])), d, gs.length, [].concat(...gs.map(g => g.rows)));
  };
  await go(list);
  return bad;
}

/* A CALL WAITS ITS WHOLE SEND_CALL_MS (1 Jan, papers runs 53090081813 and 53101420135: calls dropped as "fetch failed" at 301 s, Node's
   fetch giving up on an answer's headers after five minutes whatever the call's own time; the Ledger had done the work, the pack was sent
   again in halves and found "same", 600-1,000 s a pack): posted with node's https, which has no such wait, its redirect to the answer
   followed as a GET, as Apps Script's web door answers. tools/checks/send-call-time.js */
function postJson(url, body, ms, lib) {
  const mods = lib || { 'https:': require('https'), 'http:': require('http') }, end = Date.now() + ms;
  return new Promise(done => {
    const go = (u, method, data, hops) => {
      const left = end - Date.now(); if (left <= 0) return done({ error: 'dropped: the call ran past ' + Math.round(ms / 1000) + ' s' });
      const U = new URL(u), m = mods[U.protocol]; if (!m) return done({ error: 'dropped: no ' + U.protocol });
      const req = m.request(U, { method, headers: data ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data) } : {} }, res => {
        const at = res.headers.location;
        if (/^3/.test(String(res.statusCode)) && at) { res.resume(); clearTimeout(t); return hops > 5 ? done({ error: 'dropped: too many redirects' }) : go(new URL(at, U).href, 'GET', null, hops + 1); }
        let b = ''; res.setEncoding('utf8'); res.on('data', c => { b += c; });
        res.on('end', () => { clearTimeout(t); try { done(JSON.parse(b)); } catch (e) { done({ error: 'not json (' + res.statusCode + ')' }); } });
        res.on('error', e => { clearTimeout(t); done({ error: 'dropped: ' + e.message }); });
      });
      const t = setTimeout(() => { req.destroy(new Error('the call ran past ' + Math.round(ms / 1000) + ' s')); }, left);
      req.on('error', e => { clearTimeout(t); done({ error: 'dropped: ' + e.message }); });
      if (data) req.write(data); req.end();
    };
    go(url, 'POST', body, 0);
  });
}
/* each paper that landed written read (fresh.json), as the reader struck it when it packed it: tools/gen/paper-pdfs.js, tools/checks/fresh-sent.js */
function freshLanded(pids, dir) {
  if (!pids.length) return; const f = path.join(dir, 'fresh.json'); let fr = {}; try { fr = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { fr = {}; }
  const at = new Date().toISOString(); pids.forEach(p => { fr[p] = at; }); fs.writeFileSync(f + '.part', JSON.stringify(fr)); fs.renameSync(f + '.part', f);
}
/* the send step's time a row, for the next run's reader (tools/checks/read-send-balance.js) */
function keepRate(ms, rows, dir) { const f = path.join(dir, 'send-rate.json'); fs.writeFileSync(f + '.part', JSON.stringify({ msPerRow: ms / rows, rows, at: new Date().toISOString() })); fs.renameSync(f + '.part', f); }
async function main(dir) {
  const c = require('crypto');
  const key = c.createHash('sha256').update(process.env.CLASP_CREDENTIALS + ':papers').digest('hex');
  const api = require('./content/library.js').api(); /* the Ledger's address, read where the import tools read it */
  /* its times papers.yml gives (SEND_BUDGET_MS: after it the rest wait for the next run; SEND_CALL_MS: a call longer than Apps Script ever
     runs is a dropped one; SEND_WAIT_MS: the first wait on a held lock, longer each time) */
  const [BUDGET, CALL, WAIT] = ['SEND_BUDGET_MS', 'SEND_CALL_MS', 'SEND_WAIT_MS'].map(k => +process.env[k]);
  if (![BUDGET, CALL, WAIT].every(n => n > 0)) throw new Error('send-packs: SEND_BUDGET_MS, SEND_CALL_MS and SEND_WAIT_MS come from papers.yml');
  fs.mkdirSync('.cache/papers', { recursive: true });
  const sentF = '.cache/papers/sent.json', sent = fs.existsSync(sentF) ? JSON.parse(fs.readFileSync(sentF, 'utf8')) : {}, end = Date.now() + BUDGET;
  const post = pack => postJson(api, JSON.stringify({ action: 'libImportMachine', ciKey: key, pack }), CALL); /* (past Apps Script's six minutes: dropped) */
  let bad = 0, later = 0, took = 0, rowsIn = 0; const start = Date.now();
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort() : []) {
    /* (a pack started only when its call can end inside the budget: 1 Jan, run 53140881401, a pack begun at the budget's edge ran the step
       past its 50 minutes and the run was cut, the next run never asked) */
    if (Date.now() + CALL > end) { later++; continue; }
    const pack = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), rec = JSON.parse(fs.readFileSync(path.join(dir, f.replace(/json$/, 'sent')), 'utf8'));
    const t0 = Date.now();
    const refused = await sendOne(pack, rec, { post, tries: 6, wait: (t, left) => new Promise(ok => setTimeout(ok, Math.max(0, Math.min(WAIT * (t + 1), +left || WAIT * (t + 1), end - Date.now())))) /* (asked again soon: a hold let go early is not waited out, 1 Jan, ~450 s a wait) */, log: s => console.log(s),
      landed: (r, d, n, rows) => { took++; Object.assign(sent, r); freshLanded(Object.keys(r), '.cache/papers'); rowsIn += (rows || []).length; if (rows && rows.length) require('./lib/row-sent.js').landed(rows, '.cache/papers'); /* (each row sent: packed once per text, tools/lib/row-sent.js) */ fs.writeFileSync(sentF + '.part', JSON.stringify(sent)); fs.renameSync(sentF + '.part', sentF);
        console.log(f + ' (' + n + '): imported ' + JSON.stringify(d.counts || {}) + (d.took ? ' [' + d.took + '; call ' + Math.round((Date.now() - t0) / 1000) + ' s]' : '') + (d.skipped && d.skipped.length ? '; left out (no card): ' + d.skipped.join(' ') : '') + (d.kept && d.kept.length ? '; held words kept (the re-read was worse): ' + d.kept.length : '')); } });
    console.log(f + ': ' + Math.round((Date.now() - t0) / 1000) + ' s' + (refused.length ? ', ' + refused.length + ' part(s) refused' : ''));
    if (refused.length) bad++;
  }
  /* THE SEND STEP'S PACE, kept for the reader (tools/gen/paper-pdfs.js sendFull): the time a landed row took, this run */
  if (rowsIn) keepRate(Date.now() - start, rowsIn, '.cache/papers');
  console.log(took + ' parts sent; ' + later + ' packs left for the next run; ' + Object.keys(sent).length + ' papers sent in all');
  /* (work left and work done: the run asks for the next one itself) */
  if (took && later) fs.writeFileSync(path.join(dir, '..', 'more.txt'), 'packs\n');
  /* PROGRESS IS NOT FAILURE (29 Dec: every run since 11:43 ended red over one part the door refused, two papers, while 14 others landed):
     a part refused is named as a warning and waits for its fix; the step fails only when every part it tried was refused */
  if (bad) console.log('::warning::send-packs: ' + bad + ' pack(s) had a part refused (named above); the rest landed');
  process.exit(bad && !took ? 1 : 0);
}
module.exports = { sendOne, groups, postJson, freshLanded, keepRate };
if (require.main === module) main(process.argv[2]);
