/* @family. — tools/lib/pages-at-once.js A RULE'S PAGES SIDE BY SIDE (22 Dec: rules that open their clean page and then each planted break's
   page one after another ran 110-160 s each, the longest poles, and held shards at the 6-minute limit). A page rule's `run` is called once
   clean and once per break, synchronously (tools/ci.js one); the first call here opens every one of its pages at once, each its own
   `node <rule> --page` process (stdin: its input), a few at a time, and later calls read the kept answer. Nothing is skipped: every page
   still opens whole. Usage: page(__filename, input, allInputs) -> { stdout, stderr }. */
'use strict';
const { spawnSync, spawn } = require('child_process');
const WIDE = 4, KEPT = {};
function page(file, input, all, timeout) {
  const key = JSON.stringify(input);
  if (!KEPT[file]) {
    const list = [...new Set(all.map(x => JSON.stringify(x)))];
    const r = spawnSync(process.execPath, [__filename], { input: JSON.stringify({ file, list }), encoding: 'utf8', timeout: timeout || 170000, maxBuffer: 1 << 27 });
    try { KEPT[file] = JSON.parse(r.stdout); } catch (e) { KEPT[file] = {}; KEPT[file].__err = String(r.stderr || r.stdout || (r.error && r.error.message)); }
  }
  return KEPT[file][key] || (spawnSync(process.execPath, [file, '--page'], { input: key, encoding: 'utf8', timeout: timeout || 170000 }));
}
module.exports = { page };
if (require.main === module) {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => {
    const { file, list } = JSON.parse(s), out = {}; let next = 0;
    const one = () => { if (next >= list.length) return Promise.resolve(); const key = list[next++];
      return require('./site-browser.js').takeSeat().then(free => new Promise(done => { const c = spawn(process.execPath, [file, '--page'], { env: Object.assign({}, process.env, { FAMILY_PAGE_SEAT: '1' }) }); let o = '', e = ''; /* seated first (site-browser.js takeSeat) */
        c.stdout.on('data', d => { o += d; }); c.stderr.on('data', d => { e += d; }); c.on('close', () => { free(); out[key] = { stdout: o, stderr: e }; done(); });
        c.stdin.end(key); })).then(one); };
    Promise.all(Array.from({ length: Math.min(WIDE, list.length) }, one)).then(() => process.stdout.write(JSON.stringify(out), () => process.exit(0)));
  });
}
