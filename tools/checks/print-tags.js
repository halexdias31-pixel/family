/* @family. — tools/checks/print-tags.js PRINT AND E-INK ARE ACTION TAGS, AS SHAREABLE IS (owner, 25 Dec: no tool cards of their own; replaces
   print-first.js). On made-up pages (tools/lib/site-browser.js), each card's one row (js/view.js actsPart_) drawn for made-up papers' questions
   in view: signed in as a child, every card of a selection holding papers has Print, a card of none does not, and signed out no card has it;
   Print opened says the selection's pages and "+ <task>" for one's own printed-copy task, never "Order printed" (owner, 26 Dec: a bundle is
   ordered by making a task); taken into that task, the task's Order printed asks for the whole selection as one bundle (the request, with the
   task, caught before any backend). E-ink: on any card for the site's holder, opened "Show on e-ink"; never for a child. No task under Task › Tool is print and post or
   the e-ink. Planted: Print offered where there are no papers; E-ink offered to anyone; Print opening to nothing; Order printed back on the Finder card. because: should.once+owner */
'use strict';
const PLANTS = {
  anywhere: t => t.replace('return !!(USER && x && x.paper_id != null && printSel_().length);', 'return !!x;'),
  anyone: t => t.replace("function einkable_(x) { return !!(USER && x && may_('site')); }", 'function einkable_(x) { return !!x; }'),
  blank: t => t.replace("text: ['+ ', t.title || ''] })));", "text: '' })));"),
  finder: t => t.replace("text: ['+ ', t.title || ''] })));", "text: ['+ ', t.title || ''] })), pill_('choice', { do: 'task-print', data: { op: 'ask' }, text: { w: 'print-ask' } }));"),
};
async function page(o) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: o.as, user: o.as === 'admin' ? Object.assign({}, SB.USERS.admin, { site: true }) /* the site's holder */ : undefined, at: '#type=Task', js: PLANTS[o.plant], ready: () => !!document.querySelector('#s-stuff') && typeof actsPart_ === 'function' && typeof printPostPad_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => {
    const q = (p, n) => ({ kind: 'question', activity: 'question', paper_id: p, row_id: p + '-' + n, id: p + '-' + n, question: String(n), marks: 2, name: 'Made-up paper ' + p, html: '<p>Area ' + n + ' cm<sup>2</sup></p>' });
    const papers = [q('PA', 1), q('PA', 2)], plain = { kind: 'task', id: 'T-MADE', title: 'Made-up task' }, tags = x => [...new DOMParser().parseFromString(actsPart_(x), 'text/html').querySelectorAll('[data-do="card-tool"]')].map(b => b.dataset.t);
    STUFF.sel = papers; const onPaper = tags(papers[1]);
    STUFF.sel = [plain]; const onPlain = tags(plain);
    const mine = { kind: 'task', activity: 'print', id: 'T-PRINT', task_id: 'T-PRINT', title: 'Made-up bundle' }, was = window.stuffTasksBuild_; window.stuffTasksBuild_ = () => [mine];
    STUFF.sel = papers; CARD_TOOL_[pickKey_(papers[0])] = 'print'; const opened = actsPart_(papers[0]); CARD_TOOL_[pickKey_(papers[0])] = '';
    if (USER) printTap_({ dataset: { op: 'take', t: 'T-PRINT' } }); /* the Finder's selection put into the task */
    const task = USER ? printTask_(mine) : ''; window.stuffTasksBuild_ = was;
    CARD_TOOL_[pickKey_(plain)] = 'eink'; const einkOpen = actsPart_(plain); CARD_TOOL_[pickKey_(plain)] = '';
    /* the ask, caught before the backend: nothing leaves the page */
    const sent = []; window.api = b => { sent.push(b); return Promise.resolve({ said: 'caught' }); };
    if (USER) printAskTap_({ dataset: { op: 'ask', t: 'T-PRINT' } });
    const tools = stuffTasksBuild_().filter(x => /^(print-post|eink)$/.test(String(x.id || ''))).map(x => x.id);
    return { user: !!USER, onPaper, onPlain, opened, einkOpen, task, sent: sent.map(b => ({ action: b.action, mode: b.mode, op: b.op, task: b.task, n: (b.papers || []).length, rows: ((b.papers || [])[0] || {}).rows ? b.papers[0].rows.length : 0 })), tools, ask: sayRaw_({ w: 'print-ask' }), show: sayRaw_({ w: 'eink-show' }) };
  });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const AS = ['child', 'none', 'admin'], PAGE_PLANTS = ['', 'anywhere', 'anyone', 'blank', 'finder'];
function faults(read, plant) {
  const SB = require('../lib/site-browser.js'), jobs = [].concat(...PAGE_PLANTS.map(p => AS.map(as => ({ plant: p, as })))), got = SB.pages(__filename, jobs);
  const g = as => got[jobs.findIndex(j => j.plant === (plant || '') && j.as === as)], out = [];
  for (const as of AS) { const r = g(as); if (!r || r.error) return ['the page did not open as ' + as + ': ' + ((r && r.error) || '')]; }
  const kid = g('child'), none = g('none'), adm = g('admin');
  if (kid.onPaper.indexOf('print') === -1) out.push('a card of a selection holding papers has no Print tag for a child signed in: ' + kid.onPaper.join());
  if (kid.onPlain.indexOf('print') !== -1) out.push('a card of a selection with no papers has a Print tag');
  if (none.onPaper.indexOf('print') !== -1) out.push('signed out, a paper card has a Print tag');
  if (kid.opened.indexOf('Made-up bundle') === -1) out.push('Print opened does not offer "+ " one\'s own printed-copy task');
  if (kid.opened.indexOf(kid.ask) !== -1) out.push('Print opened on a Finder card still offers "' + kid.ask + '" (a bundle is ordered from its task)');
  if (kid.task.indexOf(kid.ask) === -1 || kid.task.indexOf('Made-up paper PA') === -1) out.push('the printed-copy task does not hold the papers taken and offer "' + kid.ask + '"');
  if (kid.sent.length !== 1 || kid.sent[0].mode !== 'print' || kid.sent[0].op !== 'ask' || kid.sent[0].task !== 'T-PRINT' || kid.sent[0].n !== 1 || kid.sent[0].rows !== 2) out.push('Print\'s ask does not send the whole selection as one bundle: ' + JSON.stringify(kid.sent));
  if (adm.onPlain.indexOf('eink') === -1 || adm.einkOpen.indexOf(adm.show) === -1) out.push('the site\'s holder has no E-ink tag opening to "' + adm.show + '" on a card: ' + adm.onPlain.join());
  if (kid.onPlain.indexOf('eink') !== -1 || none.onPlain.indexOf('eink') !== -1) out.push('a child or a guest has an E-ink tag');
  AS.forEach(as => { if (g(as).tools.length) out.push('print and post or the e-ink is still a task under Task › Tool (' + g(as).tools.join() + ', as ' + as + ')'); });
  return out;
}
module.exports = {
  fail: 'Print and E-ink are not action tags as Shareable is',
  pass: 'Print on every card of a paper selection (signed in), opening to its pages and "+ task"; the task orders the whole selection; E-ink on any card for the owner; no tool cards',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'Print offered where there are no papers', p: 'anywhere' }, { what: 'E-ink offered to anyone', p: 'anyone' }, { what: 'Print opening to nothing', p: 'blank' }, { what: 'Order printed back on the Finder card', p: 'finder' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s)).then(r => { process.stdout.write(JSON.stringify(r), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('print-tags: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); if (!caught) console.error('print-tags: a planted break was not caught');
  console.log('print-tags: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
