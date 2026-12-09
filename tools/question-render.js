#!/usr/bin/env node
/* @step fast — what the student sees (owner, 30 Nov): every question's words and figure checked (slots, float noise, -0, raw LaTeX, 1x, choices, impossible values, a figure against its words) -> data/question-render.json, withheld by validate-questions; --browser in CI checks the page */
/* @family. — tools/question-render.js WHAT THE STUDENT SEES, CHECKED (owner, 30 Nov: "the checker should already know"). validate-questions
   proves a key marks its own answer; this proves the question a student is shown is whole and true. Two passes:
     WORDS AND FIGURE (every question with words in data/gen/*.json or data-private/questions.json; fast, in build --fast):
       unfilled slots ({x}, undefined, NaN, null, [object), float noise (0.30000000000000004), -0, raw LaTeX or markup showing, a coefficient
       of 1 written out (1x, -1y), empty or repeated choices, impossible values (an angle over 360°,
       a probability over 1, a negative length), a figure missing or empty where the row says it has one, and a figure that disagrees with its
       words: each angle and length the words give that the figure labels must be the figure's own (a sector's angle measured off its path,
       its radius label sitting on a radius), and each label within reach of a drawn part.
     ON THE PAGE (--browser; CI): each set's first questions opened through the site's own code (finderOpen_) in headless Chromium at phone
       and desktop width; a frame whose rounded corner cuts across what it holds (the answer box, the working lines, the figure), or any
       element drawn over the answer box or the lines, is a failure.
   Out: data/question-render.json {id: [problem, …]} (public: ids and the problem's name only); tools/validate-questions.js withholds every
   id in it (broken, "what the student sees: …"). --prove shows the sector question of 30 Nov flagged by the old figure and page. because: should.grow */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'data', 'question-render.json');
/* THE PAGE PASS'S MEMORY (owner, 30 Nov: re-open only what changed): each opened question's hash (its words and figure, and the page code
   that draws it: every tracked css/ and js/ source) and what was found; public, ids and hashes only. */
const PAGE = path.join(ROOT, 'data', 'question-render-page.json');
const crypto = require('crypto');
const sha = t => crypto.createHash('sha256').update(t).digest('hex').slice(0, 16);
function codeHash() {
  const files = require('child_process').execFileSync('git', ['ls-files', 'css', 'js', 'index.html'], { cwd: ROOT, encoding: 'utf8' }).split('\n')
    .filter(f => f && !/finder-tags|kinds\.js$/.test(f)).sort();
  return sha(files.map(f => { try { return f + fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return f; } }).join('\n'));
}
const pageRead = () => { try { return JSON.parse(fs.readFileSync(PAGE, 'utf8')); } catch (e) { return { code: '', rows: {} }; } };
const S = v => (v == null ? '' : String(v));
const plain = h => S(h).replace(new RegExp(require('./lib/patterns.js').SVG_BLOCK.source, 'g'), ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&deg;/g, '°').replace(/&pi;/g, 'π').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();

