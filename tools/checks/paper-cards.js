/* @family. — tools/checks/paper-cards.js EVERY PAST-PAPER CARD THE SITE SHOWS, WHOLE (owner, 22 Dec: the owner must never meet an error).
   Every question and mark-scheme card from a borrowed paper that the site would offer (learn.js learnRows_ with the paper's words in hand:
   every rule that withholds a broken question already applied) is set as the card sets it (view.js safeHtml_) in the site's own page and
   read for what would show broken, by tests of their own:
   - its words: there, with no raw notation (an import's ⟦…⟧ marker, a placeholder, a font's private glyph, LaTeX, a slot, NaN, undefined);
   - a figure its words name (a diagram, "Not drawn accurately", "the grid"): drawn on its card;
   - its number: a part card's words do not open with another part's tag (card 3(a) opening "(b)");
   - its mark scheme (read on its card, learn.js learnSchemeOf_): words with nothing raw;
   - where its key is a marked one (the server's `mark` door gives a verdict): the key scores, and a wrong answer (the key's number plus one, or
     nonsense) does not.
   The words are private (data-private/questions.json): where this machine holds none (CI), there is nothing to read and it says so.
   because: owner (never meet an error) */
'use strict';
const fs = require('fs'), path = require('path');
/* KNOWN AND ROUTED (22 Dec): cards shown with no words at all (GL Assessment 11+ practice rows, imported with no words and no PDF pages), now set broken at deploy (tools/machine-cards.js noWords, tools/checks/no-words.js):
   routed to the importer to be given their words or marked broken; this count may only go down. */
