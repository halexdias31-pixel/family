#!/usr/bin/env node
/* @family. — tools/spot-sample.js THE ODDEST QUESTIONS, BESIDE THEIR PAPER (owner, 21 Dec: "test the strangest looking questions ... that should be
   systematized"). A manual tool and the last step of every papers run (.github/workflows/papers.yml, an artifact only, never a failure): from a set of
   papers it picks the questions most likely to come out wrong, by what their public cards say (a figure, something to draw, a table, many parts,
   many marks, a science diagram, notation-heavy topics) plus a few at random per source, and writes for each a pair: the live card as a phone
   shows it (Playwright, 390 px, scale 1) and the region of its source PDF the question sits in (pdftoppm). A person, or Claude, looks at the pairs.
     node tools/spot-sample.js [--papers "<paper id> …"] [--packs <dir>] [--source "<company>"] [--n 40] [--random 2] [--out <dir>] [--only "<row id> …"]
   Default papers: those in the last import's packs (--packs: the *.sent files, paper ids), else every paper. Cards: data/machine/cards.json (the
   papers run reads it first), else the Ledger's public `?cards=machine`. Out: <out>/<n>-card.png, <n>-paper.png, index.json [{ id, paper, why, card, paper_png }].
   No words are written but the pictures; the out folder is scratch (never committed). */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.resolve(arg('out', path.join(require('os').tmpdir(), 'spot-sample'))), N = +arg('n', 40), RND = +arg('random', 2);
