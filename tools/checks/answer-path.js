/* @family. — tools/checks/answer-path.js EVERY ANSWER TAKES ONE PATH, PROVEN ON EVERY QUESTION (owner, 14 Dec: answers "don't always work out").
   The routes from the box to the mark, mapped: a typed answer, an accept or rule, a key alone, a question type's rule, a generated question,
   a drawn one, marks out of N, are all one path: the box (.ans-box) -> learnGiven_ (typed and ink together) -> learnMarkOf_ (markAnswer_,
   or the geometric marker for a drawn key) -> LEARN.tried -> the mark said twice, in the answer pill (learnGot_) and on the card (cardScore_).
   A task's done typed in the same box goes learnSubmit_ -> taskAnswered_ (tools/checks/task-answer.js). On the site's own page (jsdom), every
   question in hand with its words (the held words where this machine has them, made-up words in CI; every generated question's real key):
   its key typed scores full marks on both; a sure-wrong answer scores 0 or "can not be marked"; a question no code can mark says so, never a
   number; the pill and the card say the same score. Without the held words (CI) every generated question and every tenth other, whose
   made-up keys are all alike. Failures counted by class, held at MAX. Planted: a wrong answer let through, the card's
   marks out of step with the pill's, a key that can not be marked said wrong. because: owner (never a wrong score) */
