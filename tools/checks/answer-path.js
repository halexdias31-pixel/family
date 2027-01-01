/* @family. — tools/checks/answer-path.js EVERY ANSWER TAKES ONE PATH, PROVEN ON EVERY QUESTION (owner, 14 Dec: answers "don't always work out").
   The routes from the box to the mark, mapped: a typed answer, an accept or rule, a key alone, a question type's rule, a generated question,
   a drawn one, marks out of N, are all one path: the box (.ans-box) -> learnGiven_ (typed and ink together) -> the server's `mark` door
   (owner, 24 Dec: marking happens on the server; js/learn.js learnMark_ -> backend/post-marks.gs -> js/shared-mark-one.js markOne_, here the
   backend's own code in its vm over the stand-in's words, tools/lib/site-browser.js) -> LEARN.tried -> the mark said twice, in the answer pill
   (learnGot_) and on the card (cardScore_). The keys typed come from the stand-in alone (its check-only `keys`), never from the card.
   A task's done typed in the same box goes learnSubmit_ -> taskAnswered_ (tools/checks/task-answer.js). On the site's own page (jsdom), every
   question in hand with its words (the held words where this machine has them, made-up words in CI; every generated question's real key):
   its key typed scores full marks on both; a sure-wrong answer scores 0 or "can not be marked"; a question no code can mark says so, never a
   number; the pill and the card say the same score. Without the held words (CI) every generated question and every tenth other, whose
   made-up keys are all alike. Failures counted by class, held at MAX. Planted: a wrong answer let through, the card's
   marks out of step with the pill's, a key that can not be marked said wrong. because: owner (never a wrong score) */
