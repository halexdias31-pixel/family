/* @family. — tools/checks/gen-render-2.js THE SECOND HALF OF tools/checks/gen-render.js (26 Dec: one page walking every generated template
   took 302 s on the runner, past a shard's share of its 6 minutes): the same walk, its own pages, the templates gen-render leaves to it.
   because: owner (every question shown, markable and good) */
'use strict';
const G = require('./gen-render.js');
module.exports = { fail: G.fail, pass: G.pass.replace('each generated', 'the second half of the generated'),
  run: (text, tracked, plant) => G.faults(plant, __filename, 2), breaks: G.breaks };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => { const j = JSON.parse(s); G.page(j.plant, 2, j.part, j.one, j.list).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }); });
} else if (require.main === module) { const f = G.faults(null, __filename, 2); f.forEach(x => console.error('gen-render-2: ' + x)); process.exit(f.length ? 1 : 0); }
