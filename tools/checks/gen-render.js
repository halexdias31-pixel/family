/* @family. — tools/checks/gen-render.js A GENERATED QUESTION ON THE SITE'S OWN CARD, WHOLE AND MARKED (owner, 21 Dec: any learning-web question,
   done without testing it himself). tools/checks/gen-mark.js proves every generated question's words and marking in code; this opens them
   on the page (jsdom, signed in as the made-up student, tools/lib/site-browser.js), as a student reaches them: Task › Questions › the set
   (its address, as a link opens it), then its question's number. Every template that draws a figure or takes a drawing, and the first
   template of each subject: the card shows its words with no raw notation, its answer box (or drawing pad), its figure where its words
   have one; then its key typed in the box and Enter scores full marks on the card. Planted: the answer box not drawn; Enter sends nothing.
   because: owner (every question shown, markable and good) */
'use strict';
const { spawnSync } = require('child_process');
/* THE DETAILS A SET'S ADDRESS IS MADE OF, in the Finder's order (tools/checks/feel.js takes them from here) */
const ADDR_FIELDS = ['exam', 'keyStage', 'tier', 'examBoard', 'examYear', 'month', 'topic', 'subTopic', 'topicPart', 'topicDetail', 'topicPoint', 'webLevel', 'set']; /* its topic path and level too (owner, 22 Dec) */
const RAW = /\{[^}]*\}|\bNaN\b|\bundefined\b|\[object |\\[a-z]+|\^|\$/;
const PLANTS = { box: t => t.replace("box: ['input', { class: 'ans-box', type: 'text' }]", "box: ['input', { class: 'ans-gone', type: 'text' }]").replace("'long-box': ['textarea', { class: 'ans-box', rows: '1' }]", "'long-box': ['textarea', { class: 'ans-gone', rows: '1' }]"),
  send: t => t.replace('const learnSend_ = t => {', 'const learnSend_ = t => { return;') };
/* WHICH TEMPLATES: each with a figure or a drawing, and the first of each subject (data/questions.json order) */
/* IN TWO HALVES (26 Dec: one page walking every template took 302 s on the runner, past a shard's share of its 6 minutes): this rule opens
   the first half, tools/checks/gen-render-2.js the second, each its own pages; together every template, as before. */
/* THE CLEAN WALK IN TWO PAGES, SIDE BY SIDE (28 Dec: one page walking a half's 26 templates took 120-170 s on the runner, a shard's longest pole):
   `part` 1 or 2 takes every other template of the half; both pages run at once with the planted ones, and their faults are put together. */
/* the half's whole list, worked out once by the rule's own process and handed to each page (`list`: the generator's table took ~9 s a page) */
const PARTS_ = 2; /* the clean walk's pages (31 Dec: three were no faster: each template is ~2 s of the site's own paint, and pages side by side share the runner's four cores) */
function picks(few, half, part, list) {
  const these = list || halfOf_(half);
  return few ? these.slice(0, 3) : these.filter((t, i) => !part || i % PARTS_ === part - 1);
}
function halfOf_(half) {
  const QG = require('../lib/qgen.js'), CU = require('../lib/curriculum.js'), seen = new Set(), subj = new Set(), out = [];
  QG.bindings(QG.table(), CU.entries()).filter(x => x.b).forEach(x => { const t = x.b; if (seen.has(t.id)) return;
    const s = String(x.e.subject || x.e.file); if (t.diagram || t.draw || !subj.has(s)) { out.push(t.id); subj.add(s); } seen.add(t.id); });
  const mid = Math.ceil(out.length / 2);
  return half === 2 ? out.slice(mid) : out.slice(0, mid);
}
/* FIRST, ONCE FOR THE HALF, EACH PICKED TEMPLATE'S FIRST QUESTION AND THE ADDRESS OF ITS SET (28 Dec: every page found these afresh, each with
   every slice in hand, ~2.8 GB a page, four at once on the runner; this page holds no plant, so its answer is the same for all): `--one`. */
const READY = { as: 'student', ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 300 };
/* THE SLICES THAT HOLD THEM (31 Dec: loading all 82 slices to find the picked templates' rows took most of this page): every slice whose
   file on disk names a picked template's generated row; the page still reads its rows itself, in its own order, and loads the rest if any is missing */
function holders_(want) {
  const fs = require('fs'), path = require('path'), { ROOT } = require('../lib/gen.js'), S = require(path.join(ROOT, 'data/settings/settings.json'));
  let ix; try { ix = JSON.parse(fs.readFileSync(path.join(ROOT, S.oneSchema.value.activities.question.slices), 'utf8')); } catch (e) { return []; }
  const re = new RegExp('Q-GEN-(?:[A-Z]+-)*(?:' + want.map(t => t.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')).join('|') + ')-[0-9a-f]{8}-');
  return (ix.slices || []).map((s, i) => { try { return re.test(fs.readFileSync(path.join(ROOT, s.file), 'utf8')) ? i : -1; } catch (e) { return -1; } }).filter(i => i >= 0);
}
async function ones(half, list) {
  const SB = require('../lib/site-browser.js'), want = new Set(picks(false, half, 0, list)), ready = READY;
  const pg = await SB.open(ready), near = holders_([...want]);
  const ONE = await pg.evaluate(async ([W, F, NEAR]) => { learnLoad_(); while (!LEARN.index) await new Promise(r => setTimeout(r, 100));
    LEARN.use = null; const n = LEARN.index.slices.length, got = new Set(), load = async is => { for (let i = 0; i < is.length; i += 8) await Promise.all(is.slice(i, i + 8).map(j => { got.add(j); return learnSlice_(j); })); };
    const ofT = x => { const m = /^Q-GEN-(?:[A-Z]+-)*(.+?)-[0-9a-f]{8}-/.exec(x.row_id || ''); return m && W.indexOf(m[1]) !== -1 ? m[1] : null; };
    await load(NEAR.filter(i => i < n)); /* the slices whose file names a picked template's row first; then, if one is still missing, every other slice, as before */
    if (W.some(t => !learnRows_().some(x => ofT(x) === t))) await load([...Array(n).keys()].filter(i => !got.has(i)));
    const one = {}; learnRows_().forEach(x => { const m = /^Q-GEN-(?:[A-Z]+-)*(.+?)-[0-9a-f]{8}-/.exec(x.row_id || ''); if (m && W.indexOf(m[1]) !== -1 && !one[m[1]]) one[m[1]] = x; });
    const out = {}; Object.keys(one).forEach(k => { const T = one[k], q = ['type=Task', 'category=Answer'];
      F.forEach(f => { const d = detailDef_(f), w = d && detailOwn_(d, T)[0]; if (w != null && w !== '') q.push(f + '=' + encodeURIComponent(w)); });
      q.push('paperSide=Question'); out[k] = { row_id: T.row_id, question: String(T.question), marks: Number(T.marks) || 1, at: q.join('&') }; });
    return out; }, [[...want], ADDR_FIELDS, near]);
  await pg.close(); SB.closeAll && SB.closeAll(); return ONE;
}
async function page(plant, half, part, one, list) {
  const SB = require('../lib/site-browser.js'), want = new Set(picks(!!plant, half, part, list)), ready = READY, ONE = {};
  Object.keys(one || {}).forEach(k => { if (want.has(k)) ONE[k] = one[k]; });
  const faults = plant || part > 1 ? [] : picks(false, half, 0, list).filter(k => !ONE[k] && !(one || {})[k]).map(k => k + ': no question of it in the library'); /* said once, by the clean walk's first page */
  /* THEN A FRESH PAGE, AS A STUDENT: each set's address, its question's number tapped, the card read, its key typed and Enter */
  const p2 = await SB.open(Object.assign({ js: PLANTS[plant] }, ready));
  await p2.evaluate(O => { window.__one = O;
    /* the question's box, pad or planted box under #s-stuff (as the selector '#s-stuff [data-k="q:<id>"]:is(.ans-box, .ans-gone, .ans-pad)', without
       jsdom's slow :is, ~7 s a page): every element of that key, the first holding one of the three classes */
    window.__box = id => { const s = document.getElementById('s-stuff'); return s ? [...s.querySelectorAll('[data-k="q:' + id + '"]')].find(e => ['ans-box', 'ans-gone', 'ans-pad'].some(c => e.classList.contains(c))) || null : null; }; if (!window.CSS || !CSS.escape) window.CSS = Object.assign(window.CSS || {}, { escape: t => String(t).replace(/["\\\]\[]/g, '\\$&') }); /* jsdom has none; a browser has */ }, ONE);
  for (const k of Object.keys(ONE)) {
    let r = null;
    for (let tries = 0; tries < 2 && !(r && r.reached); tries++) {
      /* the address as a link opens it: the page's own popstate (js/shell.js) reads and paints it, waited for here (31 Dec: set and painted
         by hand, jsdom's popstate came after the number's tap, read the address again and painted the whole set a second time, ~0.4 s a template) */
      await p2.evaluate(k => new Promise(done => { const at = '#' + window.__one[k].at; if (location.hash === at) { addrRead_(); paint(); return done(); }
        const t = setTimeout(() => { removeEventListener('popstate', go); addrRead_(); paint(); done(); }, 2000), go = () => { clearTimeout(t); removeEventListener('popstate', go); setTimeout(done, 0); };
        addEventListener('popstate', go); location.hash = at; }), k);
      const has = () => p2.evaluate(k => !!window.__box(window.__one[k].row_id), k);
      for (let i = 0; i < 6 && !(await has()); i++) {
        await p2.evaluate(k => { const T = window.__one[k], bs = [...document.querySelectorAll('#s-stuff [data-do="filter"]')];
          const b = bs.find(e => e.textContent.trim() === T.question) || bs.find(e => e.textContent.trim() === '@family')
            || bs.find(e => e.dataset.any && e.dataset.f !== 'question'); /* a wider step the set's address leaves open (a country): Does not matter */ if (b) b.click(); }, k);
        await p2.waitForFunction(() => STORE.flying === 0, null, { timeout: 2000, polling: 30 }).catch(() => {}); await p2.waitForTimeout(40);
      }
      r = await p2.evaluate(async ([k, RAWS]) => { const RAW = new RegExp(RAWS); const T = window.__one[k], id = 'q:' + T.row_id, el = window.__box(T.row_id);
        if (!el) return { reached: false };
        const card = el.closest('.card'), out = { reached: true, bad: [] }, words = { textContent: [...card.querySelectorAll('.words')].map(w => w.textContent).join(' ') };
        if (![...card.querySelectorAll('.words')].some(w => w.textContent.trim())) out.bad.push('its card shows no words'); /* a figure has a words box of its own, before the words */
        else if (RAW.test(words.textContent)) out.bad.push('its card shows raw notation: ' + words.textContent.slice(0, 90));
        const x = learnRows_().find(r => r.row_id === T.row_id), w = LEARN.words[id] || {};
        if (w.diagram && !card.querySelector('svg')) out.bad.push('its figure is not drawn');
        const box = card.querySelector('.ans-box');
        if (!box && !card.querySelector('.ans-pad')) { out.bad.push('its card has no answer box'); return out; }
        /* its key from the stand-in's test-only door (tools/lib/site-browser.js `keys`): the phone holds none (owner, 24 Dec: marked on the server) */
        const kd = await api({ action: 'task', door: 'keys', ids: [id] }).catch(() => null), K = (kd && kd.tasks && kd.tasks[id]) || {};
        if (!box || K.draw_answer || K.scheme_points) return out; /* a drawing or a task: proved by one-draw and the scheme marker */
        const key = String(K.accept || '').split('|').map(s => s.trim()).find(s => s && !/^rule:/i.test(s));
        if (!key) return out;
        box.value = key; box.focus(); box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        for (let i = 0; i < 40; i++) { const g = document.querySelector('#s-stuff [data-k="' + id + '"]'); const c = g && g.closest('.card'), got = c && c.querySelector('[data-f="got"]');
          if (got && Number(got.textContent) === T.marks) return out; await new Promise(r => setTimeout(r, 50)); }
        const c = (document.querySelector('#s-stuff [data-k="' + id + '"]') || document.body).closest('.card'), got = c && c.querySelector('[data-f="got"]');
        out.bad.push('its key "' + key + '" typed and Enter scored ' + (got ? got.textContent : 'nothing') + ' of ' + T.marks); return out; }, [k, RAW.source]);
    }
    if (!r.reached) faults.push(k + ': its question was not reached by its set\'s address and number');
    else r.bad.forEach(b => faults.push(k + ': ' + b));
    if (plant && faults.length) break; /* a planted page stops at its first fault (caught; the templates after it are not needed) */
  }
  await p2.close(); SB.closeAll && SB.closeAll();
  return { n: Object.keys(ONE).length, faults };
}
const ONES_ = {}, LISTS_ = {};
function faults(plant, file, half) {
  const h = half || 1, PO = require('../lib/pages-at-once.js'), list = LISTS_[h] || (LISTS_[h] = halfOf_(h));
  if (!ONES_[h]) { const r = require('child_process').spawnSync(process.execPath, [__filename, '--one'], { input: JSON.stringify({ half: h, list }), encoding: 'utf8', timeout: 170000, maxBuffer: 1 << 26 });
    try { ONES_[h] = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; } }
  const one = ONES_[h], clean = [...Array(PARTS_).keys()].map(i => ({ plant: '', half: h, part: i + 1, one, list })), br = BREAKS.map(b => ({ plant: b.p, half: h, one, list }));
  const all = clean.concat(br);
  const ins = plant ? [{ plant: plant.p, half: h, one, list }] : clean, os = []; /* every page at once */
  for (const x of ins) { const r = PO.page(file || __filename, x, all); try { os.push(JSON.parse(r.stdout)); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; } }
  if (!plant) console.log('gen-render: ' + os.reduce((n, o) => n + o.n, 0) + ' generated templates opened on their cards (half ' + h + ')');
  return [].concat(...os.map(o => o.faults));
}
const BREAKS = [{ what: 'the answer box not drawn', p: 'box' }, { what: 'Enter sends nothing', p: 'send' }];
module.exports = { RAW,
  fail: 'a generated question is not whole on its card, or its key does not score there',
  pass: 'each generated template with a figure or drawing, and one per subject, whole on its card and its key scoring full marks',
  run: (text, tracked, plant) => faults(plant),
  breaks: BREAKS,
  ADDR_FIELDS, page, faults,
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => (j => page(j.plant, j.half, j.part, j.one, j.list))(JSON.parse(s)).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module && process.argv[2] === '--one') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => (j => ones(j.half, j.list))(JSON.parse(s)).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('gen-render: ' + x)); process.exit(f.length ? 1 : 0); }
