/* @family. — tools/checks/web-questions.js EVERY DERIVED QUESTION, WHOLE AND MARKED, NOT A SAMPLE (owner, 22 Dec: correctness before scope;
   the owner must never meet an error). Every maths and science web question in the library (rows Q-GEN-WEB-MA-*, Q-GEN-WEB-SC-*) and every
   web info card (WEB-*-MA-*, WEB-*-SC-*) is drawn by the site's one card function (shell.js card_, as the Finder and the printed copy draw
   it) in the site's own page (tools/lib/site-browser.js: jsdom, the code the phone runs; owner, 30 Nov: no browser checks), and:
   - its words are there, typeset, with no raw notation (a slot, NaN, undefined, LaTeX, a caret, a column vector left unset);
   - a figure its words have is drawn, and every number the figure labels is one its words give (or a numbered grid's own line);
   - through the server's marking (the `mark` door, js/shared-mark-one.js markOne_, the one marker; owner, 24 Dec): its key scores, its planted wrong answer (the generator's
     slip) does not, and an equal form of its key (5.0 for 5, 0.75 for 3/4 unless the simplest form is asked, (5,2) for (5, 2), y=5 for
     y = 5, (a, b) for a column vector, the number alone for a quantity with its unit) scores;
   - each info card shows its words with no raw notation.
   Planted: the marker taking any answer; a figure not drawn. because: owner (never meet an error) */