const SITE = process.env.LIVE_SITE || ('https://' + fs.readFileSync(path.join(ROOT, 'CNAME'), 'utf8').trim() + '/');
const API = require('./live-check.js').apiUrl(), M = require('./lib/paper-maths.js'), PDFT = require('./lib/pdf-text.js');
const ANY = (s => { const f = o => { if (o && typeof o === 'object') for (const k of Object.keys(o)) { if (k === 'doesnt-matter' && typeof o[k] === 'string') return o[k]; const r = f(o[k]); if (r) return r; } return ''; }; return f(s); })(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8'))); /* the site's own words for no choice */

/* WHAT MAKES A QUESTION ODD, read from its public card alone (weights: the likelier a fault, the higher) */
const ODD = [
  [r => /\bdiagram\b/.test(r.lib_has || ''), 4, 'a figure'],
  [r => /loci|locus|construct|bisector|transform|reflect|rotat|enlarg|translat|graph|plot|sketch|draw|histogram|box plot|cumulative|scatter|tree diagram|venn|bearing|vector/i.test(r.topics || r.worksheet || ''), 4, 'something drawn'],
  [r => /iterat|sequence|subscript|surd|indices|index|fraction|standard form|recurring|algebraic|quadratic|simultaneous|inequalit|function/i.test(r.topics || r.worksheet || ''), 3, 'notation-heavy'],
  [r => /table|frequency|two-way|averages from/i.test(r.topics || r.worksheet || ''), 2, 'a table'],
  [r => !!r.part, 1, 'a part'],
  [r => +r.marks >= 4, 2, 'many marks'],
  [r => /biology|chemistry|physics|science/i.test(r.subject || ''), 2, 'science'],
];
function cardsAll() {
  const f = path.join(ROOT, 'data/machine/cards.json');
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'));
  return JSON.parse(execFileSync('curl', ['-sSfL', API + '?cards=machine'], { encoding: 'utf8', maxBuffer: 1 << 30 }));
}
function pick(cards) {
  /* a board's paper has no address on its card: its question paper's address is the chain's (data/settings/curriculum, as the reader reads it) */
  let qp = new Map(); try { qp = new Map(require('./gen/paper-pdfs.js').chainOf('england').papers.filter(x => x.role === 'qp').map(x => [x.paper_id, x.url])); } catch (e) { /* worksheets only */ }
  const docs = new Map(cards.filter(c => c.kind === 'document').map(d => [d.paper_id, Object.assign({}, d, { source_url: d.source_url || qp.get(d.paper_id) || '' })]));
  let want = arg('papers', '').split(/\s+/).filter(Boolean);
  const packs = arg('packs', ''); if (!want.length && packs && fs.existsSync(packs)) fs.readdirSync(packs).filter(f => f.endsWith('.sent')).forEach(f => { try { want.push(...Object.keys(JSON.parse(fs.readFileSync(path.join(packs, f), 'utf8')))); } catch (e) { /* none */ } });
  const src = arg('source', ''), only = new Set(arg('only', '').split(/\s+/).filter(Boolean)), W = new Set(want);
  let qs = cards.filter(c => c.kind === 'question' && String(c.active) !== 'False' && docs.has(c.paper_id) && docs.get(c.paper_id).source_url);
  if (only.size) qs = qs.filter(q => only.has(q.row_id)); else { if (W.size) qs = qs.filter(q => W.has(q.paper_id)); if (src) qs = qs.filter(q => new RegExp(src, 'i').test(docs.get(q.paper_id).company || '')); }
  const doc = q => docs.get(q.paper_id), scored = qs.map(q => { const d = Object.assign({}, doc(q), q), why = ODD.filter(o => o[0](d)); return { q, d, score: why.reduce((a, o) => a + o[1], 0) + Math.random() * 0.5, why: why.map(o => o[2]) }; });
  if (only.size) return scored;
  const byPaper = new Map(), out = [];
  /* the top N, at most three from one paper (so one odd sheet does not fill the pack) */
  scored.sort((a, b) => b.score - a.score).forEach(s => { const n = byPaper.get(s.q.paper_id) || 0; if (out.length < N && n < 3) { out.push(s); byPaper.set(s.q.paper_id, n + 1); } });
  /* and a few at random per source and board */
  const by = {}; scored.filter(s => !out.includes(s)).forEach(s => { const k = (s.d.company || '') + '|' + (s.d.exam_board || ''); (by[k] = by[k] || []).push(s); });
  Object.values(by).forEach(l => { for (let i = 0; i < RND && l.length; i++) { const s = l.splice(Math.floor(Math.random() * l.length), 1)[0]; s.why = ['random']; out.push(s); } });
  return out;
}
/* THE PAPER'S REGION: the page where the question's number stands at the left margin (in order through the paper), down to the next number */
function paperRegion(d, q, file, png) {
  const qn = String(q.question), next = String(+qn + 1);
  const xh = PDFT.pdftotext(file, ['-bbox'], { maxBuffer: 1 << 28 }), sizes = [...String(xh).matchAll(/<page width="([\d.]+)" height="([\d.]+)"/g)];
  const pages = M.bboxPages(xh).map((words, i) => ({ w: +((sizes[i] || [])[1] || 595), h: +((sizes[i] || [])[2] || 842), words }));
  const num = (w, n) => w.x0 < 70 && (w.t === n || w.t === n + '.' || w.t === n + ')' || w.t === '0' + n || w.t === 'Q' + n);
  /* IN ORDER THROUGH THE PAPER, PAST ITS COVER (a board's cover holds a mark grid and instructions whose numbers stood for question 1): each number
     from 1 is found after the one before, starting on the first page that is not a cover */
  const cover = pg => pages.length > 2 && /candidate|instructions|information for candidates|do not open/i.test(pg.words.map(x => x.t).join(' '));
  let at = { page: cover(pages[0]) ? 1 : 0, y: 0 }, ok = true;
  for (let k = /^\d+$/.test(qn) ? 1 : +qn; ok && k <= +qn; k++) { let f = null;
    for (let i = at.page; i < pages.length && !f; i++) { const w = pages[i].words.find(x => num(x, String(k)) && (i > at.page || x.y0 > at.y)); if (w) f = { page: i, y: w.y0 }; }
    if (f) at = f; else ok = false; }
  if (!ok) { at = null; for (let i = 0; i < pages.length && !at; i++) { const w = pages[i].words.find(x => num(x, qn)); if (w) at = { page: i, y: w.y0 }; } }
  if (!at) at = { page: 0, y: 0 };
  const P = pages[at.page], nx = P.words.find(x => num(x, next) && x.y0 > at.y), y0 = Math.max(0, at.y - 12), y1 = nx ? nx.y0 - 4 : P.h, r = 120 / 72;
  execFileSync('pdftoppm', ['-png', '-singlefile', '-r', '120', '-f', String(at.page + 1), '-l', String(at.page + 1), '-x', '0', '-y', String(Math.round(y0 * r)), '-W', String(Math.round(P.w * r)), '-H', String(Math.round((y1 - y0) * r)), file, png.replace(/\.png$/, '')]);
  return { page: at.page + 1, found: !!at.y };
}
/* THE LIVE CARD: the site's own address of its facets, then the question's own values (its paper, number, part) chosen, else the first choice */
async function cardShot(br, s, png) {
  const pg = await br.newPage({ viewport: { width: 390, height: 900 }, deviceScaleFactor: 1 });
  try {
    /* THE CARD'S OWN ADDRESS FIRST (a walk through the choices could not reach Corbett or a board's paper): its paper as the site names it
       (js/view.js paperName_, the board said for a publisher's sheet), its number and part; the walk below only where that shows no card */
    const nm = String(s.d.name || '').replace(/ \u2014 .*$/, ''), b = String(s.d.exam_board || '').trim(), mk = String(s.d.company || '').trim();
    const direct = new URLSearchParams({ type: 'Task', category: 'Questions', subject: s.d.subject || '', paperId: b && mk && mk.indexOf(b) < 0 && b.indexOf(mk) < 0 && nm.indexOf('(' + b + ')') < 0 ? nm + ' (' + b + ')' : nm, question: String(s.q.question) });
    if (s.q.part) direct.set('part', String(s.q.part));
    await pg.goto(SITE + '#' + direct.toString(), { waitUntil: 'load' });
    for (let k = 0; k < 25 && !(await pg.locator('article.card').count()); k++) await pg.waitForTimeout(1000);
    if (await pg.locator('article.card').count()) { await pg.waitForTimeout(4000); await pg.screenshot({ path: png, fullPage: true }); return await pg.evaluate(() => location.hash); }
    /* AN ADDRESS THE SITE DROPS (its paper is not among the shown: withheld, tools/lib/library-schema.js) is said as withheld, never walked to another card */
    if (!new URLSearchParams(String(await pg.evaluate(() => location.hash)).slice(1)).get('paperId')) { await pg.screenshot({ path: png, fullPage: true }); return 'withheld'; }
    const p = new URLSearchParams({ type: 'Task', category: 'Questions', subject: s.d.subject || '', madeBy: s.d.company === 'Corbett Maths' ? 'Corbettmaths' : (s.d.company || '') });
    await pg.goto(SITE + '#' + p.toString(), { waitUntil: 'load' }); await pg.waitForTimeout(15000);
    const want = [s.d.name, s.d.worksheet, String(s.q.question), s.q.part ? String(s.q.part) : '', s.q.marks ? 'of ' + s.q.marks : '', s.d.exam_board, s.d.year, s.d.level, s.d.paper_code, 'Question'].concat(String(s.d.key_stage || '').split(/,\s*/).reverse()).filter(Boolean).map(String);
    /* a choice tapped once is not tapped again (one that changes nothing is passed over for the next) */
    const dead = new Set();
    for (let k = 0; k < 16 && !(await pg.locator('article.card').count()); k++) {
      const bs = pg.locator('#s-stuff > p.chips:not(:first-child) button'), texts = (await bs.allTextContents()).map(t => t.trim());
      if (process.env.SPOT_DEBUG) console.log('  choices: ' + texts.slice(0, 12).join(' / '));
      if (!texts.length) break;
      const bare = t => String(t).split(' (')[0].trim().toLowerCase(); /* "Iteration (AQA)" is the facet's "Iteration" */
      const ok = t => t !== ANY && !dead.has(t);
      let i = -1; for (const w of want) { i = texts.findIndex(t => ok(t) && (t === w || bare(t) === bare(w))); if (i >= 0) break; } if (i < 0) i = texts.findIndex(ok); if (i < 0) break;
      await bs.nth(i).click(); await pg.waitForTimeout(2500); dead.add(texts[i]); /* each choice tapped once */
    }
    for (let k = 0; k < 20 && !(await pg.locator('article.card').count()); k++) await pg.waitForTimeout(1000);
    await pg.waitForTimeout(5000); await pg.screenshot({ path: png, fullPage: true });
    return await pg.evaluate(() => location.hash);
  } finally { await pg.close(); }
}
async function main() {
  fs.mkdirSync(OUT, { recursive: true }); const pdfs = path.join(OUT, 'pdf'); fs.mkdirSync(pdfs, { recursive: true });
  const list = pick(cardsAll()), index = [];
  const { chromium } = require(path.join(ROOT, 'node_modules/playwright')), br = await chromium.launch();
  for (const [i, s] of list.entries()) {
    const n = String(i + 1).padStart(3, '0'), item = { id: s.q.row_id, paper: s.q.paper_id, why: s.why, card: n + '-card.png', paper_png: n + '-paper.png' };
    try { const f = path.join(pdfs, s.q.paper_id + '.pdf'); if (!fs.existsSync(f)) execFileSync('curl', ['-sSfL', '--max-time', '120', '-o', f, s.d.source_url]);
      Object.assign(item, paperRegion(s.d, s.q, f, path.join(OUT, item.paper_png))); } catch (e) { item.paper_error = String(e.message).slice(0, 200); }
    try { item.at = await cardShot(br, s, path.join(OUT, item.card)); item.withheld = item.at === 'withheld';
      /* whether the screen reached this question's own paper and number (a facet the walk could not choose leaves another card shown) */
      const a = new URLSearchParams(String(item.at).slice(1)); item.reached = String(a.get('paperId') || '').split(' (')[0].toLowerCase() === String(s.d.name || '').replace(/ \u2014 .*$/, '').split(' (')[0].toLowerCase() && a.get('question') === String(s.q.question); } catch (e) { item.card_error = String(e.message).slice(0, 200); }
    index.push(item); console.log(n + ' ' + item.id + ' (' + item.why.join(', ') + ')' + (item.paper_error || item.card_error ? ' — ' + (item.paper_error || item.card_error) : ''));
  }
  await br.close();
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 1));
  console.log(index.length + ' pairs in ' + OUT);
}
if (require.main === module) main().catch(e => { console.error('spot-sample: ' + e.message); process.exit(0); /* a review pack never fails a run */ });
module.exports = { pick, ODD };
