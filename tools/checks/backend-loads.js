/* @family. — tools/backend-loads.js THE BACKEND LOADS (22 Nov: the whole site was down — "Could not sign in"): Apps Script runs every
   .gs file top to bottom in A–Z order before any request, so a top-level line that reads a name a LATER file defines kills every
   request. This loads backend/*.gs in that order with Google's services stubbed, and fails on any error. Run by tools/ci.js. because: word:law (the law where persons are sets who looks after a child and what may be agreed) */
'use strict';
const path = require('path');
const { ROOT } = require('../lib/gen.js');
const BV = require('../lib/backend-vm.js');
function run() {
  const dir = path.join(ROOT, 'backend');
  const bad = [];
  try { BV.load({ dir }); }
  catch (e) { bad.push('the backend does not load in Apps Script order (A–Z): ' + e.message); }
  return bad;
}
/* A RULE OF tools/ci.js (Mark 2, 39): faults out, never a throw. */
module.exports = { run, fail: 'make every .gs file load in Apps Script order (A–Z)', pass: 'the backend loads in A–Z order' };
