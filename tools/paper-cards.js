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
const SCHEME_MS = 60 * 1000; /* the longest a Mark scheme's words may be asked before it is a fault (a backend's cold start and retries) */
const N = process.argv.includes('--all') ? 1e9 : +arg('--sample', LIVE ? 8 : 4), LIMIT = +arg('--limit', LIVE ? 20 : 12) * 1000, SEED = arg('--seed', String(Date.now() / 864e5 | 0));
const SITE = LIVE ? (process.env.LIVE_SITE || 'https://' + fs.readFileSync(path.join(ROOT, 'CNAME'), 'utf8').trim() + '/') : null;
const FIELDS = ['subject', 'madeBy', 'keyStage', 'exam', 'examYear', 'month', 'tier', 'set']; /* the Finder's own steps, as a person's tapped address holds them */ /* (keyStage: live.yml run 53126884158, 1 Jan, STA KS1 and KS2 2024 Paper 1 at one address, the stage their only difference; tools/checks/walk-stage.js) */
/* page furniture that must never reach a question's words (live, 25 Dec): the site's own list, which strips it at render (js/shared-lost.js PAGE_FURNITURE_) */
const JUNK = (() => { const b = {}; require('vm').runInNewContext(fs.readFileSync(path.join(ROOT, 'js/shared-lost.js'), 'utf8') + '\nthis.J = PAGE_FURNITURE_;', b); return b.J; })();
const ANY = '[data-any="1"]'; /* the Finder's any-answer choice, by what it is (js/shell.js anyPill_ data any), never by its word (owner, 25 Dec: Any) */
/* A PAPER WITH NO MARK SCHEME IS SHOWN (owner, 25 Dec "No mark scheme": the site works the answer out and the card shows its 'of N'; live,
   30 Dec: Pages red on P-1RA0-2206-4A, none of whose questions holds a key): missing tags are a fault only where a question holds its key. tools/checks/no-scheme-shown.js */
const NO_SCHEME_FAULT = p => !!p.keyed;
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

const SETTLE_MS = 5 * 60 * 1000, MIXED = /^bundle \w+ under page \w+/;
async function settled(browser, base) { for (const t0 = Date.now(); Date.now() - t0 < SETTLE_MS;) { const c = await browser.newContext(), pg = await c.newPage(); let mixed = false;
    pg.on('pageerror', e => { if (MIXED.test(String(e && e.message))) mixed = true; });
    await pg.goto(base + '?settle=' + Date.now() + '#type=Task&category=Answer').catch(() => { mixed = true; });
    const ok = await pg.waitForFunction(() => typeof learnLoad_ === 'function' && typeof libOf_ === 'function', null, { timeout: SCHEME_MS / 2 }).then(() => true, () => false);
    await c.close(); if (ok && !mixed) return true; console.log('  live not settled yet (' + (mixed ? 'a new page under an old bundle' : 'the library did not load') + '): waiting'); await new Promise(r => setTimeout(r, SCHEME_MS / 4)); }
  return false; }
