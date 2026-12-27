/* @family. — tools/checks/print-tags.js NO PRINT TAG; A BUNDLE IS ORDERED FROM A SHOP ORDER TASK; E-INK IS AN ACTION TAG (owner, 25 Dec: no
   tool cards; 26 Dec: "you make a task, and that task is how you order a bundle", one shop task for anything, Lulu one fulfiller; no tag opens
   more tags). On made-up pages (tools/lib/site-browser.js): no card has a Print tag, signed in or out; one's own order task (activity `order`,
   js/learn.js orderTask_) offers "+ paper" and "+ product" from the Finder's last selection, holds what is taken (x to take out), says the
   bundle's pages and "Order it", and Order it sends the papers as one print ask with the task (caught before any backend). E-ink: no tag on cards
   (a card reaches the screen by Send, owner 26 Dec); its setup shows the Shortcut's send key to the site's holder alone. No task under Task › Tool is print and post or the e-ink. Planted: a Finder
   selection not offered to the task; a take that holds nothing; the ask sent without its task; E-ink offered to anyone. because: should.once+owner */
'use strict';
const PLANTS = {
  unseen: t => t.replace('if (r.length) PRINT_SEEN_.rows = r; };', '};'),
  unsaved: t => t.replace("ORDER_PICK_[id] = orderPicked_(id).concat(PRINT_SEEN_.rows.filter(x => orderUnit_(x) === unit)); orderSave_(id); };", "ORDER_PICK_[id] = orderPicked_(id).concat(PRINT_SEEN_.rows.filter(x => orderUnit_(x) === unit)); };"),
  hold: t => t.replace("if (op === 'add') { orderTake_(el.dataset.t, el.dataset.u); paint(); return; }", "if (op === 'add') { paint(); return; }"),
  notask: t => t.replace("sends.push(printSend_(key, { op: 'ask', task: id,", "sends.push(printSend_(key, { op: 'ask',"),
  anyone: t => t.replace("function einkable_(x) { return !!(USER && x && may_('site')); }", 'function einkable_(x) { return !!x; }'),
};
async function page(o) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: o.as, user: o.as === 'admin' ? Object.assign({}, SB.USERS.admin, { site: true }) /* the site's holder */ : undefined, at: '#type=Task', js: PLANTS[o.plant], ready: () => !!document.querySelector('#s-stuff') && typeof actsPart_ === 'function' && typeof orderTask_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => {
    const q = (p, n) => ({ kind: 'question', activity: 'question', paper_id: p, row_id: p + '-' + n, id: p + '-' + n, question: String(n), marks: 2, name: 'Made-up paper ' + p, html: '<p>Area ' + n + ' cm<sup>2</sup></p>' });
    const papers = [q('PA', 1), q('PA', 2)], plain = { kind: 'task', id: 'T-MADE', title: 'Made-up task' }, tags = x => [...new DOMParser().parseFromString(actsPart_(x), 'text/html').querySelectorAll('[data-do="card-tool"]')].map(b => b.dataset.t);
    STUFF.sel = papers; const onPaper = tags(papers[1]);
    const onPlain = tags(plain);
    const mine = { kind: 'task', activity: 'order', id: 'T-ORDER', task_id: 'T-ORDER', title: 'Made-up order' };
    printSeen_(papers); /* the Finder's last selection, as js/shell.js says it each draw */
    const offered = orderTask_(mine), adds = [...new DOMParser().parseFromString(offered, 'text/html').querySelectorAll('[data-op="add"]')].map(b => b.dataset.u);
    const sent = []; window.api = b => { sent.push(b); return Promise.resolve({ said: 'caught' }); };
    adds.forEach(u => printTap_({ dataset: { op: 'add', t: 'T-ORDER', u } }));
    const held = orderTask_(mine);
    /* KEPT ON THE TASK (owner, 26 Dec): each take saved the picks onto the task; a reload (nothing held this visit) reads them back from it */
    const saves = sent.filter(b => b.mode === 'write' && b.task && b.task.id === 'T-ORDER').map(b => b.task.notes), notes = saves[saves.length - 1] || '';
    delete ORDER_PICK_['T-ORDER']; const reloaded = orderTask_(Object.assign({}, mine, { notes }));
    const einkOpen = einkPad_(plain); /* the e-ink setup (owner, 26 Dec: on the owner's own card only; a card reaches the screen by Send) */
    if (USER) printAskTap_({ dataset: { op: 'ask', t: 'T-ORDER' } });
    const tools = stuffTasksBuild_().filter(x => /^(print-post|eink)$/.test(String(x.id || ''))).map(x => x.id);
    return { user: !!USER, saves: saves.length, reloaded, onPaper, onPlain, einkOpen, offered, held, sent: sent.filter(b => b.mode !== 'write' && b.mode !== 'eink').map(b => ({ action: b.action, mode: b.mode, op: b.op, task: b.task, n: (b.papers || []).length, rows: ((b.papers || [])[0] || {}).rows ? b.papers[0].rows.length : 0 })), tools, place: sayRaw_({ w: 'order-place' }), show: sayRaw_({ w: 'eink-send-key' }) };
  });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const AS = ['child', 'none', 'admin'], PAGE_PLANTS = ['', 'unseen', 'hold', 'notask', 'anyone', 'unsaved'];
