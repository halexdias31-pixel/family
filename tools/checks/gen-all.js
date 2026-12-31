/* @family. — tools/checks/gen-all.js EVERY GENERATED QUESTION THE SITE SHOWS, NOT A SAMPLE (owner, 22 Dec: correctness before scope; the
   owner must never meet an error). tools/checks/web-questions.js draws every web question on its whole card; this takes every generated
   question in the library (rows Q-GEN-*, every subject, every template) through the same tests in the site's own page (jsdom, owner 30 Nov):
   - its words, set as the card sets them (view.js safeHtml_), are there with no raw notation;
   - a figure it has is drawn, and every number the figure labels is its own (in its words, its answer, or the numbers its id was made from),
     or a numbered scale's;
   - through the server's marking (the `mark` door, js/shared-mark-one.js markOne_; owner, 24 Dec): its key scores, its planted wrong answer (the template's `wrong`, filled as the generator
     filled it: qgen emit `wrongs`) does not, and an equal form of its key scores;
   - and one question of each figure kind and answer type is drawn on its whole card (shell.js card_), whole and with its figure.
   Planted: the marker taking any answer; a figure not drawn. because: owner (never meet an error) */
'use strict';
const WQ = require('./web-questions.js');
/* WHERE A FIGURE DRAWS THINGS, READ BACK AGAINST THE QUESTION'S OWN NUMBERS (22 Dec: a grid lost its 0s and drew points in the wrong place,
   and the labels still read right). Read from the drawing itself: a grid's lines give where each square is, so each dot, corner and dashed
   line is read as grid numbers; a number line's ticks give where each number is, so its start and its jumps are read as numbers; a bar's
   parts are counted. Each must be the question's own (qgen emit `figs`: the numbers as worked out, before any drawing). Null when right. */
