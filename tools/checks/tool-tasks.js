/* @family. — tools/checks/tool-tasks.js TOOLS ARE TASKS (owner, 13 Dec: each tool a task under Task › Tool, like the calculator). As a guest at
   Task › Tool: the Speed reader and the LEGO verifier are tasks there, drawn by the one card_ (their activity's `draw`, js/view.js speedPad_,
   legoPad_); text typed into the speed reader is shown one word at a time; a parts list for set 42213 is counted and said as got of the set's
   pieces (data/lego-sets.json); set 42213 is named and its checklist (data/lego/42213.json) drawn part by part, what is missing said first, Done once
   every part is found; an unknown set is said so. The Room organiser (24 Dec: anyone's room) arranges a room written as lines: a line not understood
   is named by its number, the heavy books go on the lowest shelf, each object is drawn to scale. Gmail sync (settings.json gmailSync.on, off) is not shown.
   25 Dec: every room label whole and inside its object, at the biggest size that fits. Planted: labels one size; the reader shows the whole text at once; the parts counted as lines; Gmail sync switched on; no checklist; heavy-low rule gone; bad lines ignored. because: should.once */
'use strict';
const PLANTS = {
  whole: t => t.replace('w[i % w.length]', "w.join(' ')"),
  lines: t => t.replace('return n + (m ? Number(m[1]) : 1); }, 0);', 'return n + 1; }, 0);'),
  list: t => t.replace('const F = legoFound_(set);', 'const F = legoFound_(set); return;'),
  heavy: t => t.replace('f: ({ L }) => L.reduce((n, l) => n + l.kg * l.top / 100, 0) }', 'f: () => 0 }'),
  bad: t => t.replace('bad.push(i + 1); });', '});'),
  cut: t => t.replace("return up > flat && flat < F.upright ? { size: up, upright: true } : { size: flat, upright: false }; };", "return { size: F.font, upright: false }; };"),
};
const ROOM_LINES = 'shelves Bookcase: 3 x 70 x 30, 150 tall\nnot a line\nBooks: 60 x 20 x 25 heavy weekly\nLamp: 15 x 15 x 40 light daily';
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Tools', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(async lines => {
    const xs = stuffTasksBuild_(), ids = xs.filter(x => categorySay_(x).say === 'Tools').map(x => x.id);
    const sp = xs.find(x => x.activity === 'speedReader'), lg = xs.find(x => x.activity === 'legoVerifier'), rm = xs.find(x => x.activity === 'roomOrganiser');
    const html = (sp ? card_(sp, null, false, xs, xs) : '') + (lg ? card_(lg, null, false, xs, xs) : '') + (rm ? card_(rm, null, false, xs, xs) : '');
    const fire = (b, v) => { if (b) { b.value = v; b.dispatchEvent(new Event('input', { bubbles: true })); } };
    fire(document.querySelector('#s-stuff .speed-box'), 'north south east');
    const seen = new Set(); for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 100)); seen.add(((document.querySelector('#s-stuff .speed-out') || {}).textContent || '').trim()); }
    fire(document.querySelector('#s-stuff .lego-set'), '42213'); fire(document.querySelector('#s-stuff .lego-parts'), '3001 x4\n3002\n3003 x 2');
    for (let i = 0; i < 40 && !/943/.test((document.querySelector('#s-stuff .lego-of') || {}).textContent || ''); i++) await new Promise(r => setTimeout(r, 100));
    const q = s => document.querySelector('#s-stuff ' + s), tx = s => ((q(s) || {}).textContent || '').trim(), wait = async ok => { for (let i = 0; i < 50 && !ok(); i++) await new Promise(r => setTimeout(r, 100)); };
    const got = tx('.lego-got'), of = tx('.lego-of');
    await wait(() => document.querySelectorAll('#s-stuff .lego-found').length > 0);
    const name = tx('.lego-name'), rows = document.querySelectorAll('#s-stuff .lego-found').length, before = tx('.lego-missing');
    document.querySelectorAll('#s-stuff .lego-found').forEach(b => { const n = /of (\d+)/.exec(b.parentNode.textContent); fire(b, n ? n[1] : '0'); });
    await wait(() => tx('.lego-missing') === 'Done'); const after = tx('.lego-missing');
    fire(q('.lego-set'), '99999'); await wait(() => /99999/.test(tx('.lego-name'))); const unknown = tx('.lego-name'), unknownRows = document.querySelectorAll('#s-stuff .lego-found').length;
    await wait(() => q('.room-text') && q('.room-text').value); const example = tx('.room-out');
    fire(q('.room-text'), lines);
    await wait(() => /Bookcase/.test(tx('.room-out')) && !/example/i.test(tx('.room-out')));
    const shelves = [...document.querySelectorAll('#s-stuff .room-out .chips')].map(r => r.textContent.replace(/\s+/g, ' ').trim());
    /* a label's extent from its own drawing (its font size, its turn, a character's width), against its object's box: no layout needed */
    const fits = (r, t) => { const s = parseFloat((/font-size:([\d.]+)/.exec(t.getAttribute('style') || '') || [])[1]) || 0, n = t.textContent.length * 0.6 * s, up = /rotate/.test(t.getAttribute('transform') || ''), w = +r.getAttribute('width'), h = +r.getAttribute('height');
      return !!s && (up ? n <= h + 0.01 && s <= w + 0.01 : n <= w + 0.01 && s <= h + 0.01); };
    const labels_ = () => [...document.querySelectorAll('#s-stuff .room-fig .room-object')].map(r => ({ name: r.nextElementSibling.textContent, inside: fits(r, r.nextElementSibling) }));
    const T = labels_(), room0 = tx('.room-out').slice(0, 300), objects0 = document.querySelectorAll('#s-stuff .room-fig .room-object').length;
    fire(q('.room-text'), 'shelves Bookcase: 3 x 70 x 30, 150 tall\nDesk lamp: 15 x 15 x 40 light daily\nLaptop: 35 x 25 x 3 light daily'); await wait(() => /Laptop/.test(tx('.room-out')) && !/Books/.test(tx('.room-out')));
    const T2 = labels_();
    return { labels: T.concat(T2), ids, html, seen: [...seen], got, of, name, rows, before, after, unknown, unknownRows, example: example.slice(0, 200), room: room0, shelves, objects: objects0 };
  }, ROOM_LINES);
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'whole', 'lines', 'list', 'heavy', 'bad', 'cut'];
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
  ['speed-reader', 'lego-verifier', 'room-organiser'].forEach(id => { if (g.ids.indexOf(id) === -1) out.push('no ' + id + ' task under Task › Tool for a guest (' + g.ids.join() + ')'); });
  ['gmail-sync'].forEach(id => { if (g.ids.indexOf(id) !== -1) out.push(id + ' is shown to a guest'); });
  if (!/speed-box/.test(g.html) || !/lego-parts/.test(g.html)) out.push('a tool is not drawn through the one card_: ' + g.html.slice(0, 200));
  if (!['north', 'south', 'east'].every(w => g.seen.indexOf(w) !== -1) || g.seen.some(s => /\s/.test(s))) out.push('the speed reader does not show one word at a time: ' + JSON.stringify(g.seen));
  if (g.got !== '7' || !/943/.test(g.of)) out.push('the LEGO verifier says "' + g.got + '" "' + g.of + '" for 7 pieces of set 42213, not 7 of 943');
  if (g.name !== 'LEGO Technic Ford Bronco SUV' || g.rows !== 192) out.push('set 42213 is not named with its 192-line checklist: "' + g.name + '", ' + g.rows + ' lines');
  if (!/^Missing 943\b/.test(g.before) || g.after !== 'Done') out.push('the checklist does not say Missing 943 then Done: "' + String(g.before).slice(0, 60) + '" "' + g.after + '"');
  if (!/No set 99999/.test(g.unknown) || g.unknownRows) out.push('an unknown set is not said so: "' + g.unknown + '", ' + g.unknownRows + ' lines');
  if (!/example/i.test(g.example)) out.push('the room organiser does not start from the example room: ' + g.example);
  if (!/not understood: 2(?!\d)/.test(g.room)) out.push('a room line not understood is not named: ' + g.room);
  const low = (g.shelves || []).filter(r => /^\d+–\d+ cm/.test(r)).pop() || '';
  if (!/^10–/.test(low) || !/Books/.test(low)) out.push('the heavy books are not on the lowest shelf: ' + JSON.stringify(g.shelves));
  if (g.objects !== 2) out.push('the room is not drawn object by object (' + g.objects + ' of 2)');
  const cut = (g.labels || []).filter(l => /\u2026/.test(l.name) || !l.inside);
  if (!(g.labels || []).length || cut.length) out.push('a room label is cut or outside its object: ' + JSON.stringify(cut.slice(0, 4)));
  return out;
}
module.exports = {
  fail: 'a tool under Task › Tool does not do its job end to end',
  pass: 'Speed reader, LEGO verifier and Room organiser are tasks under Task › Tool drawn by card_: one word at a time; 7 of 943, a 192-line checklist to Done; a written room arranged heavy-low and drawn, every label whole inside its object; Gmail sync off',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the whole text at once', p: 'whole' }, { what: 'the parts counted as lines', p: 'lines' }, { what: 'no checklist', p: 'list' }, { what: 'the heavy-low rule gone', p: 'heavy' }, { what: 'bad room lines ignored', p: 'bad' }, { what: 'Gmail sync switched on', p: 'gmailOn' }, { what: 'room labels at one size', p: 'cut' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('tool-tasks: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); if (!caught) console.error('tool-tasks: a planted break was not caught');
  console.log('tool-tasks: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
