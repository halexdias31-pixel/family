/* @family. — tools/checks/one-detail-step.js ONE STEP, ONE DETAIL (owner, 11 Dec: a step showed two "Does not matter"s, a kind, an activity and
   "Made by me" side by side; worksheet makers stood beside AQA as boards): every step offers one detail only (js/view.js nextStepsNow_ returns the one `best`; 11 Dec: the kinds' own pinned step is gone),
   "Does not matter" is drawn once per detail (js/shell.js nextRows_), and Exam board reads the row's exam_board only, never its company
   (schema.json exam_board's part examBoard: boardOf_). Planted: the kinds' details all returned; a second Does not matter; the board read off the company. because: site.form */
'use strict';
const ST = require('../lib/schema-text.js');
/* ONE DETAIL, RUN (15 Dec): on the guest's page (jsdom), six made-up tasks that two details (category, subject) both split; nextStepsNow_
   offers one group of one detail. Planted: every detail in view returned. */
const PAGE_PLANTS = ['', 'one'];
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const js = plant === 'one' ? (t => t.replace(ONE, 'return best ? [Object.assign([{ step: best[0], values: best[1] }, ...ok.slice(1).map(([step, values]) => ({ step, values }))]')) : undefined;
  const pg = await SB.open({ as: 'none', at: '#type=Task', js, now: SB.NOW, ready: () => !!document.querySelector('#s-stuff [data-do]'), timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => { const was = STUFF.filters; STUFF.filters = [{ detail: 'type', value: 'Task' }];
    try { const t = [1, 2, 3, 4, 5, 6].map(i => ({ kind: 'task', id: 'OD' + i, title: 'T' + i, activity: i % 2 ? 'icon' : 'chess', subject: i < 4 ? 'Ra' : 'Sb' }));
      return { got: nextStepsNow_(t).map(g => g.map(c => c.step.detail)) }; } catch (e) { return { error: e.message }; } finally { STUFF.filters = was; } });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const got = plant => require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(q => ({ plant: q })))[Math.max(0, PAGE_PLANTS.indexOf(plant || ''))];
const ONE = "return best ? [Object.assign([{ step: best[0], values: [...new Set(best[1])], aside: aside.has(best[0]) }]";
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  const view = read('js/view.js').replace(p === 'boardco' ? "[].concat(x.exam_board == null ? [] : x.exam_board)" : '\0', "[].concat(x.exam_board || x.company || [])");
  let kinds = read('data/settings/schema.json'); if (p === 'board') kinds = ST.edit(kinds, j => { j.kinds.task.details.exam_board.parts.examBoard.from = 'sourceOf_'; });
  { const g = got(p === 'one' ? 'one' : ''); if (!g || g.error) out.push('the page did not open or nextStepsNow_ threw: ' + ((g && g.error) || ''));
    else if (g.got.length !== 1 || g.got[0].length !== 1) out.push('a step offers more than one detail (js/view.js nextStepsNow_): ' + JSON.stringify(g.got)); }
  /* ONE DOES NOT MATTER PER DETAIL (15 Dec: nextRows_'s guard against a second was dead and went): a step is one detail (above), and no path's own
     file (tools/learn-paths.js, built) holds a detail twice; its break, a file holding one twice */
  { const fs = require('fs'), path = require('path'), d = path.join(process.env.LIB_ROOT || path.join(__dirname, '../..'), 'data/q/path');
    const files = fs.existsSync(d) ? fs.readdirSync(d).filter(f => /\.json$/.test(f)).map(f => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'))) : [];
    if (p === 'any') files.push({ rows: [{ f: 'subject' }, { f: 'subject' }] });
    if (!files.length) out.push('no path file built (data/q/path): run node tools/build.js --fast');
    const twice = files.filter(j => { const fs2 = (j.rows || []).map(r => r.f); return new Set(fs2).size !== fs2.length; }).length;
    if (twice) out.push(twice + ' path file(s) hold a detail twice, so a step would draw Does not matter twice (js/shell.js nextRows_)'); }
  if (!(eb => eb && eb.part === 'say' && eb.from === 'boardOf_')(((((JSON.parse(kinds).kinds.task.details.exam_board || {}).parts) || {}).examBoard))) out.push('Exam board is read off the company too, so makers stand beside boards (schema.json exam_board parts examBoard)');
  { const fn = (/^function boardOf_\([^)]*\) \{[^\n]*/m.exec(view) || [''])[0], B = {};
    try { require('vm').runInNewContext(fn + '; this.r = [boardOf_({ exam_board: "AQA" }).say, boardOf_({ company: "Corbett Maths" }).say, [].concat(boardOf_({ exam_board: ["AQA", "Edexcel"] }).say).join("+")].join("|");', B); } catch (e) { B.r = 'throws ' + e.message; }
    if (B.r !== 'AQA||AQA+Edexcel') out.push('boardOf_ reads more than exam_board (a maker is no board): ' + B.r); }
  return out;
}
module.exports = { run, fail: 'a Finder step mixes details', pass: 'one detail per step, one Does not matter, boards are boards',
  breaks: [{ what: 'kinds step returns every detail', p: 'one' }, { what: 'a second Does not matter', p: 'any' }, { what: 'board read off the company', p: 'board' }, { what: 'boardOf_ reading the company', p: 'boardco' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
}
