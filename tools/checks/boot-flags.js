/* @family. — tools/checks/boot-flags.js THE BOOT FLAGS, NAMED ONCE (stability refactor: no request state in globals; the page's handoff to the
   store stays window's): every window.NAME the site's scripts set is one js/store.js names in its note THE BOOT FLAGS, NAMED ONCE, so a new global of request state is
   refused. Planted: a feature setting a window flag of its own. because: should.once */
'use strict';
function run(read, tracked, P0) { const plant = P0 && (P0.p || P0), out = [];
  const m = /reads\s+the names from this note: ([A-Z_ ]+)\)/.exec(read('js/store.js').replace(/\n\s*/g, ' ')); if (!m) return ['js/store.js names no boot flags (THE BOOT FLAGS, NAMED ONCE)'];
  const named = new Set(m[1].trim().split(/\s+/));
  (tracked || []).filter(f => /^js\/[\w-]+\.js$/.test(f)).forEach(f => { let s = read(f); if (plant === 'own' && f === 'js/learn.js') s += '\nconst plantedFlag_ = () => { window.PRINT_IN = true; };';
    (s.match(/\bwindow\.([A-Z][A-Z_]{2,})\s*=(?!=)/g) || []).map(x => /window\.(\w+)/.exec(x)[1]).filter(n => !named.has(n)).forEach(n => out.push(f + ' sets window.' + n + ', not a boot flag js/store.js names')); });
  return out; }
module.exports = { run, fail: 'a script sets a window flag the store does not name', pass: 'every window flag is a boot flag named once in js/store.js', breaks: [{ what: 'a feature setting a window flag of its own', p: 'own' }] };
