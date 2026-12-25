#!/usr/bin/env node
/* @family. — tools/paper-cards.js EVERY PAST PAPER OPENS TO ITS QUESTIONS (live, 24 Dec: AQA GCSE Maths 2019 June Higher Paper 1H › Any question
   on the owner's iPhone stayed dimmed for ever and no card came; every question path did the same). In a real chromium at 390 px, as a guest:
   a sample of the library's own past papers (question sets, one per board and level first, then by seed), each opened at its "Any question"
   address, must show question cards (#s-stuff article.card) within LIMIT seconds. The papers are read off the page's own library, never a
   hand list. `--live` walks the live site with the real backend (reads only; pages.yml after each deploy); without it, the local build with
   the checks' stand-in backend (checks.yml sweep job). `--ids A,B`: open these papers, by id. `--unique`: papers sharing one address are a fault. `--plants`: words that never come (no static file, a backend that never answers) must be caught (the first is what the live site did: words asked of a slow backend, cut short, and the card waited for ever).
   Why the sweep missed it: its stand-in backend answers at once, and the build it walks holds none of the minted papers. because: should.now */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const LIVE = process.argv.includes('--live'), PLANTS = process.argv.includes('--plants');
const N = process.argv.includes('--all') ? 1e9 : +arg('--sample', LIVE ? 8 : 4), LIMIT = +arg('--limit', LIVE ? 20 : 12) * 1000, SEED = arg('--seed', String(Date.now() / 864e5 | 0));
const SITE = LIVE ? (process.env.LIVE_SITE || 'https://' + fs.readFileSync(path.join(ROOT, 'CNAME'), 'utf8').trim() + '/') : null;
const FIELDS = ['subject', 'madeBy', 'exam', 'examYear', 'month', 'tier', 'set']; /* the Finder's own steps, as a person's tapped address holds them */
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

