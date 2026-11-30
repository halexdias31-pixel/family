#!/usr/bin/env node
/* @family. — tools/one-name.js ONE NAME, ONE THING (owner, 30 Nov): the site's js/ files share one global scope, as do backend/*.gs, so two
   top-level declarations of one name are one silently replacing the other (30 Nov: two `stuffHeld_`, every Find list empty). Fails the build on any. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, report, main } = require('./lib/gen.js');
const TOP = /^(?:async\s+)?(?:function\*?\s+([A-Za-z_$][\w$]*)|(?:const|let|var|class)\s+([A-Za-z_$][\w$]*))/;
function names(dir, ext) {
  const at = {};
  fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith(ext)).sort().forEach(f => {
    fs.readFileSync(path.join(ROOT, dir, f), 'utf8').split('\n').forEach((l, i) => {
      const m = TOP.exec(l); if (!m) return;
      const n = m[1] || m[2]; (at[n] = at[n] || []).push(dir + '/' + f + ':' + (i + 1));
    });
  });
  return Object.keys(at).filter(n => at[n].length > 1).map(n => n + ' is declared ' + at[n].length + ' times: ' + at[n].join(', '));
}
function run() {
  const bad = names('js', '.js').concat(names('backend', '.gs'));
  report('one-name', bad, 'name(s) declared twice');
  console.log('one-name: every top-level name in js/ and backend/ declared once');
}
module.exports = { run };
main(module, run);