'use strict';
const MAX = {}; /* 14 Dec, on the cards: a stored verdict stood as stored (learn.js learnDone_ read tr.ok): 3 of 6 stored rights shown right though wrong now, 6 of 6 stored wrongs that are right shown wrong; 0 once learnOk_ marks every verdict again. Every question: 0 in every class once a scheme's points were said on the paper's marks (learn.js learnGot_: 100 disagreed, "34 of 34" against "30 of 30") */
const CARD_PLANTS = ['send', 'stale'];
const SERVER_PLANTS = ['stale', 'wrong', 'unmarked']; /* breaks in the marker: planted in the server's copy (tools/lib/site-browser.js serverJs) */
const PLANTS = {
  send: t => t.replace('const learnSend_ = t => {', 'const learnSend_ = t => { return;'),
  stale: t => t.replace("if (verdict === 'right') { if (!String(given || '').trim()) return true; verdict = 'sent'; }", "if (verdict === 'right') return true;"),
  wrong: t => t.replace('function markAnswer_(x, given, verdict, A, D) {', "function markAnswer_(x, given, verdict, A, D) { if (/zzqx/.test(given)) return true;"),
  card: t => t.replace("const n = ask ? Math.max(1, Math.round(Number(x.marks) || 1)) : 1, tr = t && LEARN.tried[t];", "const n = ask ? Math.max(1, Math.round(Number(x.marks) || 1)) + 1 : 1, tr = t && LEARN.tried[t];"),
  unmarked: t => t.replace('if (!markKeyed_(x, A, D)) return null;', 'if (!markKeyed_(x, A, D)) return false;'),
};
async function inPage(O) { const STRIDE = O.stride; const gen_ = x => !!((LEARN.index || {}).gen || {})[x.paper_id != null ? x.paper_id : x._in];
  learnLoad_(); while (!LEARN.index) { await new Promise(r => setTimeout(r, 100)); if (!LEARN.index && !asking_('index')) learnLoad_(); } /* no clock: the library is waited for, however busy the machine (the page's own limit ends a page that never comes) */
  LEARN.use = null; const n = LEARN.index.slices.length;
  const sl = [...Array(n).keys()].filter(i => (O.tenth ? i % 10 === 0 : i % O.parts === O.part)); /* a planted page needs only a tenth of the library to be caught */
  for (let i = 0; i < sl.length; i += 8) await Promise.all(sl.slice(i, i + 8).map(learnSlice_));
  const marked = async (x, g) => { for (let w = 0; w < 1000 && learnWait_(x, g); w++) await new Promise(r => setTimeout(r, 10)); }; /* the server's mark, waited for */
  const plain = s => String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  if (!window.CSS || !CSS.escape) window.CSS = Object.assign(window.CSS || {}, { escape: s => String(s).replace(/["\\\]\[]/g, '\\$&') });
  const box = document.createElement('textarea'); box.className = 'ans-box'; document.body.appendChild(box);
  const out = { n: 0, ok: 0, cls: {}, ex: {} }, bad = (c, id, d) => { out.cls[c] = (out.cls[c] || 0) + 1; (out.ex[c] = out.ex[c] || []).length < 6 && out.ex[c].push(id + ' ' + String(d).slice(0, 140)); };
  /* WHICH QUESTIONS: every one in hand (the held words), else a sample of each answer type and each way it was made (O.per of each: CI's made-up keys are all alike) */
  const per = {}, keep = (x, i) => { if (!learnWire_(x) || !learnAsk_(x)) return false; if (O.per) { const c = (gen_(x) ? 'generated ' : '') + (x.answer_type || ''); return (per[c] = (per[c] || 0) + 1) <= O.per; } return i % STRIDE === 0 || (STRIDE < 25 && gen_(x)); };
  const picked = new Set(learnRows_().filter(keep).map(learnWire_));
  { const all = learnRows_().filter(x => picked.has(learnWire_(x)));
    const ids = all.filter(x => String(x.lib_has || '').trim() && learnWire_(x)).map(learnWire_);
    const ix = LEARN.index || {}, gens = {}; all.forEach(x => { const g = (ix.gen || {})[x.paper_id != null ? x.paper_id : x._in]; if (g) (gens[g] = gens[g] || []).push(x); });
    out.genFiles = Object.keys(gens).length; for (const g of Object.keys(gens)) { const w = await learnGet_(g); gens[g].forEach(x => { LEARN.words[learnWire_(x)] = (w || {})[x.same_as || x.row_id] || {}; }); }
    const isGen = new Set([].concat(...Object.values(gens)).map(learnWire_));
    for (let i = 0; i < ids.length; i += 5000) { const part = ids.slice(i, i + 5000); let d = null; /* THE WORDS WAITED FOR, NOT TIMED (CI, 23 Dec: an answer lost under load left every question wordless, "0 answered, 519 that no code can mark"): asked until they come; the page's own limit ends a page that never answers */ while (!(d && (d.tasks || d.items))) { d = await api({ action: 'task', door: 'get', ids: part, kind: 'question' }, true).catch(() => null); if (!(d && (d.tasks || d.items))) await new Promise(r => setTimeout(r, 200)); } part.forEach(t => { if (!isGen.has(t)) LEARN.words[t] = (d && (d.tasks || d.items) || {})[t] || {}; }); }
  }
  /* THE RECORDS MADE AGAIN WITH THEIR WORDS (CI, 23 Dec: "0 answered, 519 that no code can mark"): a record is made once a build of the screen's
     list (js/shell.js recOf_, REC_V_), so one made before the words came is made again, as the page's next paint does; never a race with that paint */
  /* THE KEYS TO TYPE, FROM THE STAND-IN ALONE (tools/lib/site-browser.js `keys`): never on the card, never in LEARN.words */
  const KEYS = {}, MARKABLE = {}, rowOf = {}; learnRows_().filter(x => picked.has(learnWire_(x))).forEach(x => { rowOf[learnWire_(x)] = learnRowOf_(x); });
  { const ids = [...picked]; for (let i = 0; i < ids.length; i += 5000) { const part = ids.slice(i, i + 5000), d = await api({ action: 'task', door: 'keys', ids: part, rows: Object.fromEntries(part.map(t => [t, rowOf[t]])) }, true).catch(() => null); Object.assign(KEYS, (d && d.tasks) || {}); Object.assign(MARKABLE, (d && d.markable) || {}); } }
  stuffTasksBuild_();
  const rows = learnRows_().filter(x => picked.has(learnWire_(x))); out.rows = rows.length; out.types = Object.keys(per).length;
  const paint0 = window.paint; window.paint = () => {}; /* each mark's reply repaints the screen (learn.js learnMark_); here no screen is read, so none is drawn: the marks only */
  const kbOf = k => k.replace(/[−–]/g, '-').replace(/×/g, '*').replace(/÷/g, '/').replace(/²/g, '^2').replace(/³/g, '^3').replace(/½/g, '1/2').replace(/¼/g, '1/4').replace(/¾/g, '3/4').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/°/g, ' degrees').replace(/\s+/g, ' ').trim();
  /* EVERY TYPED ANSWER'S MARK ASKED AT ONCE (a round trip each, one after another, outran a page's minutes with the held words): the server's
     marks for each key, its keyboard form and a wrong answer, a call per fifty, before the answers are put one by one */
  { const pre = []; rows.forEach(r => { const x = recOf_(r, r.kind); if (!x || !learnAsk_(x) || !MARKABLE[learnWire_(x)]) return; const A = learnAsk_(x), KX = Object.assign({}, x, KEYS[learnWire_(x)] || {}); if (KX[learnForm_(x).drawn]) return;
      const kt = String(KX[A.accept] || '').split(A.or).map(t => t.trim()).filter(t => t && !/^rule:/i.test(t))[0] || plain(markKeyHead_(KX[A.key])); [kt, kt && kbOf(kt), 'zzqx 987654321'].forEach(g => { if (g) pre.push([x, g]); }); });
    for (let i = 0; i < pre.length; i += 500) { const part = pre.slice(i, i + 500); part.forEach(([x, g]) => learnMark_(x, g, 'sent'));
      for (let w = 0; w < 3000 && part.some(([x, g]) => learnMark_(x, g, 'sent') === undefined); w++) await new Promise(r => setTimeout(r, 20)); } }
  for (const r of rows) { const x = recOf_(r, r.kind); if (!x || !learnAsk_(x)) continue;
    const A = learnAsk_(x), k = learnKeyOf_(x), KX = Object.assign({}, x, KEYS[learnWire_(x)] || {}), F = learnForm_(x), drawn = !!KX[F.drawn]; if (!k) continue;
    if (!MARKABLE[learnWire_(x)]) { out.unm = (out.unm || 0) + 1; box.dataset.k = k; box.value = 'zzqx 987654321'; LEARN.strokes[k] = []; try { const g = learnGiven_({ dataset: { k } }, x); LEARN.tried[k] = g; await marked(x, g); const ok = learnOk_(x, g), c = cardScore_(x); delete LEARN.tried[k];
      if (ok != null || (c && c.got && c.got !== '')) bad('unmarkable but marked', (x.paper_id || '') + ' Q' + (x.question || ''), JSON.stringify([ok, c])); } catch (e) { bad('throws: unmarkable', x.paper_id, e.message); } continue; }
    out.n++;
    const acc = String(KX[A.accept] || '').split(A.or).map(s => s.trim()).filter(s => s && !/^rule:/i.test(s));
    const rule = (String(KX[A.accept] || '').match(/rule:\s*(\w+)/i) || [])[1] || '';
    const kind = drawn ? 'drawn' : rule ? 'rule ' + rule : acc.length ? 'accept' : KX[A.key] != null ? 'key-only' : 'type-rule';
    const id = (x.paper_id || '') + ' Q' + (x.question || '') + (x.subpart || '') + ' [' + kind + ']';
    const tryOne = async typed => { box.dataset.k = k; box.value = typed; LEARN.strokes[k] = []; if (drawn) { const S = typed === '__key' ? DRAW_MARK.example(drawOne_(KX[F.drawn]), drawFig_(x[F.figure])) : null; LEARN.strokes[k] = S ? S.map(s => { const p = []; for (let j = 0; j + 1 < s.length; j += 2) p.push([Math.round(s[j] / 0.34), Math.round(s[j + 1] / 0.34)]); return p; }) : [[[1, 1], [2, 2]]]; box.value = ''; }
      const g = learnGiven_({ dataset: { k } }, x); if (!g) return { none: 1 }; LEARN.tried[k] = g; await marked(x, g); const ok = learnOk_(x, g), c = cardScore_(x), G = learnGot_(x, g, ok); delete LEARN.tried[k]; if (G && c.of && (String(G.got) !== String(c.got) || 'of ' + G.of !== c.of)) bad('pill and card disagree', id, JSON.stringify([typed.slice(0, 30), G, c])); return { ok, c }; };
    try {
      const keyTyped = drawn ? '__key' : acc[0] || plain(markKeyHead_(KX[A.key]));
      if (!keyTyped) { out.n--; out.typeOnly = (out.typeOnly || 0) + 1; continue; } /* marked by its question type alone (levels, PEEL): no key to type; key-self and mark-levels hold those */
      const a = await tryOne(keyTyped), full = a.c && a.c.of && String(a.c.got) === String(a.c.of).replace(/^of /, '');
      if (a.ok == null) bad('key unmarked: ' + kind, id, keyTyped); else if (a.ok !== true || !full) bad('key not full: ' + kind, id, keyTyped + ' -> ' + JSON.stringify(a));
      if (!drawn && a.ok === true && full && keyTyped.length <= 40) { const kb = kbOf(keyTyped);
        if (kb !== keyTyped) { const b = await tryOne(kb), fb = b.c && b.c.of && String(b.c.got) === String(b.c.of).replace(/^of /, ''); if (b.ok !== true || !fb) bad('keyboard form not full: ' + kind + ' ' + (b.ok == null ? 'unmarked' : 'wrong'), id, JSON.stringify(keyTyped) + ' as ' + JSON.stringify(kb) + ' -> ' + JSON.stringify(b.c)); } }
      const w = await tryOne('zzqx 987654321'); const wg = w.c && w.c.got;
      if (w.ok === true || (wg && wg !== '0')) bad('wrong scores: ' + kind, id, JSON.stringify(w)); else if (a.ok === true && full) out.ok++;
    } catch (e) { bad('throws: ' + kind, id, e.message); }
  }
  window.paint = paint0; box.remove(); return out;
}

/* ON THE CARDS AS A PERSON MEETS THEM (owner, 14 Dec): a few questions of each key's way (accept, rule, key alone, drawn, generated, none
   marks), reached by tapping the Finder's own choices from Task, answered in the card's own box with Enter (learn.js learnSubmit_ ->
   shell.js DO_.answer), the card's own mark read; the save a signed-in child sends read back as the next visit reads it (learn.js
   learnSeed_): the same mark; a stored verdict marked again by the marker today (a "right" no longer right is not shown right, a "wrong"
   that is right is). */
async function onCards(O) { const PER = O.per, MAXN = O.max;
  const wait = ms => new Promise(r => setTimeout(r, ms)), out = { n: 0, cls: {}, ex: {} }, bad = (c, id, d) => { out.cls[c] = (out.cls[c] || 0) + 1; (out.ex[c] = out.ex[c] || []).length < 4 && out.ex[c].push(id + ' ' + String(d).slice(0, 160)); };
  if (!window.CSS || !CSS.escape) window.CSS = Object.assign(window.CSS || {}, { escape: t => String(t).replace(/["\\\]\[]/g, '\\$&') }); /* jsdom has none; a browser has */
  learnLoad_(); while (!LEARN.index) await wait(100);
  const use0 = 'USE0_' in window ? window.USE0_ : LEARN.use; LEARN.use = null; const nS = LEARN.index.slices.length;
  const sl = [...Array(nS).keys()].filter(i => i % O.parts === O.part); /* each page its own share of the library, its answer types picked from it */
  for (let i = 0; i < sl.length; i += 8) await Promise.all(sl.slice(i, i + 8).map(learnSlice_));
  const marked = async (x, g) => { for (let w = 0; w < 1000 && g && learnWait_(x, g); w++) await wait(10); };
  const gen_ = x => !!((LEARN.index || {}).gen || {})[x.paper_id != null ? x.paper_id : x._in], per = {}, pick = [];
  learnRows_().forEach(r => { if (!learnWire_(r) || !learnAsk_(r)) return; const c = (gen_(r) ? 'generated ' : '') + (r.answer_type || 'untyped'); /* its words (accept, drawn key) come with the card: each answer type, each way it was made */
    if (!per[c]) per[c] = r; }); /* each answer type's first in this page's share; the four pages take every fourth type each, so the four cover them all */
  Object.keys(per).sort().filter((c, i) => O.parts === 1 || i % O.parts === O.part).slice(0, MAXN).forEach(c => pick.push(per[c])); out.types = pick.length;
  const KEYS = {}; { const d = await api({ action: 'task', door: 'keys', ids: pick.map(learnWire_) }, true).catch(() => null); Object.assign(KEYS, (d && d.tasks) || {}); } /* the keys to type, from the stand-in alone */
  LEARN.use = use0; window.SAVES_ = [];
  const plain = h => String(h == null ? '' : h).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  for (const r of pick) { const x0 = recOf_(r, r.kind), k = learnKeyOf_(x0), id = (r.paper_id || '') + ' Q' + (r.question || '');
    pathGo_({ t: 'clear' }); await wait(100);
    for (let step = 0; step < 16 && !document.querySelector('.ans-box[data-k="' + CSS.escape(k) + '"]'); step++) {
      const b = [...document.querySelectorAll('#s-stuff [data-do="filter"]')].find(e => { const f = e.dataset.f, v = e.dataset.v; if (!f || v == null || e.dataset.any) return false; const D = detailDef_(f); return !!D && !D.attempt /* your own mark is no address: it moves as you answer */ && detailOwn_(D, x0).some(t => spellKey_(t) === spellKey_(v)); });
      const b2 = b || [...document.querySelectorAll('#s-stuff [data-do="filter"][data-any]')][0]; /* a step its card does not answer (a topic, a level): Does not matter */
      if (!b2) break; const was = JSON.stringify(STUFF.filters); b2.click();
      /* no clock: the next screen is waited for (its path moved, then its choices or the card drawn), however busy the machine */
      for (let w = 0; w < 400 && JSON.stringify(STUFF.filters) === was; w++) await wait(50);
      for (let w = 0; w < 400 && document.querySelector('#s-stuff[data-waiting]'); w++) await wait(50); /* the old choices, dimmed, are not the next screen (shell.js paint keepOld) */
      for (let w = 0; w < 400 && !document.querySelector('.ans-box[data-k="' + CSS.escape(k) + '"]') && !document.querySelector('#s-stuff [data-do="filter"]:not([data-any])'); w++) await wait(50); } /* bounded: a leaf with no box is a card not reached, never a hang */
    const box = document.querySelector('.ans-box[data-k="' + CSS.escape(k) + '"]'); if (!box) { bad('card not reached', id, k); continue; }
    const x = stuffTasksBuild_().find(y => learnKeyOf_(y) === k) || x0, A = learnAsk_(x), F = learnForm_(x), KX = Object.assign({}, x, KEYS[learnWire_(x)] || {}), drawn = !!KX[F.drawn]; out.n++;
    const acc = String(KX[A.accept] || '').split(A.or).map(t => t.trim()).filter(t => t && !/^rule:/i.test(t)), key = drawn ? '' : acc[0] || plain(markKeyHead_(KX[A.key]));
    if (!drawn && !key) { out.n--; continue; }
    const card = () => { const b = document.querySelector('.ans-box[data-k="' + CSS.escape(k) + '"]'), c = b && b.closest('.card'), t = s => { const e = c && c.querySelector('[data-f="' + s + '"]'); return e ? e.textContent.trim() : ''; }; return { got: t('got'), of: t('outOf') }; };
    const enter = async typed => { const S = drawn && typed === key ? DRAW_MARK.example(drawOne_(KX[F.drawn]), drawFig_(x[F.figure])) : null;
      LEARN.strokes[k] = S ? S.map(s => { const p = []; for (let j = 0; j + 1 < s.length; j += 2) p.push([Math.round(s[j] / 0.34), Math.round(s[j + 1] / 0.34)]); return p; }) : drawn ? [[[1, 1], [2, 2]]] : [];
      const b = document.querySelector('.ans-box[data-k="' + CSS.escape(k) + '"]'); b.value = drawn ? '' : typed; b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await marked(x, LEARN.tried[k]); await wait(50); return card(); }; /* the server's mark come, then the card read */
    const full = c => !!c.of && c.got === c.of.replace(/\D+/g, ''), none = c => !c.got || c.got === '0';
    const sent = () => (window.SAVES_.filter(s => s.key === k).pop() || {});
    const reload = async (verdict, answer) => { delete LEARN.tried[k]; LEARN.seeded.delete(k); LEARN.strokes[k] = []; DATA.entries = { mine: { [k]: { verdict, at: 1, answer } } }; learnSeed_(); paint(); await marked(x, LEARN.tried[k]); await wait(50); return card(); };
    const right = await enter(key), s1 = sent(); /* MARKABLE IS THE SERVER'S OWN SAY: null for its own key is "can not be marked yet" (asked apart from the card, so a card that sent nothing is still judged) */
    const said = drawn ? null : await api({ action: 'task', door: 'mark', tasks: [{ id: learnWire_(x), answer: key, verdict: 'sent', row: learnRowOf_(x) }] }, true).catch(() => null);
    const markable = drawn ? !!LEARN.tried[k] && learnOk_(x, LEARN.tried[k]) != null : !!(said && said.marks && Object.values(said.marks[learnWire_(x)] || {}).some(m => m && m.ok != null));
    if (!markable) { if (!none(right)) bad('unmarkable shows a mark', id, JSON.stringify(right)); }
    else { if (!full(right)) bad('key on the card not full', id, JSON.stringify([key.slice(0, 40), right]));
      if (s1.verdict !== 'sent') bad('saved verdict not left to the server (sent)', id, JSON.stringify(s1).slice(0, 120));
      const back = await reload(s1.verdict, s1.answer); if (JSON.stringify(back) !== JSON.stringify(right)) bad('reload says another mark', id, JSON.stringify([right, back])); }
    LEARN.seeded.delete(k); delete LEARN.tried[k]; paint();
    const wrong = await enter('zzqx 987654321'), s2 = sent();
    if (!none(wrong)) bad('wrong answer on the card scores', id, JSON.stringify(wrong));
    if (s2.verdict !== 'sent') bad('saved verdict not left to the server (sent)', id, JSON.stringify(s2).slice(0, 120));
    if (markable && !none(await reload('right', s2.answer))) bad('stored right no longer right shown right', id, s2.answer);
    if (markable && !drawn && !full(await reload('wrong', key))) bad('stored wrong that is right not shown right', id, key.slice(0, 40));
    LEARN.seeded.delete(k); delete LEARN.tried[k]; delete DATA.entries; }
  return out;
}

/* SIX PAGES (CI, 15 Dec: eleven pages ran a shard past its six minutes): each quarter of the library in its own page, every question of it and
   its answer types on their cards; the planted breaks of every question in one page, those of the cards in another, each break known by its own class. */
const ONE_PER = 12, ONE_CARDS = 4; /* CI: 12 of each (each mark a round trip to the server stand-in, owner 24 Dec; was 40) answer type and way made (made-up keys alike); the Enter path is one for every type, shown on four */
const PLANT_CLASS = { wrong: 'wrong scores', card: 'pill and card disagree', unmarked: 'unmarkable but marked', send: 'saved verdict not left to the server (sent)', stale: 'stored right no longer right shown right' };
async function page(plant) {
  const SB = require('../lib/site-browser.js'), share = /^share(\d)/.test(plant) ? +plant.slice(5) : -1, plants = plant === 'plants-cards' ? CARD_PLANTS : plant === 'plants' ? Object.keys(PLANTS).filter(k => CARD_PLANTS.indexOf(k) === -1) : [];
  if (plants.some(k => SERVER_PLANTS.indexOf(k) !== -1)) SB.serverJs(t => plants.filter(k => SERVER_PLANTS.indexOf(k) !== -1).reduce((u, k) => PLANTS[k](u), t)); /* the marker's breaks, in the server */
  const SEEN = t => t.replace('const done_ = (key, label, answer, result, o) => {', 'const done_ = (key, label, answer, result, o) => { (window.SAVES_ = window.SAVES_ || []).push({ key, answer, verdict: result });'); /* what the save sends, read */
  const COLD = t => t.replace('NEXT_WARM_NOT_ = false;\n', 'NEXT_WARM_NOT_ = true;\n'); /* NOTHING WORKED OUT AHEAD (CI, 1 Jan: the look ahead, shell.js nextWarm_, took ~15 s of this page's CPU beside the marks): the marks and the cards are read, not a next tap's speed (tools/checks/tap-work.js, paused-tap.js) */
  const pg = await SB.open({ as: 'child', js: t => COLD(SEEN(plants.filter(k => SERVER_PLANTS.indexOf(k) === -1).reduce((u, k) => PLANTS[k](u), t))), answer: q => (q.action === 'task' && q.what === 'attempt' && q.door === 'save' ? { success: true } : null),
    ready: () => window.PAYLOAD_IN === true && typeof learnLoad_ === 'function' && !!document.querySelector('#s-stuff'), timeout: 90000, settle: 2000 });
  try {
    if (plant === 'plants') return await (await pg.evaluate(inPage, { tenth: true, stride: 5, part: 0, parts: 1 }));
    if (plant === 'plants-cards') return await (await pg.evaluate(onCards, { per: 1, max: 2, part: 0, parts: 4 }));
    await pg.evaluate(() => { learnLoad_(); window.USE0_ = LEARN.use; }); /* the address's own share of the library, for the cards after */
    if (plant === 'one') { /* CI (no held words): one page, the library loaded once, ONE_PER of each answer type and way made answered, ONE_CARDS reached on their cards */
      const e = await (await pg.evaluate(inPage, { stride: 1, per: ONE_PER, part: 0, parts: 1 }));
      return { every: e, cards: await (await pg.evaluate(onCards, { per: 1, max: ONE_CARDS, part: 0, parts: 1 })) }; }
    const e = await (await pg.evaluate(inPage, { stride: 1, part: share, parts: 4 }));
    const g = await (await pg.evaluate(onCards, { per: 1, max: 99, part: share, parts: 4 }));
    return { every: e, cards: g };
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const held = !require('../lib/lib-full.js').ABSENT, shares = held ? ['share0', 'share1', 'share2', 'share3'] : ['one']; /* the full sweep only where the held words are */
  const ins = shares.concat(['plants', 'plants-cards']).map(p => ({ plant: p })), all = require('../lib/site-browser.js').pages(__filename, ins, held ? 4 : 3);
  const ok_ = g => g && !g.error && g.cls, add = (k, a, b) => (a[k] || 0) + (b[k] || 0);
  const sum = gs => gs.reduce((a, b) => (!ok_(a) ? a || { error: 'no page' } : !ok_(b) ? b || { error: 'no page' } : { n: add('n', a, b), ok: add('ok', a, b), unm: add('unm', a, b), typeOnly: add('typeOnly', a, b), types: add('types', a, b),
    cls: Object.assign({}, a.cls, ...Object.keys(b.cls).map(k => ({ [k]: add(k, a.cls, b.cls) }))), ex: Object.assign({}, b.ex, a.ex) }));
  const one = (g, name, only) => { if (!ok_(g)) return ['the page did not open (' + name + '): ' + ((g && g.error) || '')]; if (!g.n) return ['no question with a key was answered (' + name + ')'];
    return Object.keys(g.cls).filter(c => (!only || c.indexOf(only) === 0) && g.cls[c] > (MAX[c] || 0)).map(c => c + ': ' + g.cls[c] + ' (held at ' + (MAX[c] || 0) + '), e.g. ' + (g.ex[c] || []).slice(0, 3).join('; ')); };
  if (plant) return one(all[shares.length + (CARD_PLANTS.indexOf(plant) !== -1 ? 1 : 0)], plant, PLANT_CLASS[plant]); /* each break by its own class, in the page that holds them all */
  const sh = all.slice(0, shares.length), g = sum(sh.map(x => (x && x.every) || x)), c = sum(sh.map(x => (x && x.cards) || x));
  if (ok_(g)) console.log('answer-path: ' + g.n + ' questions answered through the page (' + g.unm + ' that no code can mark, ' + (g.typeOnly || 0) + ' marked by their type alone), ' + g.ok + ' right and wrong as they should be; failures ' + JSON.stringify(g.cls));
  if (ok_(c)) console.log('answer-path: ' + c.n + ' (' + c.types + ' answer types) answered on their cards with Enter, saved and read back; failures ' + JSON.stringify(c.cls));
  return one(g, 'every question').concat(one(c, 'on the cards'));
}
module.exports = { fail: 'an answer does not work out', pass: 'every question with a key: its key scores full marks, a wrong answer 0 or unmarked, pill and card agree',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'a wrong answer let through', p: 'wrong' }, { what: 'the card out of step with the pill', p: 'card' }, { what: 'Enter sends nothing', p: 'send' }, { what: 'a stored right kept though wrong now', p: 'stale' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('answer-path: ' + x));
  const caught = module.exports.breaks.every(b => faults(b.p).length > 0); if (!caught) console.error('answer-path: a planted break was not caught');
  console.log('answer-path: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
