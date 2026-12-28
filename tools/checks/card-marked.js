/* @family. — tools/checks/card-marked.js A QUESTION CARD, MARKED (owner, 23 Dec; owner.json "Questions as items", "Tags on a question card",
   "How the site moves"). On the guest's page, a set of questions drawn whole:
   1. no card repeats a choice the Finder path made (as a pill or as its name; 23 Dec a mark scheme card said its set's name);
   2. every question card has its two marks tags (got, of N), one answer place (one card per part, each its own number), and only action tags
      can be tapped: anything with a tap on a card is a card tool (Readable, Drawable, Speakable, Shareable) or a file; a description tag never;
   3. answered: only the got tag changes (0 -> 1), nothing else appears, no card moves (23 Dec: answering flipped every question and its mark
      scheme), and the page is still (23 Dec: a guest's answer asked for its entries, got none, and asked again on every paint for ever);
   4. answered again: the box is still there, the got tag follows the latest try, and every try is kept;
   5. every card is a question: no mark scheme is its own card (owner, 24 Dec: it is read on its question's card, tools/checks/scheme-card.js).
   (An answered card leaving a filtered view is tools/checks/finder-mark.js.)
   Planted: the got tag made tappable; a word put on a card once marked; the endless re-ask; mark schemes drawn as their own cards.
   because: should.once+should.now+persons */
