/* @family. — tools/checks/docket.js THE DOCKET, ONE SET OF PAGES (7 Dec: docket-owner, docket-lessons and card-row merged onto one
   fixture, tools/fixtures/owner-docket.js, the owner's Docket and his lessons, so each page answers all three; every assertion and plant
   kept). A made-up child's page with the anonymised owner Docket (seeded random tasks of every schema field) and the owner's lesson shapes,
   its clock held on the Sunday or the Monday. The three, as they were:

   OWNER: THE OWNER'S DOCKET, ONE PAGE PER SEED (owner, 7 Dec: overlapping Docket checks merged, every assertion and
   plant kept; was docket-props, area-facet and list-heads, which opened the same page fourteen times). On a made-up child's page with the
   anonymised owner Docket (tools/fixtures/owner-docket.js) and seeded random tasks of every schema field, at several seeds:
   - THE DOCKET HOLDS FOR EVERY TASK (refactor 3b): each card a non-empty body or pills, no "· N" in its title, never "Untitled", exactly the
     one action row; no two cards alike (one key each); completing one (Submit) never removes it.
   - CATEGORY PREFIXES ARE A FACET (refactor 3e): "Car: …", "Tool: …", "Money: …", "Home: …", "Site: …" each carry the area pill (dkArea) of
     their prefix, read from the title (js/shared-time.js taskArea_), and no other card carries one.
   - A FACET THAT ORDERS A LIST HEADS IT (3i, #1687's one boundary): today's rows first, unheaded, then one "Later" heading right before the
     first later row; never a card pill, never a step; no Docket-only screen code (tickListPart_).
   Planted: a "· N" title, a second action row, no area read, the heading never drawn, the heading as a pill (in js/shell.js cardSplit_).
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
const PLANTS = {
  /* owner */
  dotn: t => t.replace("if (r && r.row) return String(r.row.name);", "if (r && r.row) return String(r.row.name) + ' · 4';"),
  tworows: t => t.replace("actsPart_(x)]", "actsPart_(x), actsPart_(x)]"),
  noarea: t => t.replace("const m = /^\\s*([A-Z][A-Za-z]{1,15}):\\s+\\S/.exec(", "const m = null && /x/.exec("),
  quiet: t => t.replace("return v && v !== w && quiet.indexOf(v) === -1 ? pill_('day',", "return false && v && v !== w && quiet.indexOf(v) === -1 ? pill_('day',"),
  /* lessons */
  anytime: t => t.replace('const tm = tickTimeOf_(x),', "const tm = String(x.time || String(x.start || '').slice(11, 16)),"),
  range: t => t.replace('when: [day, at].filter(Boolean)', "when: [day, at ? at + '\\u2013' + at : ''].filter(Boolean)"),
  first: t => t.replace('today = over ? [] : from(lo, hi);', 'today = over ? [] : from(lo, hi).slice(0, 1);'),
  unbounded: t => t.replace('.sort((p, q) => p - q).find(keep);', '.filter(keep).sort((p, q) => p - q)[0];'),
  both: t => t.replace('(listed.length ? listed.filter(m => m >= a && m < z) : xw.start != null ? tickOccur_(x, a, z) : [])', '(listed.filter(m => m >= a && m < z).concat(xw.start != null ? tickOccur_(x, a, z) : []))').replace('if (listed.length) next = ', 'if (false) next = '),
  end: t => t.replace('const tickEnd_ = i => { const v', 'const tickEnd_ = i => { if (tickLesson_(i)) return null; const v') /* the one end (tickEnd_) not read for lessons */,
  /* row */
  anydel: t => t.replace('const ownItem_ = x => !!(USER && x && ', 'const ownItem_ = x => true || !!(USER && x && '), tappable: t => t.replace("pill_('said', { data: { f: a.f }, html: esc(a.say) })", "pill_('choice', { do: 'filter', data: { f: a.f, v: a.v }, html: esc(a.say) })"), nosubmit: t => t.replace("(t.tap !== 'submit' || itemAct_(x) !== 'read')", "(t.tap !== 'submit')"), tick: t => t.replace("return row + (ownCardOf_(x) && SIGN.step === 'change' ? pinPart_() : '') + (on ? cardToolPart_(x, k, on) : '');", "return row + pill_('choice', { do: 'tick', data: { k }, text: 'o' }) + (on ? cardToolPart_(x, k, on) : '');"), docket: t => t.replace("return row + (ownCardOf_(x) && SIGN.step === 'change' ? pinPart_() : '') + (on ? cardToolPart_(x, k, on) : '');", "return row + pill_('choice', { do: 'dk-item', data: { k }, text: 'Docket' }) + (on ? cardToolPart_(x, k, on) : '');") };