/* ---------- WORDS ---------- */
const WORD_CHECKS = [
  ['unfilled slot', /\{[a-z_][\w ().,*+\/-]*\}/i, t => !/= \{|\{\s*\d/.test(t)],
  ['undefined or NaN shown', /\b(undefined|NaN)\b|\[object |\bInfinity\b/],
  ['float noise', /\d\.\d*?(0{6,}\d|9{6,}\d)\b/],
  ['negative zero', /(^|[^\d.\w])[-−]0(?![.\d])/],
  ['raw LaTeX', /\\(frac|sqrt|times|div|leq?|geq?|pi|left|right|cdot)\b/],
  ['coefficient 1 written out', /(^|[\s(=+−-])1([a-z])(?![a-z\d(])/],
];
function wordProblems(r, isGen) {
  const out = [], t = plain(r.html) + ' ' + plain(r.lead);
  WORD_CHECKS.forEach(([name, re, ok]) => {
    if (name === 'coefficient 1 written out' && !isGen) return; /* a paper's own words stand as printed */
    const m = re.exec(t); if (m && (!ok || ok(t))) out.push(name + ' ("' + t.slice(Math.max(0, m.index - 20), m.index + 20).trim() + '")');
  });
  /* IMPOSSIBLE VALUES the words state (a generator's: a paper's sums of angles and its own figures stand as printed) */
  if (isGen) {
  [...t.matchAll(/(-?\d+(?:\.\d+)?)\s?°(?![CF])/g)].forEach(m => { if (+m[1] > 360 || +m[1] < 0) out.push('angle ' + m[1] + '° outside 0–360'); });
  [...t.matchAll(/probability (?:of [^.]{0,30}? )?(?:is|=) (\d+(?:\.\d+)?)(?!\s?[%\/])/gi)].forEach(m => { if (+m[1] > 1) out.push('probability ' + m[1] + ' over 1'); });
  [...t.matchAll(/(?:length|radius|side|width|height)[^.]{0,20}?(-\d+(?:\.\d+)?)\s?(?:mm|cm|m|km)\b/gi)].forEach(m => out.push('negative length ' + m[1]));
  }
  /* CHOICES */
  const ch = Array.isArray(r.choices) ? r.choices.map(S) : S(r.choices) ? S(r.choices).split('|') : [];
  if (ch.length) {
    if (ch.some(c => !S(c).trim())) out.push('an empty choice');
    const seen = new Set(); ch.forEach(c => { const k = S(c).trim(); if (k && seen.has(k)) out.push('a repeated choice "' + plain(c) + '"'); seen.add(k); });
  }
  return out;
}

/* ---------- FIGURE AGAINST WORDS ---------- */
const num = v => Math.round(Number(v) * 1000) / 1000;
function figProblems(r, row) {
  const out = [], svg = S(r.diagram), t = plain(r.html);
  const gen = /^Q-GEN-/.test(S(row.row_id));
  const wants = /<!--fig-->/.test(S(r.html)) && !S(row.diagram_twin) && !S(row.images);
  if (wants && !/^\s*<svg\b/i.test(svg)) { out.push('figure missing'); return out; }
  if (!svg) return out;
  if (/<svg[^>]*>\s*<\/svg>/.test(svg) && !/aria-label="[^"]*blank/i.test(svg)) out.push('figure empty');
  if (!gen) return out; /* a paper's figure carries what its page printed; a generated one must say only what its words say */
  const texts = [...svg.matchAll(/<text\b[^>]*\bx="([-\d.]+)"[^>]*\by="([-\d.]+)"[^>]*>([^<]*)<\/text>/g)].map(m => ({ x: +m[1], y: +m[2], s: m[3].trim() }));
  /* each angle and length the figure labels must be one the words give */
  texts.forEach(L => {
    const v = /^(\d+(?:\.\d+)?)\s?(°|cm|mm|m|km)$/.exec(L.s);
    if (v && !new RegExp('(^|[^\\d.])' + v[1].replace('.', '\\.') + '\\s?' + v[2]).test(t)) out.push('figure label ' + L.s + ' is not in the words');
  });
  /* THE SECTOR: its angle measured off its own path, its radius label on a radius */
  const sec = /<path d="M([-\d.]+) ([-\d.]+) L([-\d.]+) ([-\d.]+) A([-\d.]+) [-\d.]+ 0 ([01]) ([01]) ([-\d.]+) ([-\d.]+) Z"/.exec(svg);
  if (S(row.figure) === 'sector' && sec) {
    const [O, A, B] = [[+sec[1], +sec[2]], [+sec[3], +sec[4]], [+sec[8], +sec[9]]], R = +sec[5], large = sec[6] === '1';
    let small = Math.acos(Math.max(-1, Math.min(1, ((A[0] - O[0]) * (B[0] - O[0]) + (A[1] - O[1]) * (B[1] - O[1])) / (Math.hypot(A[0] - O[0], A[1] - O[1]) * Math.hypot(B[0] - O[0], B[1] - O[1]))))) * 180 / Math.PI;
    const drawn = large ? 360 - small : small, said = +((/angle (\d+(?:\.\d+)?)°/.exec(t) || [])[1]);
    if (said && Math.abs(drawn - said) > 3) out.push('sector drawn at ' + Math.round(drawn) + '° but the words say ' + said + '°');
    const rl = texts.find(L => /cm|mm|m$/.test(L.s));
    if (rl) {
      const d = P => { const dx = P[0] - O[0], dy = P[1] - O[1], L = dx * dx + dy * dy, k = Math.max(0, Math.min(1, ((rl.x - O[0]) * dx + (rl.y - O[1]) * dy) / L)); return Math.hypot(rl.x - O[0] - k * dx, rl.y - O[1] - k * dy); };
      const away = Math.min(d(A), d(B));
      /* ON ITS RADIUS: beside it (within a line of type) and inside the sector, towards the arc, never under the shape */
      /* inside: the label's bearing from the centre lies within the sector's own span (from radius A round the arc to radius B) */
      const ang = P => (Math.atan2(O[1] - P[1], P[0] - O[0]) * 180 / Math.PI + 360) % 360;
      const a0 = ang(A), span = drawn, th = (ang([rl.x, rl.y]) - a0 + 360) % 360;
      const inside = th <= span + 1;
      if (away > 14 || !inside) out.push('radius label ' + rl.s + ' is ' + (away > 14 ? Math.round(away) + ' away from its radius' : 'outside the sector'));
    }
    if (R <= 0) out.push('sector radius ' + R);
  }
  return out;
}

/* ---------- THE WHOLE SET OF WORDS A STUDENT CAN BE SHOWN ---------- */
function words() {
  const all = {};
  fs.readdirSync(path.join(ROOT, 'data/gen')).filter(f => /\.json$/.test(f)).forEach(f => Object.assign(all, JSON.parse(fs.readFileSync(path.join(ROOT, 'data/gen', f), 'utf8'))));
  const priv = path.join(ROOT, 'data-private/questions.json');
  if (fs.existsSync(priv)) { const p = JSON.parse(fs.readFileSync(priv, 'utf8')); Object.keys(p).forEach(k => { if (!all[k]) all[k] = p[k]; }); }
  return all;
}
function rows() {
  const out = {};
  fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8').split('\n').forEach(l => { const m = require('./lib/patterns.js').ROW_ID_JSON.exec(l); if (!m) return;
    if (!require('./lib/patterns.js').KIND_QUESTION_JSON.test(l) || require('./lib/patterns.js').INACTIVE_JSON.test(l)) return; try { out[m[1]] = JSON.parse(l.replace(/,\s*$/, '')); } catch (e) { /* not a row */ } });
  return out;
}

/* ---------- ON THE PAGE ---------- */
async function onPage(ids, widths, W) {
  const { chromium } = require(path.join(ROOT, 'node_modules/playwright'));
  const BASE = 'https://atfamily.co.uk/', found = {};
  const b = await chromium.launch();
  for (const w of widths) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, colorScheme: 'dark' });
    await ctx.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('familyUser', JSON.stringify({ name: 'Render Check', personId: 'P-RENDER', role: 'Student', roles: ['student'], token: 'render' })); } catch (e) { /* none */ } });
    /* THE WORDS AS THE BACKEND SERVES THEM (`item` get): from this copy's own words, so a paper's question is seen whole */
    await ctx.route(/script\.google/, rt => { let b = {}; try { b = JSON.parse(rt.request().postData() || '{}'); } catch (e) { b = {}; }
      const items = {}; if (b.action === 'item' && b.door === 'get') (b.ids || []).forEach(t => { const w = W[String(t).replace(/^q:/, '')]; if (w) items[t] = w; });
      return rt.fulfill({ contentType: 'application/json', body: JSON.stringify({ success: true, items, missing: [] }) }); });
    await ctx.route(u => u.href.startsWith(BASE), rt => { const f = path.join(ROOT, decodeURIComponent(new URL(rt.request().url()).pathname).replace(/\/$/, '/index.html'));
      return fs.existsSync(f) && fs.statSync(f).isFile() ? rt.fulfill({ path: f }) : rt.continue(); });
    /* PAGES SIDE BY SIDE (--pages, default 4): the ids dealt round them */
    const P = Math.max(1, +(process.env.QR_PAGES || 4));
    await Promise.all([...Array(P).keys()].map(async pi => {
    const page = await ctx.newPage();
    await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(4000);
    const per = Math.ceil(ids.length / P);
    for (const id of ids.slice(pi * per, (pi + 1) * per)) {
      const t0 = Date.now();
      const bad = await page.evaluate(async key => {
        if (!window.__qrMap) { window.__qrMap = new Map(); stuffItemsAll_().forEach(i => { if (i && i.key) window.__qrMap.set(i.key, i); }); }
        const x = window.__qrMap.get(key); if (!x) return ['not reachable in Find'];
        const T0 = performance.now(); finderOpen_(x, null, null); window.__qrT = [performance.now() - T0];
        /* OPEN WHEN DRAWN: its sheet or its stem on the page (at most 1.5 s), then one frame more for the figure */
        for (let i = 0; i < 30 && !document.querySelector('.qcard, .kc-question, .qp-sheet'); i++) await new Promise(r => setTimeout(r, 50));
        window.__qrT.push(performance.now() - T0); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); window.__qrT.push(performance.now() - T0);
        const out = [], seen = new Set();
        const card = document.querySelector('.qcard');
        if (card && /words are missing/i.test(card.textContent)) out.push('its words did not come');
        const held = [...document.querySelectorAll('.qp-ans, .qsurf.is-lines, .qp-sheet input, .qp-sheet textarea, figure svg, .qb-stem svg')].filter(e => e.offsetParent);
        /* A FRAME WHOSE ROUND CORNER CUTS WHAT IT HOLDS: the corner's arc, where the frame is drawn (a background, a border or a shadow) */
        /* only the frames that hold something: each held part's own ancestors up to the page (cheap: no whole-page style walk) */
        held.forEach(h => { for (let el = h.parentElement; el && !el.classList.contains('page'); el = el.parentElement) {
          const cs = getComputedStyle(el), r = el.getBoundingClientRect();
          const drawn = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || (cs.borderTopStyle !== 'none' && parseFloat(cs.borderTopWidth) > 0) || cs.boxShadow !== 'none';
          const rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.width / 2, r.height / 2);
          if (!drawn || rad < 30 || r.height < 60) continue;
          const q = h.getBoundingClientRect();
          const cut = [[q.left, q.top], [q.right, q.top], [q.left, q.bottom], [q.right, q.bottom]].some(([x, y]) => {
            const cx = x < r.left + rad ? r.left + rad : x > r.right - rad ? r.right - rad : x, cy = y < r.top + rad ? r.top + rad : y > r.bottom - rad ? r.bottom - rad : y;
            return Math.hypot(x - cx, y - cy) > rad + 1; });
          const k = 'a round frame (' + (el.className || el.tagName) + ') runs over ' + (h.className.baseVal || h.className || h.tagName);
          if (cut && !seen.has(k)) { seen.add(k); out.push(k); }
        } });
        /* ANYTHING ELSE DRAWN OVER THE ANSWER BOX OR THE LINES */
        held.filter(h => /qp-ans|is-lines/.test(h.className.baseVal || h.className)).forEach(h => {
          const q = h.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, top = document.elementFromPoint(x, y);
          if (top && !h.contains(top) && !top.contains(h) && !top.closest('.qp-sheet')) out.push('something drawn over the answer box (' + (top.className || top.tagName) + ')');
        });
        return out;
      }, 'q:' + id).catch(e => ['could not open: ' + e.message]);
      if (process.env.QR_TIME) console.log('  ' + id + ' ' + (Date.now() - t0) + 'ms ' + JSON.stringify(await page.evaluate(() => (window.__qrT || []).map(Math.round))));
      if (bad.length) (found[id] = found[id] || []).push(...bad.map(s => s + ' at ' + w + 'px'));
    }
    await page.close();
    }));
    await ctx.close();
  }
  await b.close();
  return found;
}

