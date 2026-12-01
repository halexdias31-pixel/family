#!/usr/bin/env node
/* @step fast — kinds.json `tiers` -> shell piece, js/find-finder.js, index.html's LATER/LAZY/OFF because: pays */
/* @family. — tools/tiers.js writes data/settings/kinds.json `tiers` into the code (860): shell.js's TIER_* lists and index.html's LATER and OFF. Turning a widget on is its line in kinds.json `tiers`, then this. tools/build.js runs it. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, writeIfChanged } = require('./lib/gen.js');
const T = require('./lib/kinds-src.js').kindsJson().tiers;
/* A KIND IS CORE by its own `tier` in kinds.json; every other kind is `kindDefault`. */
const KINDS = require('./lib/kinds-src.js').kindsJson().kinds;
const of = (sec, t) => Object.keys(T[sec] || {}).filter(k => T[sec][k] === t);
/* A FILE IS OFF when every widget it serves is off (`widgetFiles`); its code stays in the repo and in FILES, and is never fetched. */
const offFiles = Object.keys(T.widgetFiles || {}).filter(f => [].concat(T.widgetFiles[f]).every(w => (T.widgets || {})[w] === 'off'));
/* A widget's name, as map.js's WIDGETS gives it. */
const MAP_SRC = fs.readFileSync(path.join(ROOT, 'js/map.js'), 'utf8');
const widgetName = id => (new RegExp("\\{ id: '" + id + "',[^\\n]*?name: '([^'\\n]*)'").exec(MAP_SRC) || [])[1] || '';
const q = a => a.map(x => `'${x}'`).join(', ');
const later = (T.later || []).filter(f => offFiles.indexOf(f) === -1);
/* LAZY (1080): LATER files fetched when one of their widgets first starts; their widgets wait in tierLazy_ (shell-boot.js). */
const lazy = (T.lazy || []).filter(f => later.indexOf(f) !== -1);
const lazyWidgets = [...new Set([].concat(...lazy.map(f => [].concat((T.widgetFiles || {})[f] || []))))];
const want = {
  /* shell.js was cut into shell-*.js (1040); the three lists sit in the piece that holds the first. */
  [require('./piece-src.js').pieceFiles('shell').find(f => /const TIER_CORE_WIDGETS = /.test(fs.readFileSync(path.join(ROOT, f), 'utf8')))]: [
    [/const TIER_CORE_WIDGETS = \[[^\]]*\];/, `const TIER_CORE_WIDGETS = [${q(of('widgets', 'core'))}];`],
    [/const TIER_LAZY_WIDGETS = \[[^\]]*\];/, `const TIER_LAZY_WIDGETS = [${q(lazyWidgets)}];`],
    [/const TIER_OFF_WIDGETS = \[[^\]]*\];/, `const TIER_OFF_WIDGETS = [${q(of('widgets', 'off'))}];`],
    [/const TIER_CORE_KINDS = \[[^\]]*\];/, `const TIER_CORE_KINDS = [${q(Object.keys(KINDS).filter(k => KINDS[k].tier === 'core'))}];`],
  ],
  'js/find-finder.js': [
    /* THE OFF WIDGETS' NAMES, copied from map.js's WIDGETS (the one place a widget is named): map.js is a LATER file, so Find needs them before it loads. */
    [/const SOON_WIDGET_NAMES = \{[^}]*\};/, `const SOON_WIDGET_NAMES = { ${Object.keys(T.widgets || {}).map(id => [id, widgetName(id)]).filter(p => p[1]).map(([id, n]) => id + ': ' + JSON.stringify(n).replace(/^"|"$/g, "'")).join(', ')} };`],
  ],
  'index.html': [
    [/window\.LATER = \[[^\]]*\];/, `window.LATER = [${q(later)}];`],
    [/window\.LAZY = \[[^\]]*\];/, `window.LAZY = [${q(lazy)}];`],
    [/window\.OFF = \[[^\]]*\];/, `window.OFF = [${q(offFiles)}];`],
  ],
};
function run() {
  const wrote = [];
  Object.keys(want).forEach(f => {
    const p = path.join(ROOT, f);
    let s = fs.readFileSync(p, 'utf8');
    want[f].forEach(([re, line]) => { if (!re.test(s)) throw new Error('tiers: ' + f + ' has no ' + re.source.split(' =')[0]); s = s.replace(re, line); });
    if (writeIfChanged(p, s)) wrote.push(f);
  });
  console.log('tiers: wrote ' + (wrote.join(', ') || 'nothing (already current)') + '; off files: ' + offFiles.join(', '));
}
module.exports = { run };
if (require.main === module) run();
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = {"reads": ["data/settings/kinds.json", "data/settings/kinds*/**", "js/map.js"], "writes": ["js/find-finder.js#tiers", "index.html#files"]};
