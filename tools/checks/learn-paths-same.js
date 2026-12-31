/* @family. — tools/checks/learn-paths-same.js THE COUNTING WALK, CHEAPER AND THE SAME (build speed, 31 Dec): two builds of one library write
   the same bytes, so a faster walk is proven by comparing them. data/q/counts.json's shelves come by name (they had come in the order the
   book files loaded, so two runs differed); and js/shell.js fnParts_ calls the function it is handed (detailOwnNow_ looks it up once an ask),
   run on a made-up record. Planted: the shelves out of order; the handed function ignored. because: should.true */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let c = null; try { c = JSON.parse(read('data/q/counts.json')); } catch (e) { out.push('data/q/counts.json: unread (node tools/build.js --fast)'); }
  if (c) { let k = Object.keys(c.shelves || {}); if (p === 'unsorted') k = k.slice().reverse();
    if (k.join('\n') !== k.slice().sort().join('\n')) out.push('data/q/counts.json: shelves not by name (two builds of one library would differ)'); }
  let s = read('js/shell.js'); if (p === 'ignored') s = s.replace('const F = G || self[name];', 'const F = self[name];');
  const i = s.indexOf('const fnParts_ = '), src = i === -1 ? '' : s.slice(i, s.indexOf('\n  return name in m.by', i)) + '\n  return name in m.by ? m.by[name] : (m.by[name] = F(x)); };';
  const ctx = { self: {}, detailVer_: () => '', DETAIL_VER_N_: 1, DETAIL_PAINT_: 1, FN_PARTS_SYM_: Symbol('p') }; let got;
  try { vm.runInNewContext(src + '\nthis.got = fnParts_("nowhere_", {}, () => ({ of: 2 }));', ctx); got = ctx.got; } catch (e) { got = 'error ' + e.message; }
  if (!got || got.of !== 2) out.push('js/shell.js fnParts_: the function handed to it is not the one called (' + JSON.stringify(got) + ')');
  return out;
}
module.exports = { run, fail: 'two builds of one library could differ, or a part reads its function twice', pass: 'the counting walk writes the same bytes each build',
  breaks: [{ what: 'the shelves out of order', p: 'unsorted' }, { what: 'the handed function ignored', p: 'ignored' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('learn-paths-same: ' + x)); const miss = module.exports.breaks.filter(b => !run(read, null, b).length);
  miss.forEach(b => console.error('learn-paths-same: break not caught: ' + b.what));
  console.log('learn-paths-same: ' + (o.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || miss.length ? 1 : 0); }