'use strict';
const AT = '#type=Task&category=Answer&subject=Maths&madeBy=%40family&keyStage=KS2&_guest=1';
const PAGE_MS = 60000;
const PLANTS = {
  tap: t => t.replace("pill_('said', { data: { f: i === 0 && t !== c.of ? 'got' : 'outOf' }, text: t })", "pill_('said', { do: 'filter', data: { f: i === 0 && t !== c.of ? 'got' : 'outOf' }, text: t })"),
  word: t => t.replace("return c.of ? pill_('pair', { join: ''", "return c.of ? (c.got && c.got !== '0' ? '<p class=\"plant\">Well done</p>' : '') + pill_('pair', { join: ''"),
  loop: t => t.replace("if (!g) { ENTRY_FILL[k] = ENTRY_FILL[k] || []; return; }", "if (!g) { askDone_('entry:' + k); return; }"),
  scheme: t => t.replace('return out.filter(x => !learnShort_(x)', 'return out.flatMap(x => [x, (LEARN_SCHEME_.get(x) || {}).m]).filter(Boolean).filter(x => !learnShort_(x)')
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]'), timeout: 60000, js: plant ? PLANTS[plant] : undefined });
  await SB.settled(pg);
  await pg.evaluate(() => learnLoad_()); await pg.waitForFunction(() => !!LEARN.index && STORE.flying === 0, null, { timeout: 60000 });
  await pg.evaluate(() => { const S = detailDef_('set'), n = {}; kept_(stuffTasksBuild_()).forEach(x => { if (cardScore_(x).of) detailOwn_(S, x).forEach(v => { n[v] = (n[v] || 0) + 1; }); });
    const v = Object.keys(n).find(k => n[k] >= 3); if (v) pathGo_({ t: 'add', detail: 'set', value: v }); });
  await SB.settled(pg);
  for (let i = 0; i < 8 && await pg.evaluate(() => !document.querySelector('#s-stuff .card .pair') && !!document.querySelector('#s-stuff [data-do="filter"][data-any]')); i++) {
    await pg.evaluate(() => document.querySelector('#s-stuff [data-do="filter"][data-any]').click()); await SB.settled(pg); }
  const look = () => pg.evaluate(() => {
    const key = v => String(v).trim().toLowerCase(), path = STUFF.filters.filter(c => c.value !== ANY_ && !/^\d+$/.test(String(c.value))).map(c => key(c.value));
    const cards = [...document.querySelectorAll('#s-stuff .card')];
    return cards.map(c => { const q = !!c.querySelector('.pair'), box = c.querySelector('.ans-box');
      return { q, k: box ? box.dataset.k + (q ? '' : '|side') : '', num: (c.querySelector('[data-f="questionNumber"]') || {}).textContent || '',
        said: [...c.querySelectorAll('.pill, .name')].filter(e => !e.querySelector('.pill')).map(e => e.textContent.trim()).filter(t => path.indexOf(key(t)) !== -1),
        taps: [...c.querySelectorAll('[data-do], a[href], button')].filter(e => !(e.dataset.do === 'card-tool' || e.dataset.do === 'link')).map(e => (e.dataset.do || e.tagName) + ':' + (e.dataset.f || e.textContent.trim())),
        got: (c.querySelector('[data-f="got"]') || {}).textContent || '', of: !!c.querySelector('[data-f="outOf"]'), places: c.querySelectorAll('.ans-box, canvas').length,
        bare: c.outerHTML.replace(/(data-f="got"[^>]*>)[^<]*/, '$1').replace(/value="[^"]*"/g, '') }; }); });
  const before = await look();
  const first = before.find(c => c.q);
  if (!first) { SB.closeAll(); return { none: true }; }
  await pg.evaluate(() => { if (!window.CSS) window.CSS = {}; if (!CSS.escape) CSS.escape = s => String(s).replace(/["\\]/g, c => '\\' + c); });
  const answer = (k, v) => pg.evaluate(o => { const b = document.querySelector('#s-stuff .ans-box[data-k="' + o.k.replace(/"/g, '\\"') + '"]:not([data-task])'); b.value = o.v; learnSubmit_(b); }, { k, v });
  /* its key from the stand-in's test-only door (tools/lib/site-browser.js `keys`): the phone holds none (owner, 24 Dec: marked on the server) */
  const right = await pg.evaluate(async k => { const x = stuffTasksBuild_().find(r => learnKeyOf_(r) === k); if (!x) return ''; const t = learnWire_(x);
    const d = await api({ action: 'task', door: 'keys', ids: [t] }).catch(() => null), w = (d && d.tasks && d.tasks[t]) || {}; return String(w.accept || '').split('|')[0]; }, first.k);
  await answer(first.k, right || 'x'); await SB.settled(pg, { timeout: 8000 }).catch(() => {});
  const still = await pg.evaluate(async () => { let n = 0; const o = new MutationObserver(m => { n += m.length; }); o.observe(document.getElementById('s-stuff'), { subtree: true, childList: true, attributes: true, characterData: true });
    await new Promise(r => setTimeout(r, 1500)); o.disconnect(); return n; });
  const after = await look();
  await answer(first.k, 'zz-not-it'); await SB.settled(pg, { timeout: 8000 }).catch(() => {});
  const again = await look();
  const kept = await pg.evaluate(k => (typeof ENTRY_HOLD === 'object' && ENTRY_HOLD[k] || []).length, first.k);
  SB.closeAll();
  return { before, after, again, still, kept, k: first.k, right: !!right };
}
/* EVERY PAGE AT ONCE (CI, 28 Dec: one page after another ran shards out of their 6 minutes): the clean page and each planted one asked for
   together on the first call (SB.pages, side by side, each kept, each still time-boxed at PAGE_MS). */
function faults(plant) {
  const K = [''].concat(Object.keys(PLANTS)), s = require('../lib/site-browser.js').pages(__filename, K.map(p => ({ plant: p })), 3, PAGE_MS)[K.indexOf(plant && plant.kind || '')];
  if (!s || s.error) return ['the page did not open or finish: ' + String(s && s.error).slice(0, 300)];
  if (s.none) return ['no question card was drawn'];
  const out = [], B = s.before, A = s.after, G = s.again;
  B.forEach(c => { if (c.said.length) out.push('a card repeats the path\'s choice: ' + c.said.join(', '));
    if (c.taps.length) out.push('a card has a tap that is no action tag: ' + c.taps.join(', '));
    if (c.q && (!c.of || c.got === '')) out.push('a question card lacks its two marks tags (' + (c.num || c.k) + ')');
    if (c.q && c.places !== 1) out.push('a question card has ' + c.places + ' answer places (one card per part)'); });
  if (B.some(c => !c.q)) out.push('a mark scheme drew its own card (' + B.filter(c => !c.q).length + ')');
  const nums = B.filter(c => c.q && c.num).map(c => c.num); if (new Set(nums).size !== nums.length) out.push('two question cards share a number (a part not its own card)');
  const a = A.find(c => c.k === s.k), b = B.find(c => c.k === s.k);
  if (!a) out.push('the answered card left an unfiltered view');
  else {
    if (s.right && a.got === b.got) out.push('the got tag did not change when marked (' + b.got + ' -> ' + a.got + ')');
    if (a.bare !== b.bare) out.push('something besides the got tag changed on the marked card');
  }
  if (A.map(c => c.k).join() !== B.map(c => c.k).join()) out.push('cards moved when one was answered');
  if (A.some((c, i) => B[i] && c.k !== s.k && c.bare !== B[i].bare)) out.push('another card changed when one was answered');
  if (s.still > 0) out.push('the page kept changing after an answer (' + s.still + ' changes in 1.5 s)');
  const g = G.find(c => c.k === s.k);
  if (!g || g.places !== 1) out.push('the answered card cannot be tried again');
  else if (s.right && g.got !== '0') out.push('the got tag did not follow the latest try (' + g.got + ')');
  if (s.kept < 2) out.push('not every try was kept (' + s.kept + ' of 2)');
  return out;
}
module.exports = { fail: 'a question card repeats the path, taps a description, or changes more than its mark when answered', pass: 'question cards: own details, two marks tags, action tags only; marked, only the got tag changes; tried again, every try kept',
  run: (t, tr, p) => faults(p), breaks: Object.keys(PLANTS).map(kind => ({ what: 'planted: ' + kind, kind })) };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const pl = process.argv[2]; const f = faults(pl ? { kind: pl } : null); f.forEach(x => console.error('card-marked: ' + x)); console.log('card-marked: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