const A = (t, k) => { const m = new RegExp('\\b' + k + '="([^"]*)"').exec(t); return m ? m[1] : null; };
const tags = (svg, tag) => [...String(svg).matchAll(new RegExp('<' + tag + '\\b[^>]*>', 'g'))].map(m => m[0]);
const ends = t => ['x1', 'y1', 'x2', 'y2'].map(k => +A(t, k));   /* a line's two ends */
const near = (list, v) => { let b = -1, d = 1e9; list.forEach((x, i) => { const e = Math.abs(x - v); if (e < d) { d = e; b = i; } }); return d < 0.6 ? b : null; };
function place(f) {
  const s = f.size || {}, svg = f.svg;
  if (f.kind === 'grid-points') {
    const L = tags(svg, 'line').filter(t => A(t, 'stroke-opacity') === '0.3').map(ends);
    const xs = L.filter(l => l[0] === l[2]).map(l => l[0]).sort((a, b) => a - b), ys = L.filter(l => l[1] === l[3]).map(l => l[1]).sort((a, b) => b - a);
    if (xs.length !== +s.w + 1 || ys.length !== +s.h + 1) return 'its grid has ' + (xs.length - 1) + ' by ' + (ys.length - 1) + ' squares, not ' + s.w + ' by ' + s.h;
    const at = (x, y) => { const i = near(xs, x), j = near(ys, y); return i == null || j == null ? null : i + ',' + j; };
    const P = [].concat(s.pts || []).map(Number), want = []; for (let i = 0; i + 1 < P.length; i += 2) want.push(P[i] + ',' + P[i + 1]);
    const dots = tags(svg, 'circle').map(t => at(+A(t, 'cx'), +A(t, 'cy')));
    if (dots.join(' ') !== want.join(' ')) return 'its dots stand at ' + dots.join(' ') + ', not ' + want.join(' ');
    const polys = tags(svg, 'polygon').map(t => A(t, 'points').trim().split(/\s+/).map(p => { const [x, y] = p.split(',').map(Number); return at(x, y); }));
    const counts = s.poly == null || s.poly === '0' ? [] : String(s.poly) === '1' ? [want.length] : String(s.poly).split(',').map(Number); let k = 0;
    for (let n = 0; n < counts.length; n++) { const got = (polys[n] || []).join(' '), w = want.slice(k, k + counts[n]).join(' '); k += counts[n]; if (got !== w) return 'its shape ' + (n + 1) + ' runs through ' + got + ', not ' + w; }
    const dash = tags(svg, 'line').filter(t => /stroke-dasharray/.test(t)).map(t => at(+A(t, 'x1'), +A(t, 'y1')) + ' ' + at(+A(t, 'x2'), +A(t, 'y2')));
    const wantDash = [].concat(+s.seg ? [want[0] + ' ' + want[1]] : [], s.mirror ? (() => { const M = [].concat(s.mirror).map(Number); return [M[0] + ',' + M[1] + ' ' + M[2] + ',' + M[3]]; })() : []);
    if (dash.slice().sort().join('|') !== wantDash.slice().sort().join('|')) return 'its dashed lines run ' + (dash.join('; ') || 'nowhere') + ', not ' + (wantDash.join('; ') || 'nowhere');
    return null;
  }
  if (f.kind === 'number-line') {
    const ticks = tags(svg, 'line').map(ends).filter(l => l[0] === l[2]).map(l => l[0]).sort((a, b) => a - b);
    const from = +s.from, to = +s.to; if (ticks.length !== to - from + 1) return 'its line has ' + ticks.length + ' ticks, not ' + (to - from + 1);
    const num = x => { const i = near(ticks, x); return i == null ? null : from + i; };
    const start = tags(svg, 'circle').map(t => num(+A(t, 'cx')))[0]; if (start !== +s.start) return 'it starts at ' + start + ', not ' + s.start;
    const hops = tags(svg, 'path').map(t => (/M\s*([\d.-]+)[ ,]+[\d.-]+\s*Q[\d.\s,-]*?([\d.-]+)[ ,]+[\d.-]+\s*$/.exec(A(t, 'd')) || []).slice(1).map(Number)).filter(h => h.length === 2);
    if (hops.length !== +s.hops) return 'it draws ' + hops.length + ' jumps, not ' + s.hops;
    for (let i = 0; i < hops.length; i++) { const a = num(hops[i][0]), b = num(hops[i][1]); if (a !== +s.start + i * +s.step || b !== +s.start + (i + 1) * +s.step) return 'its jump ' + (i + 1) + ' runs ' + a + ' to ' + b; }
    return null;
  }
  if (f.kind === 'fraction-bar') { const R = tags(svg, 'rect'), sh = R.filter(t => A(t, 'fill') === 'currentColor').length, parts = +s.parts, bars = Math.max(1, Math.ceil(+s.shaded / parts));
    if (R.length !== bars * parts) return 'it draws ' + R.length + ' parts, not ' + bars * parts; if (sh !== +s.shaded) return 'it shades ' + sh + ' parts, not ' + s.shaded; return null; }
  return null;   /* a labelled sketch (not drawn accurately): its labels are read against its words (question-render, figure-shown) */
}
async function page(plant) {
  const SB = require('../lib/site-browser.js'), E = require('../lib/qgen.js').emit(), wrongs = E.wrongs;
  const placed = Object.keys(E.figs).map(id => { let why; try { why = place(E.figs[id]); } catch (e) { why = 'could not be read: ' + e.message; } return why && id + ': its figure is in the wrong place: ' + why; }).filter(Boolean);
  if (plant === 'any') SB.serverJs(WQ.SERVER_PLANTS.any); /* the marker's break, in the server's copy */
  const pg = await SB.open({ as: 'student', ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 300, js: WQ.PLANTS[plant] });
  const r = await pg.evaluate(async ([WR, RAWS, EQ, SCALES, PLANT]) => {
    const RAW = new RegExp(RAWS), equal = new Function('return ' + EQ)();
    learnLoad_(); while (!LEARN.index) await new Promise(r => setTimeout(r, 100));
    LEARN.use = null; const n = LEARN.index.slices.length; for (let i = 0; i < n; i += 8) await Promise.all([...Array(Math.min(8, n - i)).keys()].map(j => learnSlice_(i + j)));
    /* a planted page shows its own break caught (CI, 30 Dec: three whole passes at once held a shard at its limit; never a bigger limit):
       it takes the first question of each figure kind and answer type, so the marker taking any answer and a figure not drawn are each
       met; the clean page still takes every question */
    const every = learnRows_().filter(x => /^Q-GEN-/.test(x.row_id || '')), first = new Set();
    const rows = PLANT ? every.filter(x => { const k = (x.figure || '') + '|' + (x.answer_type || ''); return !first.has(k) && first.add(k); }) : every, ix = LEARN.index, by = {};
    rows.forEach(x => { const g = (ix.gen || {})[x.paper_id]; (by[g] = by[g] || []).push(x); });
    const gs = Object.keys(by); for (let i = 0; i < gs.length; i += 32) await Promise.all(gs.slice(i, i + 32).map(g => learnGet_(g).then(w => by[g].forEach(x => { LEARN.words[learnWire_(x)] = (w || {})[x.row_id] || {}; }))));
    /* MARKED BY THE SERVER (owner, 24 Dec; js/shared-mark-one.js markOne_ run by backend/post-marks.gs, the stand-in its own code): the keys to
       type from the stand-in alone (`keys`, never on a card), every answer asked of the `mark` door at the end, fifty a call, eight calls at once */
    const KEYS = {}; { const ids = rows.map(learnWire_); for (let i = 0; i < ids.length; i += 5000) { const d = await api({ action: 'task', door: 'keys', ids: ids.slice(i, i + 5000) }).catch(() => null); Object.assign(KEYS, (d && d.tasks) || {}); } }
    const ASK = [], markOf = (X, g, want, say) => ASK.push([X, g, want, say]);
    const out = { n: rows.length, figs: 0, wrongs: 0, equals: 0, cards: 0, bad: [] }, box = document.createElement('div'), seenKind = new Set();
    rows.forEach(x => { const id = x.row_id, w = Object.assign({}, LEARN.words[learnWire_(x)] || {}, KEYS[learnWire_(x)] || {});
      if (!w.html) { out.bad.push(id + ': no words'); return; }
      if (w.draw_answer || w.scheme_points) return;   /* a drawing or a task: proved by one-draw and the scheme marker */
      box.innerHTML = safeHtml_(w.html); const text = box.textContent;
      if (!text.trim()) out.bad.push(id + ': no words shown');
      else if (RAW.test(text)) { const m = RAW.exec(text); out.bad.push(id + ': raw notation "' + m[0] + '" in: ' + text.slice(Math.max(0, m.index - 50), m.index + 30)); }
      if (x.figure || w.diagram) { box.innerHTML = safeHtml_(w.diagram || ''); const svg = box.querySelector('svg');
        if (!svg) out.bad.push(id + ': its figure is not drawn');
        else { out.figs++; const aria = svg.getAttribute('aria-label') || '', grid = new RegExp(SCALES).test(aria);
          const own = new Set(markNums_(text).concat(markNums_(String(w.accept || '')), (/-[0-9a-f]{8}-(.*)$/.exec(id) || ['', ''])[1].split('-').map(t => +t.replace(/^m/, '-'))).map(String));
          [...svg.querySelectorAll('text')].map(t => t.textContent.trim()).filter(t => /^-?\d+(?:\.\d+)?$/.test(t)).forEach(t => {
            if (!own.has(String(+t)) && !(grid && Number.isInteger(+t))) out.bad.push(id + ': its figure labels ' + t + ', which is not its own'); }); } }
      const X = Object.assign({}, x, LEARN.words[learnWire_(x)] || {}), key = String(w.accept || '').split('|').map(s => s.trim()).find(s => s && !/^rule:/i.test(s));
      if (!key) { if (!/\brule:/.test(String(w.accept || ''))) out.bad.push(id + ': no key'); return; }
      markOf(X, key, true, id + ': its key "' + key + '" does not score');
      const wr = WR[id]; if (wr != null && wr.trim() !== key && String(w.accept).split('|').map(s => s.trim()).indexOf(wr.trim()) === -1) { out.wrongs++; markOf(X, wr, 'not right', id + ': its wrong answer "' + wr + '" scores'); /* never right; "can not be marked yet" where the marker, with its data as the server always has it, is not sure (a simplest-form rule) */ }
      /* an answer picked from the options its words give (Which is greater: 3/8 or 2/5?) is written as given; no other form is asked */
      const eq = text.indexOf(key) === -1 ? equal(key, text) : null; if (eq != null) { out.equals++; markOf(X, eq, true, id + ': an equal form "' + eq + '" of "' + key + '" does not score'); }
      /* one of each figure kind and answer type on its whole card */
      const kind = (x.figure || '') + '|' + (x.answer_type || ''); if (!seenKind.has(kind) && x.answer_type !== 'spoken') {   /* a question said aloud shows only where the browser listens (card_), never in jsdom */ seenKind.add(kind); out.cards++;
        box.innerHTML = card_(X, cardSame_([X]), false, [X], [X], null); const t = [...box.querySelectorAll('.words')].map(e => e.textContent).join(' ');
        if (!t.trim()) out.bad.push(id + ': its card shows no words'); else if (RAW.test(t)) out.bad.push(id + ': its card shows raw notation');
        if (x.figure && !box.querySelector('svg')) out.bad.push(id + ': its card draws no figure'); } });
    out.ask = ASK.map(([X, g, want, say]) => [learnWire_(X), g, want, say, learnRowOf_(X)]); /* marked below, by the server's own code (the `mark` door's), all at once */
    return out; }, [wrongs, WQ.RAW.source, WQ.equal.toString(), WQ.SCALE.source, plant || '']);
  await pg.close(); SB.closeAll && SB.closeAll();
  /* EVERY ANSWER MARKED AS THE `mark` DOOR MARKS IT (tools/lib/site-browser.js serverMarks: backend/post-marks.gs in its vm), in one go: a
     round trip per fifty through the page outran the shard's minutes (CI, 24 Dec: 217 s) */
  const ask = r.ask || []; delete r.ask;
  for (let i = 0; i < ask.length; i += 2000) { const part = ask.slice(i, i + 2000), d = SB.serverMarks(part.map(([id, g, , , row]) => ({ id, answer: g, verdict: 'sent', row })));
    part.forEach(([id, g, want, say]) => { const m = d && d.marks && (d.marks[id] || {})['sent\u0001' + g]; if (!m || (want === 'not right' ? m.ok === true : m.ok !== want)) r.bad.push(say); }); }
  r.placed = Object.keys(E.figs).length; r.bad = placed.concat(r.bad);
  return r;
}
function faults(plant) {
  const r = require('../lib/pages-at-once.js').page(__filename, { plant: plant ? plant.p : '' }, [{ plant: '' }].concat(module.exports.breaks.map(b => ({ plant: b.p }))), 280000);
  let o; try { o = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  if (!plant) console.log('gen-all: ' + o.n + ' generated questions (' + o.figs + ' figures (' + o.placed + ' read back for place), ' + o.wrongs + ' planted wrong answers, ' + o.equals + ' equal forms, ' + o.cards + ' whole cards) opened and marked');
  const out = o.bad.slice(); if (!o.n) out.push('no generated question was found'); if (!o.figs) out.push('no generated question showed a figure');
  return out.length > 40 ? out.slice(0, 40).concat([(out.length - 40) + ' more']) : out;
}
module.exports = { place, fail: 'a generated question is not whole, or its marking is wrong',
  pass: 'every generated question the site shows: whole, its figure its own, its key and an equal form scoring, its planted wrong answer not',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the marker taking any answer', p: 'any' }, { what: 'a figure not drawn', p: 'fig' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('gen-all: ' + x)); process.exit(f.length ? 1 : 0); }