async function page(seed, now, plant, docket, lessons) {
  const SB = require('../lib/site-browser.js');
  const cell = F.CELL(); cell.lists[0].items = cell.lists[0].items.concat(F.random(seed, 20));
  const answer = q => ((q.action === 'item' && q.item + ':' + q.door === 'docket:fetch') && docket ? { success: true, todo: JSON.stringify(cell), pools: F.POOLS } : (q.action === 'item' && q.item + ':' + q.door === 'lesson:fetch') && lessons ? { success: true, lessons: F.LESSONS() } : null);
  /* every page counts its per-date work (lessons: bounded before per-date work) */
  const count = t => t.replace(', keep = m => !ex.has(m)', ', keep = m => (window.__perDate = (window.__perDate || 0) + 1) && !ex.has(m)');
  const js = t => count(plant ? PLANTS[plant](t) : t);
  const pg = await SB.open({ as: 'child', at: '#kindLabel=Docket', answer, js, now, ready: () => !!document.querySelector('#s-stuff article.card'), timeout: 90000 });
  await SB.settled(pg);
  /* lessons: each lesson row, the per-date work, and the timed lesson's pills */
  const rows = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff article[data-k]')].map(e => e.getAttribute('data-k')).filter(k => /^habit:[a-z]+:L\d+@/.test(k)));
  const perDate = await pg.evaluate(() => window.__perDate || 0);
  const lcards = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff article[data-k]')].filter(e => /:L11@/.test(e.getAttribute('data-k'))).map(e => [...e.querySelectorAll('.pill, [class*=pill]')].map(p => p.textContent.trim()).filter(Boolean).concat([e.textContent.replace(/\s+/g, ' ')])));
  /* row: what each card lets one tap */
  /* the items built once, each card's found by its key (was built again per card) */
  const tools = await pg.evaluate(() => { const byK = new Map(); stuffItemsBuild_().forEach(y => { const k = pickKey_(y); if (!byK.has(k)) byK.set(k, y); }); return [...document.querySelectorAll('#s-stuff .card')].map(c => { const k = (c.querySelector('[data-do="card-tool"]') || { dataset: {} }).dataset.k, x = byK.get(k) || {};
    return { own: x.kind === 'docket' && !x.learners && !x.agreement, ask: !!c.querySelector('.ans-box'), does: [...c.querySelectorAll('[data-do]')].filter(b => b !== c).map(b => b.dataset.do + (b.dataset.t ? ':' + b.dataset.t : '')) }; }); });
  const read = () => pg.evaluate(() => [...document.querySelectorAll('#s-stuff article.card')].map(c => ({ k: c.getAttribute('data-k'),
    title: ([...c.querySelectorAll(':scope > div > p')].find(p => !p.classList.contains('item') && !p.classList.contains('chips')) || {}).textContent || '',
    pills: c.querySelectorAll('p.item .pill').length, rows: c.querySelectorAll('p.chips[data-toggles]').length, text: c.textContent,
    area: (c.querySelector('[data-f="dkArea"]') || {}).textContent || '', said: [...c.querySelectorAll('p.item .pill:not([data-f="dkArea"])')].map(p => p.textContent.trim().toLowerCase()) })));
  /* the one boundary, read off the screen in order: each card's side (dkDay, by its row) and each heading */
  const heads = await pg.evaluate(() => {
    const later = sayRaw_({ w: 'dk-later' }), none = sayRaw_({ w: 'dk-no-date' }), rows = listRows_(stuffItemsBuild_()).filter(x => x._t), F = facetDef_('dkDay'), byK = new Map(rows.map(x => [x._t, x]));
    const seq = [...document.querySelectorAll('#s-stuff > *, #s-stuff .day, #s-stuff article.card')].filter((e, i, a) => a.indexOf(e) === i)
      .map(e => (e.matches('article.card') ? { card: e.dataset.k || '', day: byK.has(e.dataset.k) ? (facetOwn_(F, byK.get(e.dataset.k))[0] || '') : '', pill: !!e.querySelector('[data-f="dkDay"]') }
        : /\bday\b/.test(e.className) ? { head: e.textContent.trim() } : null)).filter(Boolean);
    return { later, none, seq, step: nextFacets(rows).some(g => g.some(c => c.facet.field === 'dkDay')), listPart: typeof tickListPart_ === 'function' }; });
  const before = await read(), first = before.find(c => c.rows) || {};
  await pg.evaluate(k => { const c = [...document.querySelectorAll('#s-stuff article.card')].find(x => x.getAttribute('data-k') === k);
    const b = c && c.querySelector('[data-t="submit"]'); if (b) b.click(); }, first.k);
  await SB.settled(pg);
  const after = await read();
  await pg.close(); SB.closeAll && SB.closeAll();
  return { seed, before, after, done: first.k || '', heads, rows, perDate, cards: lcards, tools };
}
/* the pages: every run unplanted, with the Docket and the lessons; each plant on the first run (the Monday) with only the part its break
   reads (the 20,000-date lesson costs a page seconds that the Docket's breaks never read, and the Docket the lessons' breaks) */