'use strict';
/* a figure whose numbers are its own scale (a numbered grid's lines, a number line's ticks), by what it says it is */
const SCALE = /numbered|Number line/;
const RAW = /\{[^}]*\}|\bNaN\b|\bundefined\b|\[object |\\[a-z]+\b|\^|\$\$|⟮|⟯/;
const PLANTS = { fig: t => t.replace("t.content.querySelectorAll('svg').forEach(svgOwn_);", "t.content.querySelectorAll('svg').forEach(n => n.remove());") };
/* THE MARKER TAKING ANY ANSWER, planted in the server's one mark (tools/lib/site-browser.js serverJs) */
const SERVER_PLANTS = { any: t => t.replace('function markOne_(x, given, verdict, A, D, earlier) {', 'function markOne_(x, given, verdict, A, D, earlier) { return { ok: true };') };
/* THE GENERATORS' PLANTED WRONG ANSWERS, by template id (each row's id carries its template's) */
function wrongs() {
  const out = {}; [require('../lib/maths-derive.js').build(), require('../lib/science-derive.js').build()].forEach(W => W.questions.forEach(q => {
    out[q.id] = { wrong: String(q.wrong), nums: [].concat(...Object.values(q.vars || {})).map(String) }; }));
  return out;
}
/* AN EQUAL FORM OF A KEY, or null where none is plain */
function equal(key, text) {
  let m; const k = String(key).trim();
  if (/^-?\d+$/.test(k)) return k + '.0';
  const fr = k.split('/').map(Number); if (fr.length === 2 && fr.every(Number.isInteger) && fr[1] > 0 && !/simplest|fraction/i.test(text)) { const s = String(fr[0] / fr[1]); return s.length <= 7 && s.indexOf('.') !== -1 ? s : null; }   /* a fraction whose decimal ends */
  if ((m = /^\((-?\d+), (-?\d+)\)$/.exec(k))) return '(' + m[1] + ',' + m[2] + ')';
  if ((m = /^⟮(-?\d+), (-?\d+)⟯$/.exec(k))) return '(' + m[1] + ', ' + m[2] + ')';
  if ((m = /^([xy]) = (-?\d+|x)$/.exec(k))) return m[1] + '=' + m[2];
  if ((m = /^(-?\d+(?:\.\d+)?) ([A-Za-zΩ°µ³²\/ ]+)$/.exec(k))) return m[1];   /* a quantity with its unit: the number alone */
  return null;
}
async function page(plant) {
  const SB = require('../lib/site-browser.js'), W = wrongs();
  if (plant === 'any') SB.serverJs(SERVER_PLANTS.any); /* the marker's break, in the server's copy */
  const pg = await SB.open({ as: 'student', ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 300, js: PLANTS[plant] });
  const r = await pg.evaluate(async ([W, RAWS, EQ, SCALES]) => {
    const RAW = new RegExp(RAWS), equal = new Function('return ' + EQ)();
    learnLoad_(); while (!LEARN.index) await new Promise(r => setTimeout(r, 100));
    LEARN.use = null; const n = LEARN.index.slices.length; for (let i = 0; i < n; i += 8) await Promise.all([...Array(Math.min(8, n - i)).keys()].map(j => learnSlice_(i + j)));
    const mine = x => /^Q-GEN-WEB-(MA|SC)-/.test(x.row_id || '') , card = x => /^WEB-.*-(MA|SC)-/.test(x.book_id || '');
    /* each question's words from its generated file, as the page fetches them (learnGet_), every file once */
    const rows = learnRows_().filter(mine), ix = LEARN.index, by = {};
    rows.forEach(x => { const g = (ix.gen || {})[x.paper_id]; (by[g] = by[g] || []).push(x); });
    const gs = Object.keys(by); for (let i = 0; i < gs.length; i += 16) await Promise.all(gs.slice(i, i + 16).map(g => learnGet_(g).then(w => by[g].forEach(x => { LEARN.words[learnWire_(x)] = (w || {})[x.row_id] || {}; }))));
    /* MARKED BY THE SERVER (owner, 24 Dec; js/shared-mark-one.js markOne_ run by backend/post-marks.gs, the stand-in its own code): the keys to
       type from the stand-in alone (`keys`, never on a card), every answer asked of the `mark` door at the end, fifty a call, eight calls at once */
    const KEYS = {}; { const ids = rows.map(learnWire_); for (let i = 0; i < ids.length; i += 5000) { const d = await api({ action: 'task', door: 'keys', ids: ids.slice(i, i + 5000) }).catch(() => null); Object.assign(KEYS, (d && d.tasks) || {}); } }
    const ASK = [], markOf = (X, g, want, say) => ASK.push([X, g, want, say]);
    const markAll = async bad => { const parts = []; for (let i = 0; i < ASK.length; i += 50) parts.push(ASK.slice(i, i + 50));
      let next = 0; await Promise.all(Array.from({ length: 8 }, async () => { while (next < parts.length) { const part = parts[next++];
        const d = await api({ action: 'task', door: 'mark', tasks: part.map(([X, g]) => ({ id: learnWire_(X), answer: g, verdict: 'sent', row: learnRowOf_(X) })) }).catch(() => null);
        part.forEach(([X, g, want, say]) => { const m = d && d.marks && (d.marks[learnWire_(X)] || {})['sent\u0001' + g]; if (!m || (want === 'not right' ? m.ok === true : m.ok !== want)) bad.push(say); }); } })); };
    const out = { n: rows.length, cards: 0, figs: 0, bad: [] }, box = document.createElement('div'); document.body.appendChild(box);
    const draw = x => { box.innerHTML = card_(x, cardSame_([x]), false, [x], [x], null); return box; };
    rows.forEach(x => { const id = x.row_id, w = Object.assign({}, LEARN.words[learnWire_(x)] || {}, KEYS[learnWire_(x)] || {}), tpl = (/^Q-GEN-WEB-(?:MA|SC)-(.+?)-[0-9a-f]{8}-/.exec(id) || [])[1];
      if (!w.html) { out.bad.push(id + ': no words'); return; }
      const X = Object.assign({}, x, LEARN.words[learnWire_(x)] || {}), el = draw(X), text = [...el.querySelectorAll('.words')].map(e => e.textContent).join(' ');
      if (!text.trim()) out.bad.push(id + ': its card shows no words');
      else if (RAW.test(text)) { const m = RAW.exec(text); out.bad.push(id + ': raw notation "' + m[0] + '" in: ' + text.slice(Math.max(0, m.index - 60), m.index + 30)); }
      const svg = el.querySelector('svg');
      if ((w.diagram || /<svg/.test(w.html)) && !svg) out.bad.push(id + ': its figure is not drawn');
      /* every number the figure labels is the question's own: in its words, or a number it was made from (its start on a number line), or a
         numbered scale's own (a grid's lines, a number line's ticks) */
      if (svg) out.figs++;
      if (svg) { const aria = svg.getAttribute('aria-label') || '', said = new Set(markNums_(text).map(String).concat((W[tpl] || {}).nums || [])), grid = new RegExp(SCALES).test(aria);
        [...svg.querySelectorAll('text')].map(t => t.textContent.trim()).filter(t => /^-?\d+(?:\.\d+)?$/.test(t)).forEach(t => {
          if (!said.has(t) && !(grid && Number.isInteger(+t))) out.bad.push(id + ': its figure labels ' + t + ', which its words do not give'); }); }
      const key = String(w.accept || '').split('|').map(s => s.trim()).find(s => s && !/^rule:/i.test(s));
      if (!key) { out.bad.push(id + ': no key'); return; }
      markOf(X, key, true, id + ': its key "' + key + '" does not score');
      const wr = W[tpl] && W[tpl].wrong; if (wr == null) out.bad.push(id + ': no planted wrong answer for ' + tpl);
      else if (wr.trim() !== key) markOf(X, wr, 'not right', id + ': its wrong answer "' + wr + '" scores'); /* never right; "can not be marked yet" where the marker, with its data as the server always has it, is not sure (a simplest-form rule) */
      const eq = equal(key, text); if (eq != null) markOf(X, eq, true, id + ': an equal form "' + eq + '" of "' + key + '" does not score'); });
    await markAll(out.bad);
    learnRows_().filter(card).forEach(x => { out.cards++; const el = draw(x), t = el.textContent;
      if (!t.trim()) out.bad.push(x.book_id + ': its info card is empty'); else if (RAW.test(t)) { const m = RAW.exec(t); out.bad.push(x.book_id + ': its info card shows raw notation "' + m[0] + '" in: ' + t.slice(Math.max(0, m.index - 60), m.index + 30)); } });
    return out; }, [W, RAW.source, equal.toString(), SCALE.source]);
  await pg.close(); SB.closeAll && SB.closeAll();
  return r;
}
function faults(plant) {
  const r = require('../lib/pages-at-once.js').page(__filename, { plant: plant ? plant.p : '' }, [{ plant: '' }].concat(module.exports.breaks.map(b => ({ plant: b.p }))), 240000);
  let o; try { o = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  if (!plant) console.log('web-questions: ' + o.n + ' derived questions (' + o.figs + ' with figures) and ' + o.cards + ' info cards opened and marked');
  const out = o.bad.slice(); if (!o.n) out.push('no derived question was found in the library'); if (!o.cards) out.push('no web info card was found'); if (!o.figs) out.push('no derived question showed a figure');
  return out.length > 40 ? out.slice(0, 40).concat([(out.length - 40) + ' more']) : out;
}
module.exports = { RAW, SCALE, PLANTS, SERVER_PLANTS, equal, fail: 'a derived question or info card is not whole, or its marking is wrong',
  pass: 'every derived maths and science question whole on its card, its key and an equal form scoring, its slip not; every web info card whole',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the marker taking any answer', p: 'any' }, { what: 'a figure not drawn', p: 'fig' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('web-questions: ' + x)); process.exit(f.length ? 1 : 0); }
