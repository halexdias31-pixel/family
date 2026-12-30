/* @family. — tools/checks/docket.js THE DOCKET, ONE SET OF PAGES (7 Dec: docket-owner, docket-lessons and card-row merged onto one
   fixture, tools/fixtures/owner-docket.js, the owner's Docket and his lessons, so each page answers all three; every assertion and plant
   kept). A made-up child's page with the anonymised owner Docket (seeded random tasks of every schema field) and the owner's lesson shapes,
   its clock held on the Sunday or the Monday. The three, as they were:

   OWNER: THE OWNER'S DOCKET, ONE PAGE PER SEED (owner, 7 Dec: overlapping Docket checks merged, every assertion and
   plant kept; was docket-props, area-facet and list-heads, which opened the same page fourteen times). On a made-up child's page with the
   anonymised owner Docket (tools/fixtures/owner-docket.js) and seeded random tasks of every schema field, at several seeds:
   - THE DOCKET HOLDS FOR EVERY TASK (refactor 3b): each card a non-empty body or pills, no "· N" in its title, never "Untitled", exactly the
     one action row; no two cards alike (one key each); completing one (Submit) never removes it.
   - NO FREE-TYPED LABEL (owner, 21 Dec): no Docket card carries a category pill; a title's lead word ("Car: …") stays in its title.
   - A FACET THAT ORDERS A LIST HEADS IT (3i, #1687's one boundary): today's rows first, unheaded, then one "Later" heading right before the
     first later row; never a card pill, never a step; no Docket-only screen code (tickListPart_).
   Planted: a "· N" title, a second action row, the heading never drawn, the heading as a pill (in js/shell.js cardSplit_).
   because: should.once+owner+site.form+word:time 

   LESSONS: EVERY LESSON IN THE WEEK AHEAD IS ON THE DOCKET (owner, 6 Dec: Monday's new lessons, the daily
   sessions and Wednesday's were missing; a lesson showed only its next date): on a made-up child's page (jsdom, the clock held on Sunday 6 Dec
   2026), lessons of the owner's shapes: weekly from tomorrow (not yet begun), weekdays with a cancelled date, and a list of dates. Each
   occurrence in the next seven days is its own row, the cancelled one is not, and none is drawn twice. The page runs in a child process. 

   ROW: ONE BOTTOM ROW, NOTHING ELSE (owner, 7 Dec): kinds.json's one list (`actions.value`) is exactly
   Submit, Calculator, Read aloud, Share, Draw, Ruler, and no kind keeps card actions of its own; on a made-up child's Docket (tools/lib/site-browser.js,
   jsdom) every tappable thing on a card is a pill that narrows the Finder, its tick or answer, or one of those tools, in that order, once.
   Planted: a Docket button back on the card. because: should.once+site.form */
'use strict';
const F = require('../fixtures/owner-docket.js');
/* THE PAGES: three seeds, the lessons on both days (the first and last on the Monday, the second on the Sunday); each plant on the first. */
const RUNS = [{ seed: 11, now: F.MON }, { seed: 2024, now: F.SUN }, { seed: 77, now: F.MON }];
/* THE LESSONS' PAGES (owner, 13 Dec: a lesson is a task shared with the child): the Monday, then the Sunday; each lessons plant on the Monday. */
const LESSON_RUNS = [{ seed: 1, now: F.MON }, { seed: 1, now: F.SUN }];
const PLANTS = {
  /* owner */
  dotn: t => t.replace("L || tk ? esc(sp.title ||", "L || tk ? esc(sp.title + ' · 4' ||"),
  tworows: t => t.replace("actsPart_(x)]", "actsPart_(x), actsPart_(x)]"),
  head: t => t.replace("shown.map((x, i) => card_(x,", "shown.map((x, i) => (i ? '' : pill_('day', { html: [pill_('day-name', { text: 'Later' })] })) + card_(x,"),
  /* lessons */
  range: t => t.replace('when: [day, at].filter(Boolean)', "when: [day, at ? at + '\\u2013' + at : ''].filter(Boolean)"),
  twice: t => t.replace('got.push({ x, t, i, m: tickDueAt_(x, now), done: learnDone_(x, t) >= 1 }); });', 'got.push({ x, t, i, m: tickDueAt_(x, now), done: learnDone_(x, t) >= 1 }); if (x.sharedId) got.push({ x, t: t + "@again", i, m: tickDueAt_(x, now), done: false }); });'),
  end: t => t.replace('const tickEnd_ = i => { const v', 'const tickEnd_ = i => { if (i && i.end) return null; const v') /* the one end (tickEnd_) not read */,
  /* row */
  tick: t => t.replace("return row + (ownCardOf_(x) && SIGN.step === 'change' ? pinPart_() : '') + (on ? cardToolPart_(x, k, on) : '');", "return row + pill_('choice', { do: 'tick', data: { k }, text: 'o' }) + (on ? cardToolPart_(x, k, on) : '');"), docket: t => t.replace("return row + (ownCardOf_(x) && SIGN.step === 'change' ? pinPart_() : '') + (on ? cardToolPart_(x, k, on) : '');", "return row + pill_('choice', { do: 'dk-item', data: { k }, text: 'Docket' }) + (on ? cardToolPart_(x, k, on) : '');") };