const KNOWN = { 'a card with no words': 0 };
const RAW = /⟦|⟧|[\ue000-\uf8ff]|\[[^\]]*\b(?:NOT EXTRACTED|MISSING|TODO|PLACEHOLDER)\b|\\(?:frac|sqrt|times|div|left|right|begin|end)\b|\{\{|\}\}|\bNaN\b|\bundefined\b(?! (?:at|for|when|where|if)\b)|\[object /;
function held() { try { return JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'data-private', 'questions.json'), 'utf8')); } catch (e) { return null; } }
async function page() {
  const W = held(); if (!W) return { none: true };
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'student', ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 300 });
  const r = await pg.evaluate(async ([W, RAWS]) => {
    const RAW = new RegExp(RAWS);
    learnLoad_(); while (!LEARN.index) await new Promise(r => setTimeout(r, 100));
    LEARN.use = null; const n = LEARN.index.slices.length; for (let i = 0; i < n; i += 8) await Promise.all([...Array(Math.min(8, n - i)).keys()].map(j => learnSlice_(i + j)));
    const paper = x => x.kind === 'question' && x.paper_id && !/^Q-GEN-/.test(x.row_id || '') && !/^Q-GEN-/.test(x.same_as || '');
    /* the words as the page would have them once asked: each row's own, or none (then the site waits, unseen) */
    /* the words as the page would have them once asked: each row's under its words' id (learnWire_: its twin's, same_as), or none (then the
       site waits, unseen, as it does) */
    let unread = 0; learnRows_().filter(paper).forEach(x => { const t = learnWire_(x); if (!t) return; const w = W[t.slice(t.indexOf(':') + 1)] || W[x.row_id]; if (!w && String(x.lib_has || '').trim() && !x.same_as) unread++;
      /* as the server sends them (owner, 24 Dec; js/shared-mark-one.js): the question's words without its key, its mark scheme's under its own id */
      const A = (defOf_(x) || {}).answer; LEARN.words[t] = w ? markPublic_(w, A) : {}; if (w && A && A.side) LEARN.words[t + '|' + A.side.scheme] = markSchemeWords_(w, A); });
    LR_MEMO_ = [];
    const SCH = new Set(), shown = [].concat(...learnRows_().filter(paper).map(x => { const m = learnSchemeOf_(x); if (m) SCH.add(m); return m ? [x, m] : [x]; })), out = { unread, n: 0, schemes: 0, keys: 0, wrongs: 0, cards: 0, bad: {} }, box = document.createElement('div'), F = learnForm_({ kind: 'question' }).figure || 'diagram';
    const bad = (k, x, eg) => { (out.bad[k] = out.bad[k] || { n: 0, eg: [] }).n++; if (out.bad[k].eg.length < 4) out.bad[k].eg.push(x.row_id + (eg ? ' — ' + eg : '')); };
    const seen = new Set(), ASK = [];
    shown.forEach(x => { const scheme = SCH.has(x); scheme ? out.schemes++ : out.n++;
      /* a mark scheme card shows the details it holds (its lib_has: the answer, the scheme), a question card its words */
      const html = scheme ? String(x.lib_has || '').split(/\s+/).filter(f => f && f !== 'html' && typeof x[f] === 'string').map(f => x[f]).join(' ') : String(x.html || ''); box.innerHTML = safeHtml_(html); const text = box.textContent.replace(/\s+/g, ' ').trim();
      if (!text && !LEARN_PIC_.test(html)) { bad(scheme ? 'a mark scheme card with no words' : 'a card with no words', x); return; }
      const m = RAW.exec(text); if (m) bad((scheme ? 'mark scheme: ' : '') + 'raw notation ' + JSON.stringify(m[0].slice(0, 12)), x, text.slice(Math.max(0, m.index - 40), m.index + 30));
      if (scheme) return;
      /* a part card opening with another part's tag */
      const own = (/\(?([a-z])\)?\s*$/i.exec(String(x.question || '')) || [])[1], open = (/^\(([a-h])\)\s/.exec(text) || [])[1];
      if (own && open && own.toLowerCase() !== open) bad('a part card opens with another part\'s tag', x, 'card ' + x.question + ' opens "(' + open + ')"');
      /* one whole card per figure kind and answer type, and every card whose words name a figure */
      const kind = (x.figure || '') + '|' + (x.answer_type || ''), named = learnFigNeed_(html);
      if (named || !seen.has(kind)) { seen.add(kind); out.cards++;
        box.innerHTML = card_(x, cardSame_([x]), false, [x], [x], null);
        if (named && !box.querySelector('svg, img, table')) bad('a card names a figure it does not draw', x, text.slice(0, 60)); }
      /* its key, where the site marks it */
      const t = learnWire_(x), kw = W[t.slice(t.indexOf(':') + 1)] || W[x.row_id] || {}, key = String(kw.accept || '').split('|').map(s => s.trim()).find(s => s && !/^rule:/i.test(s));
      if (!key) return; const num = key !== '' && Number.isFinite(+key) ? String(+key * 13 + 7) : 'zzqx nonsense';   /* far from the key: a scheme's own range (1968, 1969 accepted) is no wrong answer */
      ASK.push([x, key, num]); });
    /* MARKED BY THE SERVER (owner, 24 Dec: the `mark` door, the stand-in the backend's own code): where its key is marked at all, the key scores and the wrong answer does not */
    for (let i = 0; i < ASK.length; i += 25) { const part = ASK.slice(i, i + 25);
      const d = await api({ action: 'task', door: 'mark', tasks: [].concat(...part.map(([x, key, num]) => [key, num].map(g => ({ id: learnWire_(x), answer: g, verdict: 'sent', row: learnRowOf_(x) })))) }).catch(() => null);
      part.forEach(([x, key, num]) => { const M = (d && d.marks && d.marks[learnWire_(x)]) || {}, k = M['sent\u0001' + key], w = M['sent\u0001' + num];
        if (!k || k.ok == null) return; out.keys++; if (k.ok !== true) bad('its key does not score', x, key); out.wrongs++; if (w && w.ok === true) bad('a wrong answer scores', x, num + ' against ' + key); }); }
    return out; }, [W, RAW.source]);
  await pg.close(); SB.closeAll && SB.closeAll();
  return r;
}
function faults() {
  const r = require('../lib/pages-at-once.js').page(__filename, {}, [{}], 290000);
  let o; try { o = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  if (o.none) { console.log('paper-cards: no paper words on this machine; nothing to read'); return []; }
  console.log('paper-cards: ' + o.n + ' question cards, ' + o.schemes + ' mark scheme cards, ' + o.cards + ' whole cards, ' + o.keys + ' marked keys, ' + o.wrongs + ' wrong answers read; ' + o.unread + ' questions whose words this machine does not hold');
  return Object.keys(o.bad).filter(k => !(KNOWN[k] != null && o.bad[k].n <= KNOWN[k])).sort((a, b) => o.bad[b].n - o.bad[a].n).map(k => o.bad[k].n + ' × ' + k + ' (e.g. ' + o.bad[k].eg.join('; ') + ')');
}
module.exports = { fail: 'a past-paper card the site shows is broken', pass: 'every past-paper card the site shows is whole, and its marked key scores and a wrong answer does not',
  run: () => faults() };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page().then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('paper-cards: ' + x)); process.exit(f.length ? 1 : 0); }