async function main() {
  const { chromium, devices } = require('playwright');
  const SB = LIVE ? null : require('./lib/site-browser.js');
  const base = LIVE ? SITE : await SB.serve();
  const browser = await chromium.launch();
  const ctx = async () => browser.newContext(Object.assign({}, devices['iPhone 13'], { viewport: { width: 390, height: 844 } }));
  /* the backend: live, reads go and writes are refused; locally, the stand-in. A plant may hold the words back. */
  const backend = async (pg, plant) => pg.route('**://script.google.com/**', async r => { const q = r.request(); let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) { b = {}; }
    if (plant === 'silent' && b.door === 'get' && b.ids) return; /* never answered */
    if (LIVE) { if (q.method() === 'GET' || (b.action === 'task' && (b.door === 'get' || b.door === 'fetch'))) return r.continue(); return r.abort(); }
    const a = SB.fixtureAnswer ? SB.fixtureAnswer(b, null) : null; r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(a || SB.shaped(SB.PAYLOAD(), null)) }); });
  const files = async (pg, plant) => { if (plant === 'silent') await pg.route('**/data/q/w/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' })); };
  /* WHICH PAPERS: every question set in the library, one per board and level first (seeded order), then the rest by seed */
  const p0 = await (await ctx()).newPage(); await backend(p0);
  await p0.goto(base + '#type=Task&category=Questions'); await p0.waitForFunction(() => typeof learnLoad_ === 'function', null, { timeout: 60000 });
  const papers = await p0.evaluate(async F => { learnLoad_(); while (!LEARN.index) await new Promise(r => setTimeout(r, 100));
    const n = LEARN.index.slices.length; for (let i = 0; i < n; i += 8) await Promise.all([...Array(Math.min(8, n - i)).keys()].map(j => learnSlice_(i + j)));
    const qs = new Set(); Object.keys(LEARN.slices).forEach(i => ((LEARN.slices[i] || {}).rows || []).forEach(x => { if (x && x.kind === 'question' && x.paper_id && x.active !== 'False' && /\S/.test(String(x.lib_has || ''))) qs.add(x.paper_id); }));
    const C = LEARN.index.cards || [], out = []; (Array.isArray(C) ? C : Object.values(C)).forEach(T => { if (/^@?family$/i.test(String(T.company || ''))) return; /* a past paper, never an @family set */ if (T.kind !== 'document' || !qs.has(T.paper_id) || !/question/i.test(String(T.document_type || ''))) return;
      const q = ['type=Task', 'category=Questions'], have = {};
      F.forEach(f => { const d = typeof detailDef_ === 'function' && detailDef_(f), w = d && detailOwn_(d, T)[0]; if (w != null && w !== '') { q.push(f + '=' + encodeURIComponent(w).replace(/%20/g, '+')); have[f] = w; } });
      q.push('paperSide=Question', 'question=%E2%88%97', 'outOf=%E2%88%97'); const code = (d => d && detailOwn_(d, T)[0])(typeof detailDef_ === 'function' && detailDef_('paperCode')); out.push({ id: T.paper_id, code: code == null ? '' : String(code), at: q.join('&'), group: [have.madeBy || T.exam_board, have.exam || have.keyStage || T.level].join('|') }); });
    return out; }, FIELDS);
  await p0.context().close();
  if (!papers.length) { console.log('paper-cards: FAIL: no past paper in the library'); return 1; }
  /* EACH PAPER ITS OWN CHOICE, PICKED BY ITS ID (owner, 24 Dec: borrowed sets stay apart by source; live, 25 Dec: OCR History A-Level
     November 2021 "Paper 01" opened 49 papers at once, 183 cards in 22 s): a paper's address, the Finder's own steps as its card answers them,
     must reach that paper alone. Papers sharing one address are named; `--unique` makes it a fault (pages.yml, once every set name is its own). */
  /* papers of one name are told apart by their code, a step the Finder asks only where it splits (schema.json paperCode) */
  { const n = {}; papers.forEach(p => { n[p.at] = (n[p.at] || 0) + 1; }); papers.forEach(p => { if (n[p.at] > 1 && p.code) p.at = p.at.replace('&paperSide=', '&paperCode=' + encodeURIComponent(p.code).replace(/%20/g, '+') + '&paperSide='); }); }
  const byAt = {}; papers.forEach(p => (byAt[p.at] = byAt[p.at] || []).push(p.id));
  const shared = Object.values(byAt).filter(ids => ids.length > 1), sharedN = shared.reduce((n, ids) => n + ids.length, 0);
  if (shared.length) console.log('  ' + sharedN + ' paper(s) share ' + shared.length + ' address(es), e.g. ' + shared.sort((a, b) => b.length - a.length).slice(0, 3).map(ids => ids.length + ' at ' + ids.slice(0, 3).join(', ')).join('; '));
  const ids = (process.env.PAPER_CARDS_IDS || arg('--ids', '') || '').split(',').filter(Boolean); /* pick these papers, by id */
  const order = papers.slice().sort((a, b) => hash(SEED + a.id) - hash(SEED + b.id)), seen = new Set(), pick = [];
  order.forEach(p => { if (!seen.has(p.group)) { seen.add(p.group); pick.push(p); } });
  const sample = pick.slice(0, N).concat(order.filter(p => pick.indexOf(p) === -1)).slice(0, Math.max(N, Math.min(N, pick.length)));
  const must = (process.env.PAPER_CARDS_MUST || '').split(',').concat(ids).filter(Boolean).map(id => papers.find(p => p.id === id)).filter(Boolean);
  ids.filter(id => !papers.some(p => p.id === id)).forEach(id => console.log('  FAIL ' + id + ': not a past paper the site lists'));
  const list = must.concat(sample.filter(p => must.indexOf(p) === -1)).slice(0, N + must.length);
  /* EACH PAPER, A FRESH PAGE: cards within LIMIT */
  const open = async (p, plant) => { const c = await ctx(), pg = await c.newPage(); await backend(pg, plant); await files(pg, plant);
    const t = Date.now(); await pg.goto(base + '#' + p.at);
    /* the leaf is reached as a person would: any further step (its marks, a part) answered "Does not matter" once it is offered */
    let n = 0, taps = 0; while (Date.now() - t < LIMIT) { n = await pg.evaluate(() => document.querySelectorAll('#s-stuff article.card').length).catch(() => 0); if (n) break;
      if (taps < 6) { const b = pg.locator('#s-stuff button:not([disabled]):not([aria-busy="true"])', { hasText: /^\s*Does not matter\s*$/ }).first();
        if (await b.count().catch(() => 0)) { const was = await pg.evaluate(() => location.hash); await b.click({ timeout: 1000 }).catch(() => {}); if (await pg.evaluate(() => location.hash) !== was) taps++; } }
      await pg.waitForTimeout(250); }
    const ms = Date.now() - t;
    /* ONE SHAPE FOR EVERY CARD (live, 25 Dec: Q2 and Q18b of AQA 2019 1H, words of a stacked fraction hugged narrow and "0" "of 1" floated
       beside them): on every question card, nothing drawn after the words sits on the words' line, and the marks open the tag row with the
       first action tag. Plant "beside": the words' line break taken away (css/030-card.css) and a card's words made short, as Q2's were. */
    let bad = [];
    if (n) { await pg.waitForTimeout(400); if (plant === 'beside') await pg.addStyleTag({ content: '.card > div::after { display: none !important; } .card > div > * , .card > div > p > * { order: 0 !important; } .card > div > .words { margin-bottom: 0 !important; }' }).then(() => pg.evaluate(() => { const w = document.querySelector('#s-stuff article.card > div > .words'); if (w) w.textContent = 'x'; }));
      bad = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff article.card')].map(a => { const d = a.firstElementChild, w = d && d.querySelector(':scope > .words'), pr = d && d.querySelector(':scope > .pair'); if (!w || !pr) return '';
        const W = w.getBoundingClientRect(), P = pr.getBoundingClientRect(), tag = d.querySelector(':scope > [data-toggles] > button'), T = tag && tag.getBoundingClientRect(), num = [...d.querySelectorAll('[data-f="questionNumber"]')].map(e => e.textContent).join('');
        const after = [...d.querySelectorAll(':scope > .words ~ *, :scope > .words ~ p > *')].filter(e => getComputedStyle(e).display !== 'contents' && e.getBoundingClientRect().height && e.getBoundingClientRect().top < W.bottom - 1);
        return after.length ? 'Q' + num + ': ' + after.map(e => e.textContent.trim().slice(0, 12)).join(' | ') + ' beside the words' : T && Math.abs(T.top - P.top) > 1 && T.top < P.top ? 'Q' + num + ': the marks not in the tag row' : ''; }).filter(Boolean)); }
    await c.close(); return { n, ms, bad }; };
  const faults = ids.filter(id => !papers.some(p => p.id === id)).map(id => id + ': not listed');
  if (process.argv.includes('--unique') && shared.length) faults.push(sharedN + ' papers share ' + shared.length + ' addresses: a Finder step does not tell them apart');
  for (const p of (ids.length ? must : list)) { const r = await open(p); console.log('  ' + (r.n ? 'ok  ' : 'FAIL') + ' ' + p.id + (byAt[p.at].length > 1 ? ' (with ' + (byAt[p.at].length - 1) + ' other paper(s) at its address)' : '') + ': ' + r.n + ' card(s) in ' + (r.ms / 1000).toFixed(1) + ' s  #' + p.at);
    if (!r.n) faults.push(p.id + ': no question card within ' + LIMIT / 1000 + ' s');
    if (r.bad.length) { console.log('  FAIL ' + p.id + ' card shape: ' + r.bad.join('; ')); faults.push(p.id + ' card shape: ' + r.bad.join('; ')); } }
  if (PLANTS) { const r = await open(list[0], 'beside'); if (!r.bad.length) faults.push('plant "beside" (the marks beside short words) was not caught'); else console.log('  plant beside: caught (' + r.bad[0] + ')'); }
  if (PLANTS) for (const plant of ['silent']) { const r = await open(list[0], plant);
    if (r.n) faults.push('plant "' + plant + '" (no words ever come) was not caught: ' + r.n + ' card(s) showed'); else console.log('  plant ' + plant + ': caught'); }
  await browser.close(); if (SB && SB.closeAll) await SB.closeAll();
  console.log('paper-cards: ' + (faults.length ? 'FAIL: ' + faults.join('; ') : 'every sampled past paper (' + list.length + ' of ' + papers.length + ') showed its questions'));
  return faults.length ? 1 : 0;
}
if (require.main === module) main().then(c => process.exit(c), e => { console.log('paper-cards: FAIL: ' + (e && e.stack || e)); process.exit(1); });