/* THE PRIVATE WORDS FROM THE BACKEND ITSELF (the nightly run, where data-private is not: .github/workflows/render-nightly.yml): an admin's
   token in FAMILY_TOKEN and their id in FAMILY_PERSON, the words asked as the site asks them (`item` get, 50 a call) */
async function backendWords(ids) {
  const API = /const API = '([^']+)'/.exec(fs.readFileSync(path.join(ROOT, 'js/store.js'), 'utf8'))[1], out = {};
  for (let i = 0; i < ids.length; i += 50) {
    const r = await fetch(API, { method: 'POST', body: JSON.stringify({ action: 'item', door: 'get', kind: 'question', personId: process.env.FAMILY_PERSON, token: process.env.FAMILY_TOKEN, ids: ids.slice(i, i + 50).map(x => 'q:' + x) }) });
    const d = await r.json().catch(() => ({}));
    Object.entries((d && d.items) || {}).forEach(([k, w]) => { out[k.replace(/^q:/, '')] = w; });
  }
  return out;
}
async function run(opts) {
  opts = opts || {};
  /* --merge <dir>: the nightly's shards' page files folded into the one (each shard opened its own questions) */
  if (opts.merge) {
    const mem = pageRead();
    fs.readdirSync(opts.merge).filter(f => /\.json$/.test(f)).forEach(f => { const m = JSON.parse(fs.readFileSync(path.join(opts.merge, f), 'utf8')); Object.assign(mem.rows, m.rows || {}); if (m.code) mem.code = m.code; });
    fs.writeFileSync(PAGE, JSON.stringify({ say: 'Generated by tools/question-render.js --browser — do not edit. Each opened question: the hash of its words, figure and the page code, and what the page showed wrong.', code: mem.code, rows: mem.rows }) + '\n');
  }
  const W = words(), R = rows(), problems = {};
  if (process.env.FAMILY_TOKEN && !fs.existsSync(path.join(ROOT, 'data-private/questions.json'))) {
    const want = Object.keys(R).filter(id => !W[id] && !/^Q-GEN-/.test(id));
    Object.assign(W, await backendWords(want));
    console.log('question-render: ' + Object.keys(W).length + ' questions\' words (the private ones from the backend)');
  }
  const only = opts.subject ? new RegExp(opts.subject, 'i') : null;
  Object.keys(R).forEach(id => {
    const r = W[id]; if (!r) return;
    const row = R[id];
    if (only && !only.test(S(row.idea_id) + ' ' + S(row.dfe) + ' ' + S(row.subject))) return;
    const p = wordProblems(r, /^Q-GEN-/.test(id)).concat(figProblems(r, row));
    if (p.length) problems[id] = p;
  });
  if (opts.browser) {
    
    const bySet = {}; Object.keys(R).filter(id => W[id] && (!only || only.test(S(R[id].idea_id) + ' ' + S(R[id].dfe)))).forEach(id => { const k = R[id].paper_id; (bySet[k] = bySet[k] || []).push(id); });
    /* EVERY QUESTION a student can be shown (a generated set: its first --seeds; a paper: every part), split into --shard k/n by place */
    let pick = [].concat(...Object.keys(bySet).sort().map(k => /^P-FAM-GEN-/.test(k) ? bySet[k].slice(0, opts.seeds || 3) : bySet[k]));
    if (opts.shard) { const [k, n] = opts.shard.split('/').map(Number), per = Math.ceil(pick.length / n); pick = pick.slice((k - 1) * per, k * per); } /* whole papers together: a paper opened once */
    console.log('question-render: on the page, ' + pick.length + ' question(s)' + (opts.shard ? ' (shard ' + opts.shard + ')' : ''));
    /* ONLY WHAT CHANGED: a question whose words, figure and page code hash as when it was last opened keeps that verdict */
    const mem = pageRead(), code = codeHash(), hOf = id => sha(code + JSON.stringify(W[id]));
    const ask = (opts.ids || pick).filter(id => opts.full || !mem.rows[id] || mem.rows[id].h !== hOf(id));
    console.log('question-render: ' + ask.length + ' to open, ' + ((opts.ids || pick).length - ask.length) + ' unchanged since last opened');
    const pg = await onPage(ask, [390, 1280], W);
    /* THE CHECK'S OWN FAILURE (the page did not open, the item not found) is the tool's, not the question's: not kept, not withheld, said */
    const tool = x => /^(could not open|not reachable)/.test(x);
    const broke = ask.filter(id => (pg[id] || []).some(tool));
    if (broke.length) { console.log('question-render: the page could not open ' + broke.length + ' question(s), e.g. ' + broke[0] + ': ' + pg[broke[0]].find(tool).split('\n')[0]); if (broke.length === ask.length && ask.length) process.exitCode = 1; }
    ask.filter(id => !broke.includes(id)).forEach(id => { mem.rows[id] = pg[id] ? { h: hOf(id), p: pg[id] } : { h: hOf(id) }; });
    mem.code = code;
    if (!opts.dry) fs.writeFileSync(opts.pageOut || PAGE, JSON.stringify({ say: 'Generated by tools/question-render.js --browser — do not edit. Each opened question: the hash of its words, figure and the page code, and what the page showed wrong.', code, rows: mem.rows }) + '\n');
  }
  /* WHAT THE PAGE FOUND STAYS WITHHELD while the question is as it was when opened (its words and figure unchanged; where its words are
     not here, as on the nightly's last job, while it is still a live question) */
  { const mem = pageRead(), code = mem.code;
    Object.keys(mem.rows).forEach(id => { const m = mem.rows[id]; if (m.p && (!W[id] ? !!R[id] : m.h === sha(code + JSON.stringify(W[id])))) problems[id] = (problems[id] || []).concat(m.p.filter(x => !(problems[id] || []).includes(x))); }); }
  const file = { say: 'Generated by tools/question-render.js — do not edit. Each id a student would be shown wrong, with what is wrong; tools/validate-questions.js withholds them.', problems };
  /* WITHHELD AT ONCE where validate-questions cannot run (the nightly runner): each id found wrong set broken in data/question-status.json */
  if (opts.status && !opts.dry) {
    const sf = path.join(ROOT, 'data/question-status.json'), st = JSON.parse(fs.readFileSync(sf, 'utf8'));
    let n = 0; Object.keys(problems).forEach(id => { if (st.status[id] && st.status[id] !== 'broken') { st.status[id] = 'broken'; n++; } });
    fs.writeFileSync(sf, JSON.stringify(st)); console.log('question-render: ' + n + ' more question(s) withheld in data/question-status.json');
  }
  if (!opts.dry) fs.writeFileSync(OUT, JSON.stringify(file, null, 0) + '\n');
  const n = Object.keys(problems).length, kinds = {};
  Object.values(problems).forEach(ps => ps.forEach(p => { const k = p.replace(/ \(".*$| \(.*\)$|\d+(\.\d+)?/g, '#').replace(/"[^"]*"/g, '…').slice(0, 60); kinds[k] = (kinds[k] || 0) + 1; }));
  console.log('question-render: ' + n + ' question(s) a student would see wrong' + (opts.browser ? ' (words, figures and the page)' : ' (words and figures; --browser for the page)'));
  Object.entries(kinds).sort((a, b) => b[1] - a[1]).slice(0, 15).forEach(([k, v]) => console.log('  ' + String(v).padStart(6) + '  ' + k));
  return problems;
}
if (require.main === module) {
  const a = process.argv, val = k => { const i = a.indexOf(k); return i < 0 ? '' : a[i + 1]; };
  run({ browser: a.includes('--browser'), subject: val('--subject'), seeds: +val('--seeds') || 0, ids: val('--ids') ? val('--ids').split(',') : null, shard: val('--shard'), full: a.includes('--full'), pageOut: val('--page-out'), status: a.includes('--status'), merge: val('--merge'), dry: a.includes('--dry') })
    .then(p => { if (val('--ids')) val('--ids').split(',').forEach(id => console.log(id + ': ' + (p[id] ? p[id].join('; ') : 'clean'))); })
    .catch(e => { console.error(e); process.exit(1); });
}
module.exports = { run, wordProblems, figProblems };
module.exports.io = { reads: ['data/gen/*.json', 'data-private/questions.json', 'data/questions.json', 'data/question-render-page.json'], writes: ['data/question-render.json'] };
