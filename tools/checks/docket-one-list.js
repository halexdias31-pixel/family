/* @family. — tools/checks/docket-one-list.js THE DOCKET IS ONE LIST (owner, 6 Dec): on a made-up owner's Docket (tools/lib/site-browser.js,
   jsdom; every item below made up), every item is drawn exactly once by the one card (the next lesson too: no Next box beside it), under the
   the Docket order (owner's recorded decision: today's items, then 'Later', by the calendar day, earliest due first, then the undated under 'No date' in the Finder's order); a task ticked done stays drawn in its place, done, and a second tap takes it
   back; no To do / Done / All chips; every detail a pill, each once, no left slot. Planted: a done item hidden, and the next lesson drawn twice. because: should.once+word:time+persons */
'use strict';
const { spawnSync } = require('child_process');
/* ONE FIXED NOW (CI, 9 Dec: a run near midnight saw 'today' change between the made-up days and the page): Tuesday 8 Dec 2026, noon UTC,
   for the made-up days and the page's clock alike. */
const NOW = Date.UTC(2026, 11, 8, 12, 0);
const day = n => new Date(NOW + n * 864e5).toISOString().slice(0, 10);
const PAY = 'Pay the window cleaner', BDAY = 'Birthday of Pat Made-up', BOIL = 'Book the boiler check';
const TODO = () => ({ v: 1, lists: [{ name: 'Docket', tasks: [
  { id: 'a1', title: 'Water the plants', every: 1, when: day(-3) + 'T00:00' },
  { id: 'a2', title: PAY, when: day(0), time: '23:50' },
  { id: 'a3', title: 'Post the parcel', when: day(2), time: '10:00' },
  { id: 'a4', title: 'Mend the gate' },
  { id: 'a8', title: 'Sort the shed' },
  { id: 'a5', title: BDAY, when: '2001-' + day(0).slice(5) + 'T00:00', rrule: 'FREQ=YEARLY', ahead: 0 },
  { id: 'a6', title: BOIL, when: day(1), time: '09:00' },
  { id: 'a7', title: 'Opening prayer\nThe Trisagion Hymn\nHoly God, Holy Mighty, have mercy on us.\nThe Lord\'s Prayer\nOur Father, Who art in heaven, hallowed be Thy', every: 1, when: day(-3) + 'T00:00' }] }] });
