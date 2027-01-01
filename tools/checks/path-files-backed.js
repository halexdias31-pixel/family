/* @family. — tools/checks/path-files-backed.js EVERY CHOICE A PATH FILE OFFERS KEEPS A RECORD (sweep, 22 Dec: a choice the page's own data did not
   back emptied its screen, the Finder stepped back and kept the choice in the address, and looped). On the guest's page with the whole library
   in hand (every slice), each built path file (data/q/path/, tools/learn-paths.js) is opened at its address and each value of each row it offers
   is chosen: the records kept (js/shell.js kept_) are at least one. Planted: a path file offering a value no record holds. because: should.true */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), DIR = path.join(ROOT, 'data/q/path'), PAGE_MS = 170000;
async function page(plant) {
  const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter(f => /\.json$/.test(f)).map(f => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'))) : [];
  if (plant && files[0] && files[0].rows[0]) files[0].rows[0].v = files[0].rows[0].v.concat(['No such value at all']);
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', ready: () => window.PAYLOAD_IN === true && typeof learnLoad_ === 'function' && !!document.querySelector('#s-stuff'), timeout: 90000 });
  try { return await (await pg.evaluate(async ([files, plant]) => { const wait = ms => new Promise(r => setTimeout(r, ms));
    learnLoad_(); while (!LEARN.index) await wait(100); LEARN.use = null; const n = LEARN.index.slices.length;
    for (let i = 0; i < n; i += 8) await Promise.all(Array.from({ length: Math.min(8, n - i) }, (_, j) => learnSlice_(i + j)));
    await learnLazyAsk_(Object.keys(LEARN.index.lazy || {})); /* and every group that comes when its step is chosen (js/learn.js learnLazyOn_) */
    const bad = []; let asked = 0;
    /* A FILE'S RECORDS ONCE (CI, 28 Dec: each of ~210 choices filtered all ~60,000 records afresh, 0.3 s each, 100-220 s a page on the runner):
       kept_ keeps a record by its own answers alone, so the records a file's base keeps are found once, and each choice is asked of them;
       the same records are kept as if all were asked. */
    /* the planted page asks only the file it planted in (its other files are the clean page's) */
    for (const F of plant ? files.slice(0, 1) : files) { const base = F.base.map(([detail, value]) => ({ detail, value })).concat((F.pass || []).map(d => ({ detail: d, value: ANY_ })));
      /* each file in its own language (tools/learn-paths.js walks each: a kind said Tarefa is a Portuguese reader's value) */
      if (F.lang && F.lang !== 'en') Object.defineProperty(navigator, 'languages', { configurable: true, get: () => [F.lang] }); else delete navigator.languages;
      STUFF.filters = base; DETAIL_PAINT_++; const inBase = kept_(screenAll_());
      (F.rows || []).forEach(r => (r.v || []).forEach(v => { asked++; STUFF.filters = base.concat([{ detail: r.f, value: v }]); DETAIL_PAINT_++;
        if (!kept_(inBase).length) bad.push(F.base.map(c => c[1]).join(' › ') + ' › ' + r.f + '=' + v); })); }
    return { files: files.length, asked, bad }; }, [files, !!plant])); } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: !!plant }), encoding: 'utf8', timeout: PAGE_MS });
  if (r.error && r.error.code === 'ETIMEDOUT') return ['the page did not finish in ' + PAGE_MS / 1000 + ' s'];
  let s; try { s = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  if (!s.files) return ['no path file to check (build first: node tools/build.js --fast)'];
  if (!plant) console.log('path-files-backed: ' + s.asked + ' choices of ' + s.files + ' path files chosen');
  return s.bad.slice(0, 8).map(b => 'a path file offers ' + b + ', which keeps no record');
}
module.exports = { fail: 'a path file offers a choice no record backs', pass: 'every path file\'s choice keeps a record', run: (t, tr, p) => faults(p),
  breaks: [{ what: 'a path file offering a value no record holds', p: 'bogus' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('path-files-backed: ' + x)); console.log('path-files-backed: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