async function page(seed, now, plant, docket, lessons) {
  const SB = require('../lib/site-browser.js');
  const c0 = F.CELL(); c0.lists[0].tasks = c0.lists[0].tasks.concat(F.random(seed, 20));
  const cell = F.NOW_CELL(c0); /* the Docket as served now: no reading plans */
  const answer = q => ((q.action === 'task' && q.what + ':' + q.door === 'docket:fetch') && (docket || lessons) ? { success: true, todo: JSON.stringify(docket ? cell : { v: 1, lists: [{ name: 'Docket', tasks: [] }] }), shared: lessons === 'one' ? F.LESSONS().filter(l => l.id === 'L11') /* one shared card beside one's own (the row's breaks), not every lesson shape */ : lessons ? F.LESSONS() : [] } : null); /* the lessons are shared tasks (owner, 13 Dec) */
  /* every page counts its per-date work (lessons: bounded before per-date work) */
  const js = t => (plant ? PLANTS[plant](t) : t);
  const pg = await SB.open({ as: 'child', at: docket && !lessons ? '#type=Task&whose=Made%20by%20me' : '#type=Task&whose=Shared%20with%20me' /* the lessons are tasks shared with the child */, answer, js, now, ready: () => !!document.querySelector('#s-stuff article.card'), timeout: 90000 });
  await SB.settled(pg);
  /* lessons: each lesson row, the per-date work, and the timed lesson's pills */
  const rows = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff article[data-k]')].map(e => [e.getAttribute('data-k'), e.getAttribute('data-at') || '']).filter(k => /:(?:shared-)?L\d+(?:@|$)/.test(k[0])).map(k => k.join(' at ')));
  const lcards = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff article[data-k]')].filter(e => /:(?:shared-)?L11(?:@|$)/.test(e.getAttribute('data-k'))).map(e => [...e.querySelectorAll('.pill, [class*=pill]')].map(p => p.textContent.trim()).filter(Boolean).concat([e.textContent.replace(/\s+/g, ' ')])));
  /* row: what each card lets one tap */
  /* the items built once, each card's found by its key (was built again per card) */
  const tools = await pg.evaluate(() => { const byK = new Map(); stuffTasksBuild_().forEach(y => { const k = pickKey_(y); if (!byK.has(k)) byK.set(k, y); }); return [...document.querySelectorAll('#s-stuff .card')].filter(c => !c.querySelector('[data-sign]')).map(c => { const k = (c.querySelector('[data-do="card-tool"]') || { dataset: {} }).dataset.k, x = byK.get(k) || {};
    return { own: !!x.keyKind && !x.sharedId, ask: !!c.querySelector('.ans-box'), q: taskAct_(x) === 'answer', does: [...c.querySelectorAll('[data-do]')].filter(b => b !== c).map(b => b.dataset.do + (b.dataset.t ? ':' + b.dataset.t : '')) }; }); });
  const read = () => pg.evaluate(() => [...document.querySelectorAll('#s-stuff article.card')].filter(c => !c.querySelector('[data-sign]') /* the New task card on top (owner, 24 Dec): a card like Sign in, no task of the list */).map(c => ({ k: c.getAttribute('data-k'),
    title: (c.querySelector('p.item > .name') || {}).textContent || '', /* its name tag (owner, 13 Dec card spec) */
    pills: c.querySelectorAll('p.item .pill:not(.name)').length, rows: c.querySelectorAll('p.chips[data-toggles]').length, text: c.textContent,
    area: (c.querySelector('[data-f="category"]') || {}).textContent || '', said: [...c.querySelectorAll('p.item > :not([data-f="category"]):not(.name)')].map(p => p.textContent.trim().toLowerCase()) })));
  /* the one boundary, read off the screen in order: each card's side (day, by its row) and each heading */
  const heads = await pg.evaluate(() => {
    const later = sayRaw_({ w: 'dk-later' }), none = sayRaw_({ w: 'dk-no-date' }), rows = listRows_(stuffTasksBuild_()).filter(x => x._t), F = detailDef_('day'), byK = new Map(rows.map(x => [x._t, x]));
    const seq = [...document.querySelectorAll('#s-stuff > *, #s-stuff .day, #s-stuff article.card')].filter((e, i, a) => a.indexOf(e) === i && !(e.matches('article.card') && e.querySelector('[data-sign="new"]'))) /* the New task card, the blank task at the bottom (new-task-last.js), is no dated row */
      .map(e => (e.matches('article.card') ? { card: e.dataset.k || '', day: byK.has(e.dataset.k) ? (detailOwn_(F, byK.get(e.dataset.k))[0] || '') : '', pill: !!e.querySelector('[data-f="day"]') }
        : /\bday\b/.test(e.className) ? { head: e.textContent.trim() } : null)).filter(Boolean);
    return { later, none, seq, step: nextSteps(rows).some(g => g.some(c => c.step.detail === 'day')), listPart: typeof tickListPart_ === 'function' }; });
  const before = await read(), first = before.find(c => c.rows) || {};
  await pg.evaluate(k => { const c = [...document.querySelectorAll('#s-stuff article.card')].find(x => x.getAttribute('data-k') === k);
    const b = c && c.querySelector('.ans-box[data-k]'); if (b) { b.value = b.value || 'done'; b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); } }, first.k); /* Enter saves (no Submit tag) */
  await SB.settled(pg);
  const after = await read();
  await pg.close(); SB.closeAll && SB.closeAll();
  return { seed, before, after, done: first.k || '', heads, rows, cards: lcards, tools };
}
/* the pages: every run unplanted, with the Docket and the lessons; each plant on the first run (the Monday) with only the part its break
   reads (the 20,000-date lesson costs a page seconds that the Docket's breaks never read, and the Docket the lessons' breaks) */