async function main() {
  const { chromium, devices } = require('playwright');
  const SB = LIVE ? null : require('./lib/site-browser.js');
  const base = LIVE ? SITE : await SB.serve();
  let browser = await chromium.launch(); /* relaunched if it dies mid-walk */
  /* THE PAPERS THE LAST WALK HID, WALKED AGAIN (owner, 26 Dec: 2,364 papers hidden by older walks were never seen again, a hidden paper not being
     offered): with --prev, every one of them is offered on this walk's own pages
     only, their rows' `broken` dropped from the slices it fetches, so a paper that passes now leaves the file; the deploy's own rules
     (machine-cards.js) still withhold any row of it that cannot be shown whole. */
  const UNHIDE = (() => { const pf = LIVE && arg('--prev', ''); if (!pf || !fs.existsSync(pf)) return new Set(); const all = Object.keys(JSON.parse(fs.readFileSync(pf, 'utf8')).failed || {});
    /* (and every paper hidden as the walk began, --first, so a part's slice is the same list whichever papers an earlier part showed again) */
    try { Object.keys(JSON.parse(fs.readFileSync(arg('--first', ''), 'utf8')).failed || {}).forEach(id => all.push(id)); } catch (e) { /* no first list */ }
    return new Set(all); })();
  /* ONLY THE WALK'S OWN HIDING IS DROPPED (live, 1 Jan: STA KS2 2018 P3's empty shared starts, set broken by the deploy (tools/machine-cards.js
     emptyStems), drawn again by the walk, which dropped every row's status of a paper it showed again, and the paper failed on them): a row's
     status is dropped only where the deploy's reason is the walk's (data/question-status.json why: its paper failed the walk, or a question
     of it was withheld), so every other rule still holds on the walk's pages. tools/checks/walk-unhide-own.js */
  const WALK_WHY = /^its paper (?:failed the walk|has a question withheld)/, OWN = await (async () => { if (!UNHIDE.size) return new Set();
    try { const w = (await (await fetch(base.replace(/\/$/, '') + '/data/question-status.json')).json()).why || {}; return new Set([].concat(...Object.keys(w).filter(k => WALK_WHY.test(k)).map(k => w[k]))); } catch (e) { return null; } })();
  const ctx = async () => { const c = await browser.newContext(Object.assign({}, devices['iPhone 13'], { viewport: { width: 390, height: 844 } }));
    /* (in the page itself, its own fetch of a slice: 30 Dec, every slice routed through the walk made a paper 250-275 s, 23 papers a part) */
    if (UNHIDE.size) await c.addInitScript(([ids, ownIds]) => { const un = new Set(ids), own = ownIds && new Set(ownIds), f0 = window.fetch;
      window.fetch = (u, o) => f0(u, o).then(res => (!/(?:^|\/)data\/q\/[^?]*\.json/.test(String(u && u.url || u)) || !res.ok ? res : res.clone().json().then(j => {
        if (j && j.slices && j.withheld && typeof j.withheld === 'object') { j.at = j.at || {}; Object.keys(j.withheld).forEach(p => { if (un.has(p) && j.at[p] == null) j.at[p] = j.withheld[p]; }); /* a paper all of whose questions it hid gets its place back (tools/split-library.js withheld) */
          return new Response(JSON.stringify(j), { status: res.status, headers: { 'content-type': 'application/json' } }); }
        if (!(j && j.status && Array.isArray(j.rows))) return res; j.rows.forEach(x => { if (x && un.has(x.paper_id) && (!own || own.has(x.row_id))) delete j.status[x.row_id]; });
        return new Response(JSON.stringify(j), { status: res.status, headers: { 'content-type': 'application/json' } }); }).catch(() => res))); }, [[...UNHIDE], OWN && [...OWN]]);
    return c; };
  /* the backend: live, reads go and writes are refused; locally, the stand-in. A plant may hold the words back. */
  const BUSY = /too many|simultaneous|busy|Service invoked too many|timed? ?out/i;
  const backend = async (pg, plant) => pg.route('**://script.google.com/**', async r => { const q = r.request(); let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) { b = {}; }
    if (plant === 'silent' && b.door === 'get' && b.ids) return; /* never answered */
    if (LIVE) { if (q.method() === 'GET' || (b.action === 'task' && (b.door === 'get' || b.door === 'fetch'))) {
      /* WHAT A MARK SCHEME'S ASK GOT BACK (30 Dec: deploys red on "opened to nothing", walked again fine): each scheme ask's time and answer
         kept on its page, named beside the fault (pg.__asks) */
      /* A REFUSED ASK IS THE WALK'S ERROR (live, 31 Dec: RS1786302107764-438 hidden for "empty words, no scheme" while its words and scheme
         were whole in the Ledger and on the site; the backend had answered "Too many simultaneous invocations" to eight parts at once): any
         ask the backend answers with no json, or with a busy error (BUSY), marks the page refused (pg.__refused), and its paper's faults are walk-error. tools/checks/walk-refused.js */
      const refused = tx => { let j = null; try { j = JSON.parse(tx); } catch (e) { /* not json */ } if (!j || BUSY.test(String(j.error || j.err || ''))) pg.__refused = String(j ? j.error || j.err || 'refused' : tx.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).split('. ')[0]; };
      if (!(b.ids && b.ids.some(t => /\|/.test(String(t))))) { try { const res = await r.fetch({ timeout: SCHEME_MS * 2 }), tx = await res.text(); refused(tx); return r.fulfill({ response: res, body: tx }).catch(() => {}); } catch (e) { pg.__refused = 'failed ' + String(e.message || e).split('\n')[0]; return r.abort().catch(() => {}); } }
      /* (kept as it is sent, so an ask the page cut before its answer came is named, never "no scheme asked": live, 30 Dec, asks past the page's 60 s cut) */
      const t0 = Date.now(), A = (pg.__asks = pg.__asks || []), at = A.push(b.ids.length + ' still unanswered when judged') - 1, say = x => { A[at] = b.ids.length + ' in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s: ' + x; };
      try { const res = await r.fetch({ timeout: SCHEME_MS * 2 }), tx = await res.text(); refused(tx); let j = null; try { j = JSON.parse(tx); } catch (e) { /* not json */ }
        const T = (j && (j.tasks || j.items)) || {}, L = Array.isArray(T) ? T : Object.values(T);
        say(res.status() + (j ? (j.error || j.err ? ' ' + String(j.error || j.err).split('\n')[0] : ' ' + L.filter(x => x && x.answer).length + ' answered') : ' not json: ' + tx.replace(new RegExp(require('./lib/patterns.js').SCRIPT_STYLE_BLOCK.source, 'gi'), ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60)));
        return r.fulfill({ response: res, body: tx }).catch(() => {}); } catch (e) { say('failed ' + String(e.message || e).split('\n')[0]); return r.abort().catch(() => {}); } }
      return r.abort(); }
    const a = SB.fixtureAnswer ? SB.fixtureAnswer(b, null) : null; r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(a || SB.shaped(SB.PAYLOAD(), null)) }); });
  const files = async (pg, plant) => { if (plant === 'silent') await pg.route('**/data/q/w/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' })); };
  /* WHICH PAPERS: every question set in the library, one per board and level first (seeded order), then the rest by seed */
  /* LIVE IS SETTLED FIRST (live, 31 Dec: Pages red twice on a walk begun while the new page met an old bundle mid-publish, "bundle X under
     page Y", the build-stamp guard tools/build-stamp.js throws on purpose, so the library never loaded: "libOf_ before initialization", and a
     paper "no question card within 20 s"): before any paper, the site is opened until its page and bundle agree, up to SETTLE_MS. tools/checks/walk-settled.js */
  if (LIVE) await settled(browser, base);
  const p0 = await (await ctx()).newPage(); await backend(p0);
  await p0.goto(base + '#type=Task&category=Answer'); await p0.waitForFunction(() => typeof learnLoad_ === 'function', null, { timeout: 60000 });
  const papers = await p0.evaluate(async F => { learnLoad_(); while (!LEARN.index) await new Promise(r => setTimeout(r, 100));
    const n = LEARN.index.slices.length; for (let i = 0; i < n; i += 8) await Promise.all([...Array(Math.min(8, n - i)).keys()].map(j => learnSlice_(i + j)));
    const qs = new Set(); Object.keys(LEARN.slices).forEach(i => ((LEARN.slices[i] || {}).rows || []).forEach(x => { if (x && x.kind === 'question' && x.paper_id && x.active !== 'False' && /\S/.test(String(x.lib_has || '')) && ((LEARN.slices[i] || {}).status || {})[x.row_id] !== 'broken') qs.add(x.paper_id); }));
    /* (a paper any of whose questions holds its key: only there is a missing Mark scheme a fault; with none, the owner's "No mark scheme" rule, 25 Dec: the card shows its 'of N') */
    const keyed = new Set(); Object.keys(LEARN.slices).forEach(i => ((LEARN.slices[i] || {}).rows || []).forEach(x => { if (x && x.kind === 'question' && /(?:^|\s)answer(?:\s|$)/.test(String(x.lib_has || ''))) keyed.add(x.paper_id); })); /* (a withheld row is never offered: js/learn.js gone) */
    const C = LEARN.index.cards || [], out = []; (Array.isArray(C) ? C : Object.values(C)).forEach(T => { if (/^@?family$/i.test(String(T.company || ''))) return; /* a past paper, never an @family set */ if (T.kind !== 'document' || !qs.has(T.paper_id) || !/question/i.test(String(T.document_type || ''))) return;
      const q = ['type=Task', 'category=Answer'], have = {};
      F.forEach(f => { const d = typeof detailDef_ === 'function' && detailDef_(f), w = d && detailOwn_(d, T)[0]; if (w != null && w !== '') { q.push(f + '=' + encodeURIComponent(w).replace(/%20/g, '+')); have[f] = w; } });
      q.push('paperSide=Question', 'question=%E2%88%97', 'outOf=%E2%88%97'); const code = (d => d && detailOwn_(d, T)[0])(typeof detailDef_ === 'function' && detailDef_('paperCode')); out.push({ keyed: keyed.has(T.paper_id), id: T.paper_id, code: code == null ? '' : String(code), at: q.join('&'), group: [have.madeBy || T.exam_board, have.exam || have.keyStage || T.level].join('|') }); });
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
  /* A WORKER'S PAGE KEPT (--jobs: a fresh page per paper loads the whole site again, and sixteen at once starve the machine into false
     timeouts): the next paper is reached as a person goes from one to the next, the address changed in the same tab, after the last
     paper's cards are gone; a new page every 25 papers. Pictures and fonts are not fetched (their places are still drawn). */
  const open = async (p, plant, slot) => { let c, pg, kept = slot && slot.pg && slot.uses < 25;
    if (kept) { c = slot.c; pg = slot.pg; slot.uses++; } else { if (slot && slot.c) await slot.c.close().catch(() => {}); c = await ctx(); pg = await c.newPage(); await backend(pg, plant); await files(pg, plant);
      if (slot) { await pg.route(/\.(png|jpe?g|gif|webp|woff2?|ttf|mp4|mp3)(\?|$)/i, r => r.abort()); Object.assign(slot, { c, pg, uses: 1 }); } }
    const t = Date.now();
    if (kept) { await pg.evaluate(() => { location.hash = '#type=Task&category=Answer'; }); await pg.waitForFunction(() => !document.querySelector('#s-stuff article.card'), null, { timeout: 8000 }).catch(() => {}); await pg.evaluate(a => { location.hash = '#' + a; }, p.at); }
    else await pg.goto(base + '#' + p.at);
    /* the leaf is reached as a person would: any further step (its marks, a part) answered "Does not matter" once it is offered */
    let n = 0, taps = 0; while (Date.now() - t < LIMIT) { n = await pg.evaluate(() => document.querySelectorAll('#s-stuff article.card').length).catch(() => 0); if (n) break;
      if (taps < 6) { const b = pg.locator('#s-stuff button:not([disabled]):not([aria-busy="true"])' + ANY).first();
        if (await b.count().catch(() => 0)) { const was = await pg.evaluate(() => location.hash); await b.click({ timeout: 1000 }).catch(() => {}); if (await pg.evaluate(() => location.hash) !== was) taps++; } }
      await pg.waitForTimeout(250); }
    const ms = Date.now() - t;
    /* no card, but the Finder still asking a step: the paper's own answer to that step is not among its choices (live, 25 Dec: KS2 2019 papers
       offered only under KS1 names). A class of its own: the paper cannot be reached, not a slow one. */
    const asking = n ? 0 : await pg.evaluate(a => [...document.querySelectorAll('#s-stuff button')].filter(b => !b.matches(a)).length, ANY).catch(() => 0);
    /* (which step, and what it offers: named beside the fault, so the class is found from the walk's own log) */
    const step = asking ? await pg.evaluate(a => location.hash.slice(1).split('&').slice(-2).join('&') + ' offers ' + [...document.querySelectorAll('#s-stuff button')].filter(b => !b.matches(a)).slice(0, 6).map(b => b.textContent.trim().slice(0, 24)).join(' | '), ANY).catch(() => '') : '';
    /* ONE SHAPE FOR EVERY CARD (live, 25 Dec: Q2 and Q18b of AQA 2019 1H, words of a stacked fraction hugged narrow and "0" "of 1" floated
       beside them): on every question card, nothing drawn after the words sits on the words' line, and the marks open the tag row with the
       first action tag. Plant "beside": the words' line break taken away (css/030-card.css) and a card's words made short, as Q2's were. */
    let bad = [];
    if (n) { await pg.waitForTimeout(400); if (plant === 'beside') await pg.addStyleTag({ content: '.card > div::after { display: none !important; } .card > div > * , .card > div > p > * { order: 0 !important; } .card > div > .words { margin-bottom: 0 !important; }' }).then(() => pg.evaluate(() => { const w = document.querySelector('#s-stuff article.card > div > .words'); if (w) w.textContent = 'x'; }));
      bad = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff article.card')].map(a => { const d = a.firstElementChild, w = d && d.querySelector(':scope > .words'), pr = d && d.querySelector(':scope > .pair'); if (!w || !pr) return '';
        const W = w.getBoundingClientRect(), P = pr.getBoundingClientRect(), tag = d.querySelector(':scope > [data-toggles] > button'), T = tag && tag.getBoundingClientRect(), num = [...d.querySelectorAll('[data-f="questionNumber"]')].map(e => e.textContent).join('');
        const after = [...d.querySelectorAll(':scope > .words ~ *, :scope > .words ~ p > *')].filter(e => getComputedStyle(e).display !== 'contents' && e.getBoundingClientRect().height && e.getBoundingClientRect().top < W.bottom - 1);
        return after.length ? 'Q' + num + ': ' + after.map(e => e.textContent.trim().slice(0, 12)).join(' | ') + ' beside the words' : T && Math.abs(T.top - P.top) > 1 && T.top < P.top ? 'Q' + num + ': the marks not in the tag row' : ''; }).filter(Boolean)); }
    /* WHAT EACH CARD SAYS (owner, 25 Dec: nothing is ready unless walked): its words not empty, no page furniture copied in (JUNK), its
       marks total, and its Mark scheme tag where the paper has one; the first scheme opened must show words. */
    let words = null;
    if (n && !plant && (LIVE || process.argv.includes('--words'))) { await pg.waitForFunction(() => ![...document.querySelectorAll('#s-stuff article.card .words')].some(w => !/\S/.test(w.textContent)), null, { timeout: 4000 }).catch(() => {});
      words = await pg.evaluate(J => { const R = J.map(([k, s]) => [k, new RegExp(s, 'i')]);
        return [...document.querySelectorAll('#s-stuff article.card')].map(a => { const d = a.firstElementChild || a, w = d.querySelector(':scope > .words'), num = [...d.querySelectorAll('[data-f="questionNumber"]')].map(e => e.textContent).join('') || '?';
          /* (each piece of text read apart, never glued to the next element's: paper walk, 31 Dec, a figure's labels "O" "1" "2"… and a fraction's
             figures read as one "O123456", an item code that is not printed: Edexcel GCSE Nov 2018 1F Q19, STA KS2 2022 P3, OCR H240 June 2022 02) */
          const tx = e => { const o = [], W = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (W.nextNode()) o.push(W.currentNode.nodeValue); return o.join(' ').replace(/\s+/g, ' ').trim(); };
          const ps = w ? [...w.querySelectorAll('p, li')].map(tx).filter(Boolean) : [], t = w ? tx(w) : '';
          const junk = []; R.forEach(([k, r]) => { const hit = ps.find(x => r.test(x)) || (r.test(t) ? t : null); if (hit) junk.push(k + ' "' + hit.slice(0, 40) + '"'); });
          const out = d.querySelector('[data-f="outOf"]'), sch = d.querySelector('[data-t="scheme"]');
          return { q: num, stem: num === '?', empty: !t && !d.querySelector('.words img, .words svg, img, svg'), junk, marks: !!(out && /\d/.test(out.textContent)), scheme: !!sch }; }); }, JUNK);
      if (words.some(x => x.scheme)) { words.schemeOpens = false; /* tapped again while not shown pressed: a tap on tags being redrawn is lost */
        /* WAITED ON THE LOAD ITSELF, NOT A CLOCK (25 Dec: deploys red on "opened to nothing" that opened when walked again: the scheme's words
           are asked of the backend when it opens, and a slow answer outran a fixed 15 s): while its words are still asked (store.js askCount_
           'words:') it waits, up to SCHEME_MS; asked and answered with nothing drawn, it is empty at once (a quiet second after the last ask). */
        let quiet = 0, last = 'off'; for (const t1 = Date.now(); Date.now() - t1 < SCHEME_MS;) { const st = last = await pg.evaluate(() => { const a = [...document.querySelectorAll('#s-stuff article.card')].find(a => a.querySelector('[data-t="scheme"][aria-pressed="true"]'));
            if (!a) return 'off'; /* (the § tag grows in place holding the scheme, owner 27 Dec: its words are read inside the pressed tag, beside any part under the row) */
            const tg = a.querySelector('[data-t="scheme"][aria-pressed="true"]'), sc = [String(tg.textContent || '').replace(/\u00a7\ufe0e?/g, ' ')].concat([...a.querySelectorAll('[data-toggles] ~ *')].map(e => e.textContent)).join(' '); if (!/\S/.test(sc)) return typeof askCount_ === 'function' && askCount_('words:') ? 'wait' : 'answered';
            /* THE SCHEME IS NOT THE QUESTION (coordinator gap audit, 25 Dec: Edexcel A Level 2017 P1 Q11d(i) showed its stem as its scheme) */
            /* (by letters of any script: live, 31 Dec, AQA 7672's Hebrew question read as its one Latin word "or", found in any scheme) */
            const n = t => String(t || '').toLowerCase().replace(CARD_WORD_GAP_ /* js/shell.js */, ' ').trim(), w = n(sc), q = n((a.querySelector('.words') || {}).textContent);
            /* (never a choice's right answer, one of its options: paper walk, 31 Dec, AQA 8132 June 2023 1's "A It can issue shares"; only its
               whole words or its head) */
            /* (the question restated inside guidance that reads on, a levels grid's left column beside it, is a scheme shown: live walk, 1 Jan,
               OCR H018 June 2023 01's "8  Use Levels of Response criteria  AO1  Explain the differences ... Level 4 (7-8 marks) Excellent knowledge";
               only words that are the question and little more are its stem. tools/checks/scheme-not-stem.js) */
            const rest = w.includes(q) ? w.replace(q, ' ').replace(/\s+/g, ' ').trim() : '';
            return w.length > 20 && q.length > 12 && ((w.includes(q) && rest.length <= q.length / 2) || q.startsWith(w)) ? 'stem' : 'shown'; }).catch(() => 'off');
          if (st === 'shown' || st === 'stem') { words.schemeOpens = true; words.schemeStem = st === 'stem'; break; }
          if (st === 'answered') { if ((quiet += 500) > 1000) break; } else quiet = 0; if (st === 'off') await pg.locator('#s-stuff [data-t="scheme"]').first().click({ timeout: 2000 }).catch(() => {}); await pg.waitForTimeout(500);
        /* NOT ANSWERED IS NOT EMPTY (31 Dec, run 53021129643: eight parts at once, the backend slow, 318 papers read as "opened to nothing" and
           hidden): a scheme still asked, or never opened, when the time runs out is the walk's error, never the paper's fault */
        if (!words.schemeOpens && last !== 'answered') words.schemeSlow = last; } } }
    const asks = (pg.__asks || []).slice(), refusedBy = pg.__refused; pg.__asks = []; pg.__refused = null; if (!slot) await c.close(); return { n, ms, bad, words, asking, asks, step, refusedBy }; };
  const faults = ids.filter(id => !papers.some(p => p.id === id)).map(id => id + ': not listed');
  if (process.argv.includes('--unique') && shared.length) faults.push(sharedN + ' papers share ' + shared.length + ' addresses: a Finder step does not tell them apart');
  /* MANY AT ONCE (--jobs, nightly paper-walk.yml walks every paper in under an hour): pages share one browser, each its own context. */
  /* A WALK IN PARTS, THE HIDDEN FIRST (30 Dec: the walk of every paper was killed at 45 minutes, run after run, before its one file was kept, so
     the deploy hid 1,989 papers by a 26 Dec walk, about 41,000 questions): --first FILE (the hidden list as the walk began) puts its papers
     first, the rest by seed; --part k/n walks the k-th of n slices of that order. Each part writes the hidden file (its walked papers' entries
     replaced, the rest carried from --prev, the last part's file) and the workflow keeps it at once, so a killed walk has still cleared them. */
  const FIRST = (f => { try { return new Set(Object.keys(JSON.parse(fs.readFileSync(f, 'utf8')).failed || {})); } catch (e) { return new Set(); } })(arg('--first', ''));
  const PART = (arg('--part', '') || '').split('/').map(Number).filter(x => x > 0), PARTS = PART.length === 2;
  const parted = l => { if (!PARTS) return l; const o = l.filter(p => FIRST.has(p.id)).concat(l.filter(p => !FIRST.has(p.id))), n = PART[1], k = PART[0], w = Math.ceil(o.length / n);
    return o.slice((k - 1) * w, k * w); };
  const walk = parted(ids.length ? must : list), JOBS = +arg('--jobs', 1), classes = {}, cls = (k, id, why) => { (classes[k] = classes[k] || []).push(id + (why ? ': ' + why : '')); };
  let next = 0, passed = 0, done = 0; const res = {};
  /* THE REPORT, BY FAULT CLASS (--report FILE, markdown: the nightly issue's body; --classes FILE, this part's tally, joined with the other
     parts' by tools/walk-report.js): written at the end, and when the walk is stopped, for the papers walked so far (tools/lib/walk-report.js) */
  const tally = (list, stopped) => { const seen = list.filter(p => res[p.id]), C = stopped ? {} : classes;
    if (stopped) seen.forEach(p => res[p.id].C.forEach(([k, id, why]) => { (C[k] = C[k] || []).push(id + (why ? ': ' + why : '')); }));
    const T = { passed: seen.filter(p => !res[p.id].F.length).length, walked: seen.length, listed: papers.length, when: new Date().toISOString().slice(0, 16) + 'Z', base, stopped, classes: C };
    if (arg('--report', '')) fs.writeFileSync(arg('--report', ''), require('./lib/walk-report.js').md(T));
    if (arg('--classes', '')) fs.writeFileSync(arg('--classes', ''), JSON.stringify(T) + '\n'); };
  /* THE HIDDEN FILE KEPT AS THE WALK GOES (30 Dec: a walk part ran 48 minutes past its 32, its runner starved, and was killed before its one
     file was written): the rows and their checksums read once at the start; the file written for the papers walked so far after each
     paper and when the walk is stopped (SIGTERM, the step's own timeout), so a killed part still keeps what it walked */
  const KEEP = { t: null, write: () => ({}) };
  if (arg('--hidden', '') && LIVE) { const hid = arg('--hidden', ''), api = require('./lib/backend-url.js')(), J = async q => (await fetch(api + '?cards=' + q, { redirect: 'follow' })).json();
    const q = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8')), held = Array.isArray(q) ? q : q.rows || [];
    const machine = await J('machine'), rows = held.concat(Array.isArray(machine) ? machine : machine.cards || []), sums = await J('sums');
    const H = require('./lib/paper-hidden.js'), pf = arg('--prev', ''), prev = pf && fs.existsSync(pf) ? JSON.parse(fs.readFileSync(pf, 'utf8')) : null;
    /* A WALK'S ERROR HIDES NOTHING AND SHOWS NOTHING (31 Dec: 318 papers hidden by a slow backend): a paper failing only by the walk's error
       (walk-error) is left as the last walk left it, not walked; the file counts them (slow) beside the passed, so the join can refuse a part
       whose errors outnumber its passes (tools/lib/paper-hidden.js joined). tools/checks/walk-slow.js */
    KEEP.write = list => { const timed = p => res[p.id].C.length && res[p.id].C.every(x => x[0] === 'walk-error'), slow = list.filter(p => res[p.id] && timed(p)), seen = list.filter(p => res[p.id] && !timed(p)), failed = {}; seen.forEach(p => { if (res[p.id].F.length) failed[p.id] = res[p.id].C.map(x => x[0]).filter(k => k !== 'walk-error'); });
      fs.writeFileSync(hid, JSON.stringify(Object.assign(H.carried(H.made(failed, rows, sums), prev, seen.map(p => p.id)), { walked: seen.map(p => p.id), slow: slow.length, passed: seen.filter(p => !res[p.id].F.length).length })) + '\n'); return failed; }; /* the papers this walk could not see stay hidden (paper-hidden.js carried) */
    process.once('SIGTERM', () => { try { KEEP.write(walk); tally(walk, true); console.log('paper-cards: stopped after ' + done + ' paper(s); the hidden file kept for them'); } finally { process.exit(1); } }); }
  const one = async (p, slot, of) => { let r; try { r = await open(p, null, slot); } catch (e) { if (slot) { await (slot.c && slot.c.close().catch(() => {})); slot.pg = null; } if (!browser.isConnected()) browser = await chromium.launch(); r = { n: 0, ms: 0, bad: [], err: String(e && e.message || e).split('\n')[0] }; }
    const F = [], C = [], c = (k, id, why) => C.push([k, id, why]), f0 = 0, mine = [];
    if (!r.n) { F.push(p.id + ': no question card within ' + LIMIT / 1000 + ' s' + (r.step ? ' (still asked: ' + r.step + ')' : '')); mine.push('no-cards');c(r.err ? 'walk-error' : r.asking ? 'not-in-finder' : 'no-cards', p.id, r.err || (r.asking ? 'a step still asked, ' + r.asking + ' choice(s), none its own' + (r.step ? ': ' + r.step : '') : '')); }
    if (r.bad.length) { F.push(p.id + ' card shape: ' + r.bad.join('; '));c('card-shape', p.id, r.bad[0]); }
    /* A SHARED START ASKS NOTHING (live, 26 Dec: W-AT-B-animal-organ-systems' four stems, each a card of its own above its parts, counted as
       questions with no marks and no scheme, and every deploy went red): a card that shows no question number asks nothing (js/shell.js: the
       number is drawn only on a card that asks), so it is never judged for marks or a scheme; its words still are */
    const W = r.words && Object.assign(r.words.filter(x => !x.stem), { schemeOpens: r.words.schemeOpens, schemeStem: r.words.schemeStem, schemeSlow: r.words.schemeSlow }); if (r.words && r.words.some(x => x.stem && x.empty)) { F.push(p.id + ': a shared start with no words');c('empty-words', p.id, 'a shared start'); } if (W) { const e = W.filter(x => x.empty), m = W.filter(x => !x.marks && !W.some(y => y !== x && String(y.q).startsWith(x.q) && (y.q === x.q ? !!y.marks : /^[a-z.(]/.test(String(y.q).slice(String(x.q).length)) || (/^\d$/.test(String(y.q).slice(String(x.q).length)) && !!y.marks && W.filter(z => String(z.q).startsWith(x.q) && String(z.q).length === String(x.q).length + 1).length >= 2)))) /* (a shared start, "6c" over 6c(i), (ii), "5" over 5.1, or set over a one-part question of its number, AQA 7182 Nov 2020 06, asks nothing and has no marks: owner, 25 Dec) */, j = W.filter(x => x.junk.length), s = W.filter(x => x.scheme);
      if (e.length) { F.push(p.id + ': ' + e.length + ' question(s) with no words (Q' + e.map(x => x.q).join(', Q') + ')');c('empty-words', p.id, 'Q' + e.map(x => x.q).slice(0, 5).join(', Q')); }
      if (m.length) { F.push(p.id + ': ' + m.length + ' question(s) with no marks total');c('no-marks', p.id, 'Q' + m.map(x => x.q).slice(0, 5).join(', Q')); }
      const jk = {}; j.forEach(x => x.junk.forEach(h => { const k = h.split(' ')[0]; (jk[k] = jk[k] || []).push('Q' + x.q + ' ' + h.slice(k.length + 1)); }));
      Object.keys(jk).forEach(k => { F.push(p.id + ': stray ' + k + ' in ' + jk[k].length + ' question(s)');c('junk:' + k, p.id, jk[k][0]); });
      if (!s.length && NO_SCHEME_FAULT(p)) { F.push(p.id + ': no Mark scheme on any question');c('no-scheme', p.id); } else if (!s.length) console.log('  note ' + p.id + ': no question holds a key, so no Mark scheme (owner, 25 Dec: No mark scheme)');
      else { const A = W.filter(x => x.marks || m.includes(x)) /* (a shared start has no scheme of its own) */; if (s.length < A.length) { F.push(p.id + ': Mark scheme missing on ' + (A.length - s.length) + ' of ' + A.length + ' questions');c('scheme-partial', p.id, (A.length - s.length) + ' of ' + A.length); } }
      if (s.length && W.schemeOpens === false && r.words.schemeSlow) { F.push(p.id + ': its Mark scheme did not answer in time (' + r.words.schemeSlow + ')');c('walk-error', p.id, 'scheme not answered in ' + SCHEME_MS / 1000 + ' s'); }
      else if (s.length && W.schemeOpens === false) { F.push(p.id + ': its Mark scheme opened to nothing' + (r.asks && r.asks.length ? ' (its scheme asks: ' + r.asks.slice(0, 6).join('; ') + ')' : ' (no scheme asked)'));c('scheme-empty', p.id); }
      if (W.schemeStem) { F.push(p.id + ': its Mark scheme shows the question itself');c('scheme-is-stem', p.id); } }
    if (r.refusedBy && C.some(x => x[0] !== 'walk-error')) { const was = C.map(x => x[0]).join(', '); C.length = 0; F.length = 0; F.push(p.id + ': the backend refused an ask (' + r.refusedBy + '), so ' + was + ' is not judged');c('walk-error', p.id, 'refused: ' + r.refusedBy); }
    done++; res[p.id] = { F, C }; KEEP.write(walk);
    console.log('  ' + (!F.length ? 'ok  ' : 'FAIL') + ' [' + done + '/' + of + '] ' + p.id + (byAt[p.at].length > 1 ? ' (with ' + (byAt[p.at].length - 1) + ' other paper(s) at its address)' : '') + ': ' + r.n + ' card(s) in ' + (r.ms / 1000).toFixed(1) + ' s' + (F.length ? ' — ' + F.map(f => f.replace(p.id, '').replace(/^:? */, '')).join('; ') : '') + (JOBS > 1 ? '' : '  #' + p.at)); };
  const pass = async (W, J) => { next = 0; done = 0; await Promise.all([...Array(Math.max(1, J)).keys()].map(async () => { const slot = J > 1 ? {} : null; while (next < W.length) await one(W[next++], slot, W.length); if (slot && slot.c) await slot.c.close().catch(() => {}); })); };
  await pass(walk, JOBS);
  /* A SLOW NIGHT IS NOT A FAULT (live, 25 Dec: 288 "scheme opened to nothing" and 41 "no cards" of one full walk; 46 and 17 walked again):
     a paper failing only by time is walked once more, by fewer pages at once, and that walk counts. */
  const slow = walk.filter(p => res[p.id].C.some(x => /^(no-cards|scheme-empty|walk-error)$/.test(x[0])));
  if (slow.length && walk.length > 1) { console.log('  walked again, fewer at once (failed by time): ' + slow.length); await pass(slow, Math.max(1, JOBS >> 1)); }
  walk.forEach(p => { const r = res[p.id]; if (!r.F.length) passed++; faults.push(...r.F); r.C.forEach(x => cls(...x)); });
  if (shared.length) shared.forEach(g => cls('shared-address', g[0], g.length + ' papers: ' + g.slice(0, 4).join(', ')));
  /* THE REPORT, BY FAULT CLASS (--report FILE, markdown: the nightly issue's body) */
  tally(walk, false);
  /* THE PAPERS NOT TO OFFER (--hidden FILE, the nightly walk of every paper): each failing paper's classes and its rows' checksum
     (tools/lib/paper-hidden.js), read by the deploy, which offers none of them until a re-read changes their words */
  const hid = arg('--hidden', ''); if (hid && LIVE) { const failed = KEEP.write(walk);
    const file = JSON.parse(fs.readFileSync(hid, 'utf8')); if (arg('--prev', '')) console.log('paper-cards: ' + (Object.keys(file.failed).length - Object.keys(failed).length) + ' paper(s) hidden by the last walk and not walked now kept hidden');
    if (UNHIDE.size) console.log('paper-cards: ' + walk.filter(p => UNHIDE.has(p.id)).length + ' of ' + UNHIDE.size + ' paper(s) hidden by the last walk walked again; ' + walk.filter(p => UNHIDE.has(p.id) && !failed[p.id]).length + ' passed and are shown again');
    console.log('paper-cards: ' + Object.keys(failed).length + ' failing paper(s) written to ' + hid + ' (not offered until their words change); ' + (walk.length - Object.keys(failed).length) + ' shown'); }
  console.log('paper-cards: classes: ' + Object.keys(classes).map(k => k + ' ' + classes[k].length).join(', '));
  if (PLANTS) { const r = await open(list[0], 'beside'); if (!r.bad.length) faults.push('plant "beside" (the marks beside short words) was not caught'); else console.log('  plant beside: caught (' + r.bad[0] + ')'); }
  if (PLANTS) for (const plant of ['silent']) { const r = await open(list[0], plant);
    if (r.n) faults.push('plant "' + plant + '" (no words ever come) was not caught: ' + r.n + ' card(s) showed'); else console.log('  plant ' + plant + ': caught'); }
  await browser.close(); if (SB && SB.closeAll) await SB.closeAll();
  console.log('paper-cards: ' + passed + ' of ' + walk.length + ' passed. ' + (faults.length ? 'FAIL: ' + faults.slice(0, 40).join('; ') + (faults.length > 40 ? ' … and ' + (faults.length - 40) + ' more' : '') : 'every sampled past paper (' + list.length + ' of ' + papers.length + ') showed its questions'));
  return faults.length ? 1 : 0;
}
module.exports.NO_SCHEME_FAULT = NO_SCHEME_FAULT;
if (require.main === module) main().then(c => process.exit(c), e => { console.log('paper-cards: FAIL: ' + (e && e.stack || e)); process.exit(1); });
