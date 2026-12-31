/* @family. — tools/checks/walk-settled.js THE LIVE PAPER WALK WAITS FOR LIVE TO SETTLE (live, 31 Dec: Pages red twice, the walk begun while
   the new page met an old bundle mid-publish, the build-stamp guard's "bundle X under page Y", so nothing loaded). tools/paper-cards.js, with
   --live, opens the site until no such error and the library loads, before any paper. Planted: no wait; the guard's error not read. because: should.true */
'use strict';
function run(read, tracked, P0) {
  const p = P0 && (P0.p || P0), out = []; let s = read('tools/paper-cards.js'), stamp = read('tools/build-stamp.js');
  if (p === 'nowait') s = s.replace('if (LIVE) await settled(browser, base);', '');
  if (p === 'blind') s = s.replace(/const SETTLE_MS = ([^,]+), MIXED = [^;]+;/, 'const SETTLE_MS = $1, MIXED = /^never$/;');
  if (!/if \(LIVE\) await settled\(browser, base\);\s*const p0 =/.test(s)) out.push('the live walk opens its papers before live is settled');
  const m = /MIXED = (\/.+\/);/.exec(s); let re = null; try { re = m && eval(m[1]); } catch (e) { re = null; }
  const said = (/throw new Error\('(bundle " \+ now \+ " under page ')/.test(stamp) ? 'bundle 3a12aa7b845a under page d69c451f1191' : '');
  if (!said) out.push('tools/build-stamp.js no longer throws "bundle X under page Y": the walk\'s wait reads a message no page says');
  else if (!re || !re.test(said)) out.push('the walk does not know the build-stamp guard\'s error (MIXED)');
  return out;
}
module.exports = { run, fail: 'the live paper walk may start on a half-published site', pass: 'the live paper walk waits until page and bundle agree',
  breaks: [{ what: 'no wait', p: 'nowait' }, { what: 'the guard error not read', p: 'blind' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), read = x => fs.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('walk-settled: ' + x)); console.log('walk-settled: ' + (o.length ? 'FAIL' : module.exports.pass)); process.exit(o.length ? 1 : 0); }