const INPUTS_ = () => { const area = p => module.exports.breaks.find(b => b.p === p).area;
  return RUNS.map(r => Object.assign({ plant: '', docket: true, lessons: false }, r)).concat(LESSON_RUNS.map(r => Object.assign({ plant: '', docket: false, lessons: true }, r)), Object.keys(PLANTS).map(plant => Object.assign({ plant, docket: area(plant) !== 'lessons', lessons: area(plant) === 'lessons' ? true : area(plant) === 'row' ? 'one' : false }, area(plant) === 'lessons' ? LESSON_RUNS[0] : RUNS[0]))); };
let INPUTS = null;
const seen = plant => { INPUTS = INPUTS || INPUTS_(); const all = require('../lib/site-browser.js').pages(__filename, INPUTS, 2); return plant === 'lessons' ? all.slice(RUNS.length, RUNS.length + LESSON_RUNS.length) : plant ? [all[INPUTS.findIndex(i => i.plant === plant)]] : all.slice(0, RUNS.length); };
const opened = g => (!g || g.error ? ['the page did not open: ' + ((g && g.error) || '')] : null);
/* OWNER: on each run */
function owner(read, plant) {
  const out = [];
  /* the heading is never a card pill: drawn and proven on the page by tools/checks/list-order.js (its break `headpill`) */
  seen(plant).forEach(g => {
    const no = opened(g); if (no) { out.push(no[0]); return; }
    const at = 'seed ' + g.seed;
    if (!g.before.length) out.push(at + ': no cards');
    /* the Docket holds for every task */
    const seen = {};
    g.before.forEach(c => { const w = at + ' card "' + c.title.slice(0, 40) + '": ';
      if (!c.title.trim() && !c.pills) out.push(w + 'no body and no pills');
      if (/·\s*\d+\s*$/.test(c.title)) out.push(w + 'a "· N" title');
      if (/^Untitled/.test(c.title)) out.push(w + 'untitled');
      if (c.rows !== 1) out.push(w + c.rows + ' action rows, not one');
      if (seen[c.k]) out.push(w + 'twice'); seen[c.k] = 1; });
    if (g.done && !g.after.some(c => c.k === g.done)) out.push(at + ': completing ' + g.done + ' removed it');
    /* no free-typed label (owner, 21 Dec): a Docket task has no activity, so no card carries a category pill, whatever its title says */
    g.before.forEach(c => { if (c.area.trim()) out.push(at + ': "' + c.title.slice(0, 40) + '" carries the category "' + c.area + '" with no activity to say it'); });
    /* one boundary, as headings */
    const H = g.heads, cards = H.seq.filter(s => 'card' in s), heads = H.seq.map((s, i) => [s, i]).filter(([s]) => 'head' in s);
    if (H.listPart) out.push('the Docket has screen code of its own (tickListPart_)');
    if (!cards.some(c => c.day === H.later)) out.push(at + ': no later row, so the boundary was not tried');
    const firstLater = H.seq.findIndex(s => s.card != null && s.day === H.later), lastToday = H.seq.map(s => s.card != null && s.day !== H.later && s.day !== H.none).lastIndexOf(true);
    if (firstLater !== -1 && lastToday > firstLater) out.push(at + ': a today row comes after a later row');
    /* NO HEADINGS (owner, 13 Dec): one flat list, overdue and today first, the undated last; no heading row */
    const nd = H.seq.findIndex(s => s.card != null && s.day === H.none);
    if (nd !== -1 && H.seq.some((s, i) => i > nd && s.card != null && s.day !== H.none)) out.push(at + ': a dated row comes after the undated');
    if (heads.length) out.push(at + ': a heading row is drawn: ' + JSON.stringify(heads.map(([s, i]) => [s.head, i])));
    if (cards.some(c => c.pill)) out.push(at + ': a card says its side of the boundary as a pill');
    if (H.step) out.push(at + ': the Finder offers the boundary as a step'); });
  return out;
}
/* LESSONS (owner, 13 Dec: a lesson is just a task, one occurrence path for every task): each lesson task drawn exactly once, at the
   occurrence in hand (today's first, else its next, else its last: js/learn.js tickDueAt_), its cancelled dates and its end read; the
   timed one's pills: one time, its start, and one length pill, never "Any time", never a range. */
