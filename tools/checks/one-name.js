/* @family. — tools/one-name.js ONE NAME, ONE THING (owner, 30 Nov): the site's js/ files share one global scope, as do backend/*.gs, so two
   top-level declarations of one name are one silently replacing the other (30 Nov: two `stuffHeld_`, every Find list empty). Fails CI on any. because: word:derive (least work: a copy is work that helps nobody) */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT } = require('../lib/gen.js');
const TOP = /^(?:async\s+)?(?:function\*?\s+([A-Za-z_$][\w$]*)|(?:const|let|var|class)\s+([A-Za-z_$][\w$]*))/;
/* INDEX.HTML'S INLINE SCRIPTS SHARE THE SITE'S SCOPE (30 Nov: its `var STALE` broke shell-go.js's `let STALE`, the whole site down): each
   <script> block's top level (indent 2 or less) is held to the same rule as js/. The bundles are js/ joined, so js/ covers them. */
function inline(at) {
  let on = false;
  fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').split('\n').forEach((l, i) => {
    if (/<script>/.test(l)) on = true; if (/<\/script>/.test(l)) { on = false; return; }
    const m = on && /^\s{0,2}\S/.test(l) ? TOP.exec(l.trim()) : null; if (!m) return;
    const n = m[1] || m[2]; (at[n] = at[n] || []).push('index.html:' + (i + 1));
  });
}
function names(dir, ext, also) {
  const at = {};
  if (also) also(at);
  fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith(ext)).sort().forEach(f => {
    fs.readFileSync(path.join(ROOT, dir, f), 'utf8').split('\n').forEach((l, i) => {
      const m = TOP.exec(l); if (!m) return;
      const n = m[1] || m[2]; (at[n] = at[n] || []).push(dir + '/' + f + ':' + (i + 1));
    });
  });
  return Object.keys(at).filter(n => at[n].length > 1).map(n => n + ' is declared ' + at[n].length + ' times: ' + at[n].join(', '));
}
const run = () => names('js', '.js', inline).concat(names('backend', '.gs'));
/* A RULE OF tools/ci.js (Mark 2, 39). */
module.exports = { run, fail: 'declare each top-level name once', pass: 'every top-level name in js/, index.html scripts and backend/ declared once' };