const INPUTS_ = () => { const area = p => module.exports.breaks.find(b => b.p === p).area;
  return RUNS.map(r => Object.assign({ plant: '', docket: true, lessons: true }, r)).concat(Object.keys(PLANTS).map(plant => Object.assign({ plant, docket: area(plant) !== 'lessons', lessons: area(plant) === 'lessons' }, RUNS[0]))); };
let INPUTS = null;
const seen = plant => { INPUTS = INPUTS || INPUTS_(); const all = require('../lib/site-browser.js').pages(__filename, INPUTS, 2); return plant ? [all[INPUTS.findIndex(i => i.plant === plant)]] : all.slice(0, RUNS.length); };
const opened = g => (!g || g.error ? ['the page did not open: ' + ((g && g.error) || '')] : null);
/* OWNER: on each run */
function owner(read, plant) {
  const out = [];
  /* the heading is never a card pill: a line of cardSplit_ (js/shell.js), read as written */
  let sh = read('js/shell.js'); if (plant === 'pill') sh = sh.replace('open.has(f.field) && !f.heading', 'open.has(f.field)');
  if (!/const cardSplit_ = [\s\S]{0,900}?open\.has\(f\.field\) && !f\.heading/.test(sh)) out.push('a card may say its side of the boundary as a pill (js/shell.js cardSplit_)');
  if (plant === 'pill') return out;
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
    /* category prefixes are a facet */
    const areas = {};
    /* a card never says one word twice (shell.js cardAtoms_): an area another pill already says ("Home: …" at the place home) is said once, there */
    g.before.forEach(c => { const m = /^\s*([A-Z][A-Za-z]+):\s/.exec(c.title), want = m && !c.said.some(s => s.split(/\W+/).indexOf(m[1].toLowerCase()) !== -1) ? m[1] : ''; if (m) areas[m[1]] = 1;
      if (c.area.trim() !== want) out.push(at + ': "' + c.title.slice(0, 40) + '" has area "' + c.area + '", not "' + want + '"'); });
    ['Car', 'Tool', 'Money', 'Home', 'Site'].forEach(a => { if (!areas[a]) out.push(at + ': no card of the area ' + a); });
    /* one boundary, as headings */
    const H = g.heads, cards = H.seq.filter(s => 'card' in s), heads = H.seq.map((s, i) => [s, i]).filter(([s]) => 'head' in s);
    if (H.listPart) out.push('the Docket has screen code of its own (tickListPart_)');
    if (!cards.some(c => c.day === H.later)) out.push(at + ': no later row, so the boundary was not tried');
    const firstLater = H.seq.findIndex(s => s.card != null && s.day === H.later), lastToday = H.seq.map(s => s.card != null && s.day !== H.later && s.day !== H.none).lastIndexOf(true);
    if (firstLater !== -1 && lastToday > firstLater) out.push(at + ': a today row comes after a later row');
    const lh = heads.filter(([h]) => h.head !== H.none), nd = H.seq.findIndex(s => s.card != null && s.day === H.none);
    if (nd !== -1 && !heads.some(([h, i]) => h.head === H.none && i === nd - 1)) out.push(at + ': the undated rows are not under one "' + H.none + '" heading');
    if (nd !== -1 && H.seq.some((s, i) => i > nd && s.card != null && s.day !== H.none)) out.push(at + ': a dated row comes after the undated');
    if (firstLater !== -1 && !(lh.length === 1 && lh[0][1] === firstLater - 1 && lh[0][0].head === H.later)) out.push(at + ': the one boundary is not one "' + H.later + '" heading right before the first later row: ' + JSON.stringify(heads.map(([s, i]) => [s.head, i])));
    if (cards.some(c => c.pill)) out.push(at + ': a card says its side of the boundary as a pill');
    if (H.step) out.push(at + ': the Finder offers the boundary as a step'); });
  return out;
}
/* LESSONS: the expected rows on the Sunday and on the Monday */
const PILLS = { at: '18:30', length: '2 h' };
const PER_DATE_MAX = 50;
const WANT = {"L1": ["2026-12-09T18:00"], "L2": ["2026-12-08T18:30"], "L3": ["2026-12-07T18:30"], "L4": ["2026-12-12T09:00"], "L5": ["2026-12-09T18:30"], "L6": ["2026-12-04T09:30"], "L7": ["2026-12-07T13:15"], "L8": ["2026-12-08T13:15"], "L9": ["2027-01-04T10:00"]};
WANT.L10 = ["2026-12-07T09:00"];
WANT.L11 = ["2026-12-07T18:30"];
const WANT_MON = {"L1": ["2026-12-09T18:00"], "L2": ["2026-12-08T18:30"], "L3": ["2026-12-07T18:30", "2026-12-14T18:30"], "L4": ["2026-12-12T09:00"], "L5": ["2026-12-09T18:30"], "L6": ["2026-12-04T09:30"], "L7": ["2026-12-07T13:15", "2026-12-09T13:15"], "L8": ["2026-12-08T13:15"], "L9": ["2027-01-04T10:00"], "L10": ["2026-12-07T09:00", "2026-12-07T15:00", "2026-12-14T09:00"], "L11": ["2026-12-07T18:30", "2026-12-14T18:30"]};
function lessonsOn(g, WANT, day) {
  const no = opened(g); if (no) return no;
  const { rows, perDate, cards } = g;
  const out = perDate > PER_DATE_MAX ? ['per-date work on ' + perDate + ' lesson dates (at most ' + PER_DATE_MAX + '): expansion is not bounded to today and the next before per-date work'] : [], seen = {}, want = [].concat(...Object.keys(WANT).map(id => WANT[id].map(at => id + '@' + at)));
  (cards || []).forEach(c => { const txt = c[c.length - 1], n = txt.split(PILLS.at).length - 1, any = require('../../data/settings/words.json').words['dk-any-time'];
    if (txt.indexOf(any) !== -1) out.push('a timed lesson says "' + any + '": ' + txt.slice(0, 160));
    if (n !== 1) out.push('a timed lesson shows its time ' + n + ' times, not once: ' + txt.slice(0, 160));
    if (/\d\d:\d\d\s*\u2013/.test(txt)) out.push('a timed lesson shows a time range, not its start: ' + txt.slice(0, 160));
    if (txt.indexOf(PILLS.length) === -1) out.push('a timed lesson has no length pill "' + PILLS.length + '": ' + txt.slice(0, 160)); });
  if (!(cards || []).length) out.push('no card of the timed lesson L11 to read its pills from');
  const got = rows.map(k => { const m = /:(L\d+)@(.*)$/.exec(k); return m ? m[1] + '@' + m[2] : k; });
  got.forEach(k => { seen[k] = (seen[k] || 0) + 1; });
  Object.keys(seen).filter(k => seen[k] > 1).forEach(k => out.push(k + ' drawn ' + seen[k] + ' times'));
  want.filter(k => !seen[k]).forEach(k => out.push(k + ' is not on the Docket'));
  Object.keys(seen).filter(k => want.indexOf(k) === -1).forEach(k => out.push(k + ' is on the Docket but is neither of today nor the next'));
  return out.length ? out.map(x => day + ': ' + x).concat([day + ' rows: ' + JSON.stringify(rows).slice(0, 400)]) : out;
}
/* the run on both days; a planted break on the Monday, where every one shows (several today, its next, its end, its pills) */
function lessons(plant) {
  if (plant) return lessonsOn(seen(plant)[0], WANT_MON, 'Monday');
  const all = seen(null); return lessonsOn(all[1], WANT, 'Sunday').concat(lessonsOn(all[0], WANT_MON, 'Monday'));
}
/* ROW: the one bottom row, in kinds.json and the css, and on every card of the first run */
const WANT_ROW = ['submit', 'calculator', 'read-aloud', 'share', 'draw', 'ruler', 'delete', 'reply', 'sign-out', 'change-pin'];
function row(read, plant) {
  const out = [], K = JSON.parse(read('data/settings/kinds.json'));
  const words = ((K.actions || {}).value || []).map(a => a.word);
  if (JSON.stringify(words) !== JSON.stringify(WANT_ROW)) out.push('kinds.json actions are not the one row ' + JSON.stringify(WANT_ROW) + ': ' + JSON.stringify(words));
  Object.keys(K.kinds || {}).forEach(k => { if ((K.kinds[k].actions || []).some(a => a && a.route)) out.push('kind ' + k + ' keeps card actions of its own'); });
  /* THE ROW IS SMALL ON EVERY CARD (owner, 7 Dec: a card with no answer kept the old big buttons): the one small-size rule (css/030-card.css)
     takes the row by its own mark, the data-toggles every card's row has (js/view.js actsPart_), never by sitting after an answer. */
  let css = read('css/030-card.css'); if (plant === 'big') css = css.replace('.card [data-toggles] > button {', '.card .ans + .chips > button {');
  const small = (/^([^{\n]*\.ans-box[^{]*)\{[^}]*font-size: var\(--fs-small\)/m.exec(css) || [])[1] || '';
  if (!/\.card \[data-toggles\] > button/.test(small) || /\.ans \+/.test(small)) out.push('the one small size does not take every card\'s row by its own mark (css/030-card.css): ' + small.trim());
  if (!/pill_\('row', \{ data: \{ toggles: true \}/.test(read('js/view.js'))) out.push('a card\'s row (js/view.js actsPart_) carries no data-toggles mark');
  const g = plant === 'big' ? seen(null)[0] : seen(plant)[0], no = opened(g); if (no) return out.concat(no);
  const cards = g.tools;
  if (!cards.length) out.push('no card on the Docket');
  const taps = WANT_ROW.map(w => 'card-tool:' + { 'sign-out': 'signout', 'change-pin': 'pin', delete: 'delete', reply: 'reply', submit: 'submit', calculator: 'calc', 'read-aloud': 'read', share: 'share', draw: 'draw', ruler: 'ruler' }[w]);
  cards.forEach(C => { const c = C.does, want = taps.filter(w => (w !== 'card-tool:delete' || C.own) && (w !== 'card-tool:reply' || C.own) && (w !== 'card-tool:submit' || C.ask) && w !== 'card-tool:signout' && w !== 'card-tool:pin' /* Sign out, Change PIN: one's own People card only, never a Docket card */), tools = c.filter(d => /^card-tool:/.test(d)), other = c.filter(d => !/^(link|card-tool:)/.test(d)); /* no filter: a card pill is never tapped (owner, 7 Dec) */ /* no tick ring (owner, 7 Dec): a task is answered in its answer pill */
    if (JSON.stringify(tools) !== JSON.stringify(want)) out.push('a card\'s bottom row is not the one list: ' + JSON.stringify(tools));
    if (other.length) out.push('a card shows an action outside the one row: ' + JSON.stringify(other)); });
  return [...new Set(out)].slice(0, 6);
}
const AREA = { owner: (read, p) => owner(read, p), lessons: (read, p) => lessons(p), row: (read, p) => row(read, p) };
module.exports = {
  fail: "the Docket breaks an invariant: a card, an area, its one boundary, a lesson's occurrence, or the one bottom row",
  pass: "the Docket at every seed: every card a body, one row, no duplicate, kept when done; each prefix its area; today, then one Later heading; each lesson's occurrences today and its next, none twice; every card's row Submit, Calculator, Read aloud, Share, Draw, Ruler (Delete and Reply on one's own), nothing else",
  /* the run: all three; a break: the one its plant is for */
  run: (read, tr, b) => (b ? AREA[b.area](read, b.p) : [].concat(owner(read), lessons(), row(read))),
  breaks: [{ what: 'a "· N" title', p: 'dotn' }, { what: 'two action rows', p: 'tworows' }, { what: 'no area read', p: 'noarea' }, { what: 'the heading never drawn', p: 'quiet' }, { what: 'the heading as a card pill', p: 'pill' }].map(b => Object.assign({ area: 'owner' }, b))
    .concat([{ what: 'a lesson\'s rule drawn beside its booked dates', p: 'both' }, { what: 'a lesson\'s end not read (its dates after it drawn, not its last)', p: 'end' }, { what: 'lesson dates not bounded to the week before per-date work', p: 'unbounded' }, { what: 'only the first of several lessons today drawn', p: 'first' }, { what: 'a timed lesson said Any time', p: 'anytime' }, { what: 'a timed lesson shown as a range', p: 'range' }].map(b => Object.assign({ area: 'lessons' }, b)))
    .concat([{ what: 'the small row only after an answer', p: 'big' }, { what: 'Delete on an item not one\'s own', p: 'anydel' }, { what: 'a card pill tappable again', p: 'tappable' }, { what: 'no Submit pill on a card that asks', p: 'nosubmit' }, { what: 'a Docket button back on the card', p: 'docket' }, { what: 'a tick ring back', p: 'tick' }].map(b => Object.assign({ area: 'row' }, b))),
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => { const { seed, now, plant, docket, lessons } = JSON.parse(s);
    page(seed, now, plant, docket, lessons).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }); });
} else if (require.main === module) { const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = module.exports.run(read); f.forEach(x => console.error('docket: ' + x));
  const missed = module.exports.breaks.filter(b => !module.exports.run(read, null, b).length); missed.forEach(b => console.error('docket: a planted break was not caught: ' + b.what));
  console.log('docket: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0); }