const PILLS = { at: '18:30', length: '2 h' };
function lessonsOn(g, WANT, day) {
  const no = opened(g); if (no) return no;
  const { rows, cards } = g, out = [], seen = {};
  (cards || []).forEach(c => { const txt = c[c.length - 1], n = txt.split(PILLS.at).length - 1, any = require('../lib/words-file.js').of().words['dk-any-time'];
    if (txt.indexOf(any) !== -1) out.push('a timed lesson says "' + any + '": ' + txt.slice(0, 160));
    if (n !== 1) out.push('a timed lesson shows its time ' + n + ' times, not once: ' + txt.slice(0, 160));
    if (/\d\d:\d\d\s*\u2013/.test(txt)) out.push('a timed lesson shows a time range, not its start: ' + txt.slice(0, 160));
    if (txt.indexOf(PILLS.length) === -1) out.push('a timed lesson has no length pill "' + PILLS.length + '": ' + txt.slice(0, 160)); });
  if (!(cards || []).length) out.push('no card of the timed lesson L11 to read its pills from');
  rows.forEach(r => { const id = (/:(?:shared-)?(L\d+)/.exec(r) || [])[1]; if (id) { const m = +((/ at (\d+)$/.exec(r) || [])[1]); (seen[id] = seen[id] || []).push(m ? new Date(m * 6e4).toISOString().slice(0, 16) : ''); } }); /* a card's data-at: its minute (tickDueAt_) */
  Object.keys(WANT).forEach(id => { const g = seen[id] || [];
    if (!g.length) out.push(id + ' is not on the Docket'); else if (g.length > 1) out.push(id + ' drawn ' + g.length + ' times');
    else if (WANT[id] && g[0].slice(0, 16) !== WANT[id]) out.push(id + ' drawn at ' + g[0] + ', not ' + WANT[id]); });
  return out.length ? out.map(x => day + ': ' + x).concat([day + ' rows: ' + JSON.stringify(rows).slice(0, 600)]) : out;
}
const WANT_MON = {"L1": "2026-12-09T18:00", "L2": "2026-12-08T18:30", "L3": "2026-12-07T18:30", "L4": "2026-12-12T09:00", "L5": "2026-12-09T18:30", "L6": "2026-12-04T09:30", "L7": "2026-12-07T13:15", "L8": "2026-12-08T13:15", "L9": "2027-01-04T10:00", "L10": "2026-12-07T09:00", "L11": "2026-12-07T18:30"}, WANT = WANT_MON; /* the same on both days: today's first or the next (the Sunday's next is the Monday's today) */
/* the run on both days; a planted break on the Monday */
function lessons(plant) {
  if (plant) return lessonsOn(seen(plant)[0], WANT_MON, 'Monday');
  const all = seen('lessons'); return lessonsOn(all[0], WANT_MON, 'Monday').concat(lessonsOn(all[1], WANT, 'Sunday'));
}
/* ROW: the one bottom row, in kinds.json and the css, and on every card of the first run */
const WANT_ROW = ['read-aloud', 'draw', 'sign-out', 'change-pin', 'siri-address', 'upload', 'speak', 'eink', 'share-with', 'delete', 'send']; /* × Delete on one's own (owner.json Symbols) */ /* the e-ink setup an action tag (owner, 25 Dec); no Order tag on any card and no Print tag (owner, 26 Dec: ordered from a shop order task); one Send last (owner, 26 Dec) */
function row(read, plant) {
  const out = [], K = JSON.parse(require('../lib/kinds-text.js').text(read));
  const words = ((K.actions || {}).value || []).map(a => a.word);
  if (JSON.stringify(words) !== JSON.stringify(WANT_ROW)) out.push('kinds.json actions are not the one row ' + JSON.stringify(WANT_ROW) + ': ' + JSON.stringify(words));
  Object.keys(K.kinds || {}).forEach(k => { if ((K.kinds[k].actions || []).some(a => a && a.route)) out.push('kind ' + k + ' keeps card actions of its own'); });
  /* ONE PILL (owner, 10 Dec, replacing the small row of 7 Dec): a card's row takes the one pill rule; tools/checks/sign-pill.js. */
  /* a card's action row carries the data-toggles mark: counted on the page (`rows`: p.chips[data-toggles], one per card; without the mark there is no row, a fault) */
  const g = seen(plant)[0], no = opened(g); if (no) return out.concat(no);
  const cards = g.tools;
  if (!cards.length) out.push('no card on the Docket');
  const taps = WANT_ROW.map(w => 'card-tool:' + { 'sign-out': 'signout', 'change-pin': 'pin', 'siri-address': 'address', delete: 'delete', reply: 'reply', submit: 'submit', calculator: 'calc', 'read-aloud': 'read', 'share-with': 'share', send: 'send', draw: 'draw', ruler: 'ruler', upload: 'upload', speak: 'speak', print: 'print', eink: 'eink', order: 'order' }[w]);
  cards.forEach(C => { const c = C.does, want0 = taps.filter(w => w !== 'card-tool:speak' /* Speakable: only where the browser can listen; this page cannot */ && (w !== 'card-tool:upload' || C.own) /* Uploadable: on one's own task, adding files being on (settings.json taskCreate, owner 26 Dec; tools/checks/task-files.js) */ && (w !== 'card-tool:delete' || C.own) && (w !== 'card-tool:reply' || C.own) && (w !== 'card-tool:submit' || C.ask) && (w !== 'card-tool:draw' || C.q) /* Draw where there is something to draw on (tools/checks/draw-where.js); ◁ Read aloud on every card, plain tasks included (owner.json Symbols, settled 26 Dec) */ && w !== 'card-tool:print' && w !== 'card-tool:eink' && w !== 'card-tool:order' && (w !== 'card-tool:share' || c.indexOf('card-tool:share') !== -1) /* Share with: only where it holds something (learn.js shareWith_) */ /* Order: a thing to buy (tools/checks/shop.js); */ /* Print: a selection holding papers; E-ink: the site's holder (tools/checks/print-tags.js) */ && w !== 'card-tool:signout' && w !== 'card-tool:pin' && w !== 'card-tool:address' /* Sign out, Change PIN, Private address for Siri: one's own People card only, never a Docket card */), tools = c.filter(d => /^card-tool:/.test(d) && d !== 'card-tool:tries' /* the mark's own tap (owner, 13 Dec tag rule) */), other = c.filter(d => !/^(link|card-tool:)/.test(d)); /* a plain value is a description, never tapped (owner, 13 Dec) */ /* no tick ring (owner, 7 Dec): a task is answered in its answer pill */
    const want = want0; /* EVERY TOOL AN ORDINARY TAG (owner, 13 Dec card v4): no more tag */
    if (JSON.stringify(tools) !== JSON.stringify(want)) out.push('a card\'s bottom row is not the one list: ' + JSON.stringify(tools) + ' want ' + JSON.stringify(want));
    if (other.length) out.push('a card shows an action outside the one row: ' + JSON.stringify(other)); });
  return [...new Set(out)].slice(0, 6);
}
const AREA = { owner: (read, p) => owner(read, p), lessons: (read, p) => lessons(p), row: (read, p) => row(read, p) };
module.exports = {
  fail: "the Docket breaks an invariant: a card, an area, its one boundary, a lesson's occurrence, or the one bottom row",
  pass: "the Docket at every seed: every card a body, one row, no duplicate, kept when done; no label pill; today first, the undated last, no heading row; each lesson task once, at its occurrence in hand; every card's row Submit, Calculator, Read aloud, Share, Draw, Ruler (Delete and Reply on one's own), nothing else",
  /* the run: all three; a break: the one its plant is for */
  run: (read, tr, b) => (b ? AREA[b.area](read, b.p) : [].concat(owner(read), lessons(), row(read))),
  breaks: [{ what: 'a "· N" title', p: 'dotn' }, { what: 'two action rows', p: 'tworows' }, { what: 'a heading row drawn', p: 'head' }].map(b => Object.assign({ area: 'owner' }, b))
    .concat([{ what: 'a lesson\'s end not read (its dates after it drawn, not its last)', p: 'end' }, { what: 'a lesson task drawn twice', p: 'twice' }, { what: 'a timed lesson shown as a range', p: 'range' }].map(b => Object.assign({ area: 'lessons' }, b)))
    .concat([{ what: 'a Docket button back on the card', p: 'docket' }, { what: 'a tick ring back', p: 'tick' }].map(b => Object.assign({ area: 'row' }, b))),
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => { const { seed, now, plant, docket, lessons } = JSON.parse(s);
    page(seed, now, plant, docket, lessons).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }); });
} else if (require.main === module) { const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = module.exports.run(read); f.forEach(x => console.error('docket: ' + x));
  const missed = module.exports.breaks.filter(b => !module.exports.run(read, null, b).length); missed.forEach(b => console.error('docket: a planted break was not caught: ' + b.what));
  console.log('docket: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0); }
