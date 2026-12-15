/* @family. — tools/checks/owner-tap-keys.js THE OWNER'S TAP, ITS KEYS BREAK: the answers' keys listed afresh at every ask must be caught.
   The clean tap and its other break are tools/checks/owner-tap.js (a page on tools/lib/site-browser.js, in a child process); this rule is that
   check's keys break alone, so the shard dealer can put it beside other work. because: should.now+persons */
'use strict';
const T = require('./owner-tap.js');
module.exports = { fail: T.fail + ' (the keys break)', pass: 'the answers\' keys listed afresh at every ask are caught (the clean tap: owner-tap)',
  run: (text, tracked, plant) => (plant ? T.faults(plant) : []), breaks: [T.KEYS_BREAK] };
