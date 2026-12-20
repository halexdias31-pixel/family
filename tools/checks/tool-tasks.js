/* @family. — tools/checks/tool-tasks.js TOOLS ARE TASKS (owner, 13 Dec: each tool a task under Task › Tool, like the calculator). As a guest at
   Task › Tool: the Speed reader and the LEGO verifier are tasks there, drawn by the one card_ (their activity's `draw`, js/view.js speedPad_,
   legoPad_); text typed into the speed reader is shown one word at a time; a parts list for set 42213 is counted and said as got of the set's
   pieces (data/lego-sets.json); Gmail sync (settings.json gmailSync.on, off) and the Room organiser (the owner's own stub) are not shown to a guest.
   Planted: the reader shows the whole text at once; the parts counted as lines; Gmail sync switched on. because: should.once */
'use strict';
const PLANTS = {
  whole: t => t.replace('w[i % w.length]', "w.join(' ')"),
  lines: t => t.replace('return n + (m ? Number(m[1]) : 1); }, 0);', 'return n + 1; }, 0);'),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Tools', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(async () => {
    const xs = stuffTasksBuild_(), ids = xs.filter(x => categorySay_(x).say === 'Tools').map(x => x.id);
    const sp = xs.find(x => x.activity === 'speedReader'), lg = xs.find(x => x.activity === 'legoVerifier');
    const html = (sp ? card_(sp, null, false, xs, xs) : '') + (lg ? card_(lg, null, false, xs, xs) : '');
    const fire = (b, v) => { if (b) { b.value = v; b.dispatchEvent(new Event('input', { bubbles: true })); } };
    fire(document.querySelector('#s-stuff .speed-box'), 'north south east');
    const seen = new Set(); for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 100)); seen.add(((document.querySelector('#s-stuff .speed-out') || {}).textContent || '').trim()); }
    fire(document.querySelector('#s-stuff .lego-set'), '42213'); fire(document.querySelector('#s-stuff .lego-parts'), '3001 x4\n3002\n3003 x 2');
    for (let i = 0; i < 40 && !/943/.test((document.querySelector('#s-stuff .lego-of') || {}).textContent || ''); i++) await new Promise(r => setTimeout(r, 100));
    return { ids, html, seen: [...seen], got: ((document.querySelector('#s-stuff .lego-got') || {}).textContent || '').trim(), of: ((document.querySelector('#s-stuff .lego-of') || {}).textContent || '').trim() };
  });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'whole', 'lines'];
function faults(read, plant) {
  const out = [];
  if (plant === 'gmailOn') {
    const S = JSON.parse(read('data/settings/settings.json')); S.gmailSync.on = true;
    const K = require('../lib/kinds-src.js').layOn(JSON.parse(require('../lib/kinds-text.js').text(read)), JSON.parse(read('data/settings/schema.json'))), I = K.kinds.task.items.find(i => i && i.path === 'gmailSync');
    return I && [].concat(S.gmailSync).filter(r => Object.entries(I.only || {}).every(([f, v]) => r[f] === v)).length ? ['Gmail sync is listed while switched on (planted)'] : [];
  }
  if (JSON.parse(read('data/settings/settings.json')).gmailSync.on !== false) out.push('Gmail sync is not switched off (settings.json gmailSync.on)');
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return out.concat(['the page did not open: ' + ((g && g.error) || '')]);
  ['speed-reader', 'lego-verifier'].forEach(id => { if (g.ids.indexOf(id) === -1) out.push('no ' + id + ' task under Task › Tool for a guest (' + g.ids.join() + ')'); });
  ['gmail-sync', 'room-organiser'].forEach(id => { if (g.ids.indexOf(id) !== -1) out.push(id + ' is shown to a guest'); });
  if (!/speed-box/.test(g.html) || !/lego-parts/.test(g.html)) out.push('a tool is not drawn through the one card_: ' + g.html.slice(0, 200));
  if (!['north', 'south', 'east'].every(w => g.seen.indexOf(w) !== -1) || g.seen.some(s => /\s/.test(s))) out.push('the speed reader does not show one word at a time: ' + JSON.stringify(g.seen));
  if (g.got !== '7' || !/943/.test(g.of)) out.push('the LEGO verifier says "' + g.got + '" "' + g.of + '" for 7 pieces of set 42213, not 7 of 943');
  return out;
}
module.exports = {
  fail: 'a tool is not its own task under Task › Tool',
  pass: 'Speed reader and LEGO verifier are tasks under Task › Tool drawn by card_, one word at a time, 7 of 943; Gmail sync off and the Room organiser the owner\'s own',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the whole text at once', p: 'whole' }, { what: 'the parts counted as lines', p: 'lines' }, { what: 'Gmail sync switched on', p: 'gmailOn' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('tool-tasks: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); if (!caught) console.error('tool-tasks: a planted break was not caught');
  console.log('tool-tasks: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
