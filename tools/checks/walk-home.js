/* @family. — tools/checks/walk-home.js THE WALK STARTS FROM A DRAWN HOME, AND SAYS SO WHEN HOME OFFERS NOTHING (tools/walk-signed.js home;
   1 Jan, WebKit: home's choices were read before they were drawn, none were found, and the walk ended after one screen with 0 faults):
   home() waits for the drawn screen, and a home with no choice is a fault. Planted: home not waited for; the empty home said nothing.
   because: should.now */
'use strict';
const PLANTS = { undrawn: t => t.replace(".catch(() => {}).then(drawnWait);", ".catch(() => {});"),
  late: t => t.replace('      if (!q.path.length && walked) await home();', '      if (false) await home();'),
  quiet: t => t.replace("if (!q.path.length && !cs.length) fault('home',", "if (false) fault('home',") };
function run(read, tracked, P0) { const plant = P0 && (P0.p || P0); let t = read('tools/walk-signed.js'); if (plant) t = PLANTS[plant](t);
  const out = [], home = /const home = \(\) => ([^\n]*)/.exec(t);
  if (!home || !/\.then\(drawnWait\);\s*$/.test(home[1])) out.push('home() does not wait for the drawn screen (drawnWait) before the walk reads it');
  if (!/if \(!q\.path\.length && !cs\.length\) fault\('home'/.test(t)) out.push('a home with no choice to walk is no fault: the walk can end after one screen and say all is well');
  if (!/if \(!q\.path\.length && walked\) await home\(\);/.test(t)) out.push('home walked after the addresses given first is read on the last of them, not on home');
  return out; }
module.exports = { run, fail: 'the walk can read home before it is drawn, or end on an empty home in silence', pass: 'the walk reads a drawn home, and an empty home is a fault',
  breaks: [{ what: 'home not waited for', p: 'undrawn' }, { what: 'an empty home said nothing', p: 'quiet' }, { what: 'home read on the last address walked first', p: 'late' }] };