const TITLES = ['Opening prayer', 'Water the plants', PAY, 'Post the parcel', 'Mend the gate', BDAY, BOIL, 'Maths', 'Sort the shed'];
const PLANTS = {
  score: t => t.replace("return { of: sayRaw_({ w: 'of-n', vars: { n } }),", "return { of: '',"),
  hide: t => t.replace("got.push({ x, t, i, m: tickDueAt_(x, now), done: learnDone_(x, t) >= 1 }); });", "if (learnDone_(x, t) >= 1) return; got.push({ x, t, i, m: tickDueAt_(x, now), done: false }); });"),
  undated: t => t.replace("const tickPart_ = (m, d0) => (m == null ? 2 :", "const tickPart_ = (m, d0) => (m == null ? 1 :"), /* the undated mixed into Later, no "No date" */
  qdue: t => t.replace("w.day != null && !tickRep_(x) ? [w.day] : []", "[]"), /* a question's due never read: it sits under No date */
  twice: t => t.replace("return got.filter(o => !gone(o))", "if (got.length) got.push(got[0]);\nreturn got.filter(o => !gone(o))"), /* the adapter (listRows_) gives one row twice */
};
async function page(plant, only) {
  const SB = require('../lib/site-browser.js');
  const lesson = () => { const at = day(1) + 'T18:00'; return [{ id: 'L-1', sharedId: 'L-1', when: [at], length: 60, end: day(1), people: ['P002', 'P-E1'], subject: 'Maths', title: 'Maths', made_by: 'P001' }]; }; /* a lesson is a shared task (owner, 13 Dec) */
  const answer = q => ((q.action === 'task' && q.what + ':' + q.door === 'docket:fetch') ? { success: true, todo: JSON.stringify(TODO()), shared: lesson() } : require('../lib/patterns.js').TICK_WORDS.test(q.action || '') ? { success: true } : null);
  const pg = await SB.open({ as: 'admin', at: '#type=Task&whose=Made%20by%20me', answer, js: plant ? PLANTS[plant] : undefined, timeout: 60000, now: NOW });
  await require('../lib/site-browser.js').settled(pg);
  const read = () => pg.evaluate(() => { const S = document.getElementById('s-stuff'); let lab = '';
    const rows = [...S.querySelectorAll('.day, .card')].map(n => { if (n.classList.contains('day')) { lab = n.textContent.trim(); return null; }
      return { lab, nt: !!n.querySelector('[data-sign="new"]'), at: n.dataset.at == null ? '' : n.dataset.at, text: n.textContent, done: ((n.querySelector('[data-f="got"]') || {}).textContent || '') === ((n.querySelector('[data-f="outOf"]') || {}).textContent || 'x').replace(/\D+/g, '') /* done is the mark (owner, 13 Dec: the tag is empty) */, k: n.dataset.k || '', pills: [...n.querySelectorAll('.item > :not(.name):not(.face-photo), .card > div > .pair > [data-f="got"], .card > div > .pair > [data-f="outOf"]') /* the mark, two tags in one pair after the words (card v4, mark-pair) */].map(p => p.textContent.trim().toLowerCase()), heads: [...n.querySelectorAll('.words > .head')].map(h => h.textContent.trim()), named: ((n.querySelector('.item > .name') || {}).textContent || '').trim(), slot: !!n.querySelector('.slot') }; }).filter(Boolean);
    return { rows, labels: [...S.querySelectorAll('.day')].map(n => n.textContent.trim()), chips: [...S.querySelectorAll('[data-do]')].map(b => b.textContent.trim()) }; });
  const first = await read();
  /* EVERYTHING IS A TASK: a question among the Docket's rows takes the one order by its own `due` (made-up questions) */
  const due = await pg.evaluate(d => listRows_(stuffTasksBuild_().concat([{ id: 'Q-none', kind: 'question', title: 'Q undated' }, { id: 'Q-due', kind: 'question', title: 'Q due', when: d }]))
    .filter(x => x._m !== undefined).map(x => ({ title: String(x.title || '').split('\n')[0], m: x._m, day: (tickDetail_(x) || {}).day || '' })), day(1));
  if (only) { await pg.close(); SB.closeAll && SB.closeAll(); return { first, due, only: true }; } /* a break that shows as drawn: no taps */
  const tapped = await pg.evaluate(() => { const b = [...document.querySelectorAll('#s-stuff .card .ans-box[data-task]')].find(b => /Pay the window cleaner/.test(b.closest('.card').textContent)); if (b) { b.value = ((b.closest('.card').querySelector('[data-f="got"]') || {}).textContent === (b.closest('.card').querySelector('[data-f="outOf"]') || { textContent: '' }).textContent.replace(/\D+/g, '')) ? '' : 'done'; /* the tag is empty; done is the mark (owner, 13 Dec) */ b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); } return !!b; });
  await require('../lib/site-browser.js').settled(pg);
  const done = await read();
  await pg.evaluate(() => { const b = [...document.querySelectorAll('#s-stuff .card .ans-box[data-task]')].find(b => /Pay the window cleaner/.test(b.closest('.card').textContent)); if (b) { b.value = ((b.closest('.card').querySelector('[data-f="got"]') || {}).textContent === (b.closest('.card').querySelector('[data-f="outOf"]') || { textContent: '' }).textContent.replace(/\D+/g, '')) ? '' : 'done'; /* the tag is empty; done is the mark (owner, 13 Dec) */ b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); } });
  await require('../lib/site-browser.js').settled(pg);
  const back = await read();
  await pg.close(); SB.closeAll && SB.closeAll();
  return { first, due, tapped, done, back };
}
function faults(plant) {
  const r = spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant && plant.js, only: !!(plant && plant.drawn) }), encoding: 'utf8', timeout: 170000 });
  let g; try { g = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  const out = [];
  [['as drawn', g.first], ['with one done', g.done], ['taken back', g.back]].filter(w => w[1]).forEach(([when, v]) => {
    /* THE NEW TASK CARD AT THE TOP OF YOUR TASKS (owner, 24 Dec), for anyone signed in; it is no task of the list, so the rules below skip it */
    const ni = v.rows.findIndex(x => x.nt); if (ni !== v.rows.length - 1) out.push(when + ': the New task card is not at the bottom of your tasks (at ' + ni + ' of ' + v.rows.length + ')'); /* owner, 26 Dec: as Google Tasks */ v.rows = v.rows.filter(x => !x.nt);
    TITLES.forEach(t => { const n = v.rows.filter(x => x.text.indexOf(t) !== -1).length; if (n !== 1) out.push(when + ': "' + t + '" is drawn ' + n + ' times'); });
    const ks = v.rows.map(x => x.k).filter(Boolean); if (new Set(ks).size !== ks.length) out.push(when + ': an item is drawn twice');
    /* ONE FLAT LIST (owner, 13 Dec: no headings): earliest due first, the undated last in the Finder's order; no heading row */
    if (v.labels.length) out.push(when + ': a heading row is drawn: ' + JSON.stringify(v.labels));
    const fu = v.rows.findIndex(x => x.at === ''); if (fu !== -1 && v.rows.slice(fu).some(x => x.at !== '')) out.push(when + ': a dated row comes after the undated');
    const nd = v.rows.filter(x => x.at === '').map(x => x.named); if (nd.join('|') !== ['Mend the gate', 'Sort the shed'].filter(t => nd.indexOf(t) !== -1).join('|')) out.push(when + ': the undated are not in the Finder order: ' + nd.join(', '));
    if (v.chips.some(c => /^(To do|Done|All)$/.test(c))) out.push(when + ': To do / Done / All chips are drawn');
    v.rows.forEach(x => { if (new Set(x.pills).size !== x.pills.length) out.push(when + ': a card says a fact twice: ' + JSON.stringify(x.pills)); if (x.slot) out.push(when + ': a card has a left slot'); });
    { const at = v.rows.filter(x => x.at !== '').map(x => +x.at); if (at.some((a, i) => i && a < at[i - 1])) out.push(when + ': the list is not in time order: ' + at.join(',')); } });
  /* EVERYTHING IS A TASK: a question with a due day sits among the dated by it, under Later; one without, under No date; no case of its own */
  const qd = (g.due || []).findIndex(x => x.title === 'Q due'), qn = (g.due || []).findIndex(x => x.title === 'Q undated'), ms = (g.due || []).map(x => x.m);
  if (qd === -1 || qn === -1) out.push('a question on the Docket is not one of its rows');
  else { if (g.due[qd].day !== 'Later' || g.due[qn].day !== 'No date') out.push('a question is not on the one order: due ' + g.due[qd].day + ', undated ' + g.due[qn].day);
    const dated = ms.filter(m => m != null); if (dated.some((m, i) => i && m < dated[i - 1]) || ms.findIndex(m => m == null) < ms.map(m => m != null).lastIndexOf(true) && ms.findIndex(m => m == null) !== -1) out.push('the Docket with a question is not earliest due first, undated last: ' + ms.join(',')); }
  /* ONE BODY: a prayer's words under its name, its headings kept; its name the heading, never a pill. */
  const pr = g.first.rows.find(x => x.text.indexOf('Opening prayer') !== -1);
  if (!pr || JSON.stringify(pr.heads) !== JSON.stringify(['The Trisagion Hymn', "The Lord's Prayer"])) out.push('a prayer is not drawn with its headings by the one body: ' + JSON.stringify(pr && pr.heads));
  g.first.rows.forEach(x => { if (x.named && x.pills.some(p => x.named.toLowerCase() === p)) out.push('a name drawn as a pill: ' + x.named); });
  const pos = v => v.rows.findIndex(x => x.text.indexOf(TITLES[2]) !== -1); /* Pay the window cleaner, due today */
  if (g.only) { if (g.first.rows.some(x => x.pills.indexOf('of 1') === -1)) out.push('a task does not say its total (of 1)'); }
  else if (!g.tapped) out.push('no circle to tick on "Pay the window cleaner" (due today)');
  else { const d = g.done.rows[pos(g.done)];
    if (!d || !d.done) out.push('a ticked item is not drawn as done in the list');
    else if (pos(g.done) !== pos(g.first)) out.push('a ticked item moved from its place');
    if (d && (d.pills.indexOf('of 1') === -1 || d.pills.indexOf('1') === -1)) out.push('a done task does not say its score (of 1, 1): ' + JSON.stringify(d.pills));
    if (g.first.rows.some(x => x.pills.indexOf('of 1') === -1)) out.push('a task does not say its total (of 1)');
    const b = g.back.rows[pos(g.back)]; if (!b || b.done) out.push('a second tap did not take the done back'); }
  return out;
}
module.exports = {
  fail: 'the Docket is not one list of every item once', pass: 'the Docket is one list in the Docket order (earliest due first, the undated last, no heading row): every item once, a done one in its place, no chips',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'no total said', js: 'score', drawn: true }, { what: 'a done item hidden', js: 'hide' }, { what: 'the undated in Later, no No date', js: 'undated', drawn: true }, { what: 'a question\'s due not read', js: 'qdue', drawn: true }, { what: 'the next lesson drawn twice', js: 'twice', drawn: true }], /* drawn: it shows as first drawn, so its page takes no taps */
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => (o => page(o.plant, o.only))(JSON.parse(s)).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('docket-one-list: ' + x));
  const caught = module.exports.breaks.every(b => faults(b).length > 0); if (!caught) console.error('docket-one-list: a planted break was not caught');
  console.log('docket-one-list: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