'use strict';
const MAX = {}; /* 14 Dec: 0 in every class once a scheme's points were said on the paper's marks (learn.js learnGot_: 100 disagreed, "34 of 34" against "30 of 30") */
const PLANTS = {
  wrong: t => t.replace('function markAnswer_(x, given, verdict, A, D) {', "function markAnswer_(x, given, verdict, A, D) { if (/zzqx/.test(given)) return true;"),
  card: t => t.replace("const n = ask ? Math.max(1, Math.round(Number(x.marks) || 1)) : 1, tr = t && LEARN.tried[t];", "const n = ask ? Math.max(1, Math.round(Number(x.marks) || 1)) + 1 : 1, tr = t && LEARN.tried[t];"),
  unmarked: t => t.replace('if (!markKeyed_(x, A, D)) return null;', 'if (!markKeyed_(x, A, D)) return false;'),
};
async function inPage(STRIDE) { const gen_ = x => !!((LEARN.index || {}).gen || {})[x.paper_id != null ? x.paper_id : x._in];
  learnLoad_(); for (let i = 0; i < 600 && !LEARN.index; i++) await new Promise(r => setTimeout(r, 100));
  LEARN.use = null; const n = LEARN.index.slices.length;
  for (let i = 0; i < n; i += 8) await Promise.all(Array.from({ length: Math.min(8, n - i) }, (_, j) => learnSlice_(i + j)));
  learnMarkData_(); for (let i = 0; i < 300 && !learnMarkData_(); i++) await new Promise(r => setTimeout(r, 100));
  const plain = s => String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  if (!window.CSS || !CSS.escape) window.CSS = Object.assign(window.CSS || {}, { escape: s => String(s).replace(/["\\\]\[]/g, '\\$&') });
  const box = document.createElement('textarea'); box.className = 'ans-box'; document.body.appendChild(box);
  const out = { n: 0, ok: 0, cls: {}, ex: {} }, bad = (c, id, d) => { out.cls[c] = (out.cls[c] || 0) + 1; (out.ex[c] = out.ex[c] || []).length < 6 && out.ex[c].push(id + ' ' + String(d).slice(0, 140)); };
  { const all = learnRows_().filter((x, i) => learnWire_(x) && learnAsk_(x) && (i % STRIDE === 0 || (STRIDE < 25 && gen_(x))));
    const ids = all.filter(x => String(x.lib_has || '').trim() && learnWire_(x)).map(learnWire_);
    const ix = LEARN.index || {}, gens = {}; all.forEach(x => { const g = (ix.gen || {})[x.paper_id != null ? x.paper_id : x._in]; if (g) (gens[g] = gens[g] || []).push(x); });
    out.genFiles = Object.keys(gens).length; for (const g of Object.keys(gens)) { const w = await learnGet_(g); gens[g].forEach(x => { LEARN.words[learnWire_(x)] = (w || {})[x.same_as || x.row_id] || {}; }); }
    const isGen = new Set([].concat(...Object.values(gens)).map(learnWire_));
    for (let i = 0; i < ids.length; i += 5000) { const part = ids.slice(i, i + 5000), d = await api({ action: 'item', door: 'get', ids: part, kind: 'question' }); part.forEach(t => { if (!isGen.has(t)) LEARN.words[t] = (d && d.items || {})[t] || {}; }); }
  }
  const rows = learnRows_().filter((x, i) => learnWire_(x) && learnAsk_(x) && (i % STRIDE === 0 || (STRIDE < 25 && gen_(x)))); out.rows = rows.length;
  for (const r of rows) { const x = recOf_(r, r.kind); if (!x || !learnAsk_(x)) continue;
    if (!learnMarkable_(x)) { const k = learnKeyOf_(x); if (!k) continue; out.unm = (out.unm || 0) + 1; box.dataset.k = k; box.value = 'zzqx 987654321'; LEARN.strokes[k] = []; try { const g = learnGiven_({ dataset: { k } }, x); LEARN.tried[k] = g; const c = cardScore_(x); delete LEARN.tried[k];
      if (g.ok != null || (c && c.got && c.got !== '')) bad('unmarkable but marked', (x.paper_id || '') + ' Q' + (x.question || ''), JSON.stringify([g.ok, c])); } catch (e) { bad('throws: unmarkable', x.paper_id, e.message); } continue; }
    const A = learnAsk_(x), k = learnKeyOf_(x), drawn = !!x[learnForm_(x).drawn]; if (!k) continue; out.n++;
    const acc = String(x[A.accept] || '').split(A.or).map(s => s.trim()).filter(s => s && !/^rule:/i.test(s));
    const rule = (String(x[A.accept] || '').match(/rule:\s*(\w+)/i) || [])[1] || '';
    const kind = drawn ? 'drawn' : rule ? 'rule ' + rule : acc.length ? 'accept' : x[A.key] != null ? 'key-only' : 'type-rule';
    const id = (x.paper_id || '') + ' Q' + (x.question || '') + (x.subpart || '') + ' [' + kind + ']';
    const tryOne = typed => { box.dataset.k = k; box.value = typed; LEARN.strokes[k] = []; if (drawn) { const F = learnForm_(x), S = typed === '__key' ? DRAW_MARK.example(drawOne_(x[F.drawn]), drawFig_(x[F.figure])) : null; LEARN.strokes[k] = S ? S.map(s => { const p = []; for (let j = 0; j + 1 < s.length; j += 2) p.push([Math.round(s[j] / 0.34), Math.round(s[j + 1] / 0.34)]); return p; }) : [[[1, 1], [2, 2]]]; box.value = ''; }
      const g = learnGiven_({ dataset: { k } }, x); if (!g) return { none: 1 }; LEARN.tried[k] = g; const c = cardScore_(x), G = learnGot_(x, g, g.ok); delete LEARN.tried[k]; if (G && c.of && (String(G.got) !== String(c.got) || 'of ' + G.of !== c.of)) bad('pill and card disagree', id, JSON.stringify([typed.slice(0, 30), G, c])); return { ok: g.ok, c }; };
    try {
      const keyTyped = drawn ? '__key' : acc[0] || plain(markKeyHead_(x[A.key]));
      if (!keyTyped) { out.n--; out.typeOnly = (out.typeOnly || 0) + 1; continue; } /* marked by its question type alone (levels, PEEL): no key to type; key-self and mark-levels hold those */
      const a = tryOne(keyTyped), full = a.c && a.c.of && String(a.c.got) === String(a.c.of).replace(/^of /, '');
      if (a.ok == null) bad('key unmarked: ' + kind, id, keyTyped); else if (a.ok !== true || !full) bad('key not full: ' + kind, id, keyTyped + ' -> ' + JSON.stringify(a));
      if (!drawn && a.ok === true && full && keyTyped.length <= 40) { const kb = keyTyped.replace(/[−–]/g, '-').replace(/×/g, '*').replace(/÷/g, '/').replace(/²/g, '^2').replace(/³/g, '^3').replace(/½/g, '1/2').replace(/¼/g, '1/4').replace(/¾/g, '3/4').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/°/g, ' degrees').replace(/\s+/g, ' ').trim();
        if (kb !== keyTyped) { const b = tryOne(kb), fb = b.c && b.c.of && String(b.c.got) === String(b.c.of).replace(/^of /, ''); if (b.ok !== true || !fb) bad('keyboard form not full: ' + kind + ' ' + (b.ok == null ? 'unmarked' : 'wrong'), id, JSON.stringify(keyTyped) + ' as ' + JSON.stringify(kb) + ' -> ' + JSON.stringify(b.c)); } }
      const w = tryOne('zzqx 987654321'); const wg = w.c && w.c.got;
      if (w.ok === true || (wg && wg !== '0')) bad('wrong scores: ' + kind, id, JSON.stringify(w)); else if (a.ok === true && full) out.ok++;
    } catch (e) { bad('throws: ' + kind, id, e.message); }
  }
  return out;
}

async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'child', js: plant ? PLANTS[plant] : undefined, ready: () => window.PAYLOAD_IN === true && typeof learnLoad_ === 'function', timeout: 90000, settle: 0 });
  try { return await (await pg.evaluate(inPage, plant ? 25 : require('../lib/lib-full.js').ABSENT ? 10 : 1)); } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const ins = [{ plant: '' }].concat(Object.keys(PLANTS).map(p => ({ plant: p }))), all = require('../lib/site-browser.js').pages(__filename, ins, 2), g = all[plant ? 1 + Object.keys(PLANTS).indexOf(plant) : 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (!plant) console.log('answer-path: ' + g.n + ' questions answered through the page (' + (g.unm || 0) + ' that no code can mark, ' + (g.typeOnly || 0) + ' marked by their type alone), ' + g.ok + ' right and wrong as they should be; failures ' + JSON.stringify(g.cls));
  if (!g.n) return ['no question with a key was answered'];
  return Object.keys(g.cls).filter(c => g.cls[c] > (MAX[c] || 0)).map(c => c + ': ' + g.cls[c] + ' (held at ' + (MAX[c] || 0) + '), e.g. ' + (g.ex[c] || []).slice(0, 3).join('; '));
}
module.exports = { fail: 'an answer does not work out', pass: 'every question with a key: its key scores full marks, a wrong answer 0 or unmarked, pill and card agree',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'a wrong answer let through', p: 'wrong' }, { what: 'the card out of step with the pill', p: 'card' }, { what: 'a key no code can mark said wrong', p: 'unmarked' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('answer-path: ' + x));
  const caught = module.exports.breaks.every(b => faults(b.p).length > 0); if (!caught) console.error('answer-path: a planted break was not caught');
  console.log('answer-path: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
