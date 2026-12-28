/* @family. — tools/checks/path-files-backed.js EVERY CHOICE A PATH FILE OFFERS KEEPS A RECORD (sweep, 22 Dec: a choice the page's own data did not
   back emptied its screen, the Finder stepped back and kept the choice in the address, and looped). On the guest's page with the whole library
   in hand (every slice), each built path file (data/q/path/, tools/learn-paths.js) is opened at its address and each value of each row it offers
   is chosen: the records kept (js/shell.js kept_) are at least one. Planted: a path file offering a value no record holds. because: should.true */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), DIR = path.join(ROOT, 'data/q/path'), PAGE_MS = 170000, PLANTED = 'No such value at all';
/* ONE PAGE FOR THE RUN AND ITS PLANT (CI, 28 Dec: two whole-library pages, 100-200 s): the plant only adds a value to the first path file's first
   row, so the one page chooses every value of the files as built, then that added value too; the planted run reads both, as its own page would. */
async function page() {
  const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter(f => /\.json$/.test(f)).map(f => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'))) : [];
  const f0 = files[0], r0 = f0 && f0.rows && f0.rows[0], plant = r0 ? Object.assign({}, f0, { rows: [Object.assign({}, r0, { v: [PLANTED] })] }) : null;
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', ready: () => window.PAYLOAD_IN === true && typeof learnLoad_ === 'function' && !!document.querySelector('#s-stuff'), timeout: 90000 });
  try { return await (await pg.evaluate(async ([files, plant]) => { const planted = []; const wait = ms => new Promise(r => setTimeout(r, ms));
    learnLoad_(); while (!LEARN.index) await wait(100); LEARN.use = null; const n = LEARN.index.slices.length;
    for (let i = 0; i < n; i += 8) await Promise.all(Array.from({ length: Math.min(8, n - i) }, (_, j) => learnSlice_(i + j)));
    await learnLazyAsk_(Object.keys(LEARN.index.lazy || {})); /* and every group that comes when its step is chosen (js/learn.js learnLazyOn_) */
    const bad = []; let asked = 0;
    for (const F of files.concat(plant ? [plant] : [])) { const into = F === plant ? planted : bad; const base = F.base.map(([detail, value]) => ({ detail, value }));
      (F.rows || []).forEach(r => (r.v || []).forEach(v => { asked++; STUFF.filters = base.concat((F.pass || []).map(d => ({ detail: d, value: ANY_ }))).concat([{ detail: r.f, value: v }]); DETAIL_PAINT_++;
        if (!kept_(screenAll_()).length) into.push(F.base.map(c => c[1]).join(' › ') + ' › ' + r.f + '=' + v); })); }
    return { files: files.length, asked, bad, planted }; }, [files, plant])); } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
let KEPT_ = null;
function faults(plant) {
  if (!KEPT_) { const r = require('child_process').spawnSync(process.execPath, [__filename, '--page'], { input: '{}', encoding: 'utf8', timeout: PAGE_MS });
    if (r.error && r.error.code === 'ETIMEDOUT') KEPT_ = { error: 'the page did not finish in ' + PAGE_MS / 1000 + ' s' };
    else { try { KEPT_ = JSON.parse(r.stdout); } catch (e) { KEPT_ = { error: 'the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300) }; } } }
  if (KEPT_.error) return [KEPT_.error];
  const s = plant ? Object.assign({}, KEPT_, { bad: KEPT_.bad.concat(KEPT_.planted) }) : KEPT_;
  if (!s.files) return ['no path file to check (build first: node tools/build.js --fast)'];
  if (!plant) console.log('path-files-backed: ' + s.asked + ' choices of ' + s.files + ' path files chosen');
  return s.bad.slice(0, 8).map(b => 'a path file offers ' + b + ', which keeps no record');
}
module.exports = { fail: 'a path file offers a choice no record backs', pass: 'every path file\'s choice keeps a record', run: (t, tr, p) => faults(p),
  breaks: [{ what: 'a path file offering a value no record holds', p: 'bogus' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page().then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('path-files-backed: ' + x)); console.log('path-files-backed: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
