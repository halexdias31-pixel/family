/* @family. — tools/checks/css-rules.js LAYOUT BUGS IMPOSSIBLE BY DESIGN, as a rule of tools/ci.js (Mark 2, 39): tools/css-rules.js reads
   css/*.css (it stays where it is: its helpers are its own); a count above main's, or a thing that opens in place, is a fault. */
'use strict';
function run() {
  try { require('../css-rules.js').run(); return []; } catch (e) { return [e.message]; }
}
module.exports = { run, fail: 'keep the css findings at or below main\'s', pass: 'no new layout finding' };