function faults(read, plant) {
  const SB = require('../lib/site-browser.js'), jobs = [].concat(...PAGE_PLANTS.map(p => AS.map(as => ({ plant: p, as })))), got = SB.pages(__filename, jobs);
  const g = as => got[jobs.findIndex(j => j.plant === (plant || '') && j.as === as)], out = [];
  for (const as of AS) { const r = g(as); if (!r || r.error) return ['the page did not open as ' + as + ': ' + ((r && r.error) || '')]; }
  const kid = g('child'), adm = g('admin');
  AS.forEach(as => { if (g(as).onPaper.indexOf('print') !== -1) out.push('a paper card has a Print tag (as ' + as + '): a bundle is ordered from a shop order task'); });
  if (kid.offered.indexOf('+ Made-up paper PA') === -1) out.push('the order task does not offer the Finder\'s last selection ("+ paper")');
  if (kid.held.indexOf('\u00d7 Made-up paper PA') === -1 || kid.held.indexOf(kid.place) === -1) out.push('the order task does not hold the paper taken and offer "' + kid.place + '"');
  if (!kid.saves || kid.reloaded.indexOf('\u00d7 Made-up paper PA') === -1) out.push('the order task\'s picks are lost on reload: not saved on the task as they are taken (' + kid.saves + ' saves)');
  if (kid.sent.length !== 1 || kid.sent[0].mode !== 'print' || kid.sent[0].op !== 'ask' || kid.sent[0].task !== 'T-ORDER' || kid.sent[0].n !== 1 || kid.sent[0].rows !== 2) out.push('the order task\'s Order it does not send its papers as one print ask with the task: ' + JSON.stringify(kid.sent));
  if (adm.einkOpen.indexOf(adm.show) === -1) out.push('the site\'s holder\'s e-ink setup does not say "' + adm.show + '"');
  if (kid.einkOpen || g('none').einkOpen) out.push('a child or a guest is shown the e-ink setup');
  AS.forEach(as => { if (g(as).onPlain.indexOf('eink') !== -1) out.push('an E-ink tag on a card that is not the owner\'s own (as ' + as + '): a card reaches the screen by Send'); });
  AS.forEach(as => { if (g(as).tools.length) out.push('print and post or the e-ink is still a task under Task › Tool (' + g(as).tools.join() + ', as ' + as + ')'); });
  return out;
}
module.exports = {
  fail: 'a bundle is not ordered from a shop order task, or E-ink is not an action tag',
  pass: 'no Print tag; one\'s order task takes papers from the Finder\'s selection, says pages and Order it, and asks with the task; the e-ink setup the owner\'s alone',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the Finder selection not offered to the order task', p: 'unseen' }, { what: 'a take that holds nothing', p: 'hold' }, { what: 'the ask sent without its task', p: 'notask' }, { what: 'E-ink offered to anyone', p: 'anyone' }, { what: 'picks not saved on the task', p: 'unsaved' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s)).then(r => { process.stdout.write(JSON.stringify(r), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('print-tags: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); if (!caught) console.error('print-tags: a planted break was not caught');
  console.log('print-tags: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
