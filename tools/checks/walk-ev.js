/* @family. — tools/checks/walk-ev.js EVERY LOOK INTO THE PAGE ENDS (tools/walk-signed.js ev; 1 Jan, Chromium: one look waited 19 minutes on a page
   whose script never returned): the walk reads the page only through ev, which gives up after L.waitMs; a bare page.evaluate is a look that can
   wait for ever. Planted: one look made bare. because: should.now */
'use strict';
const PLANTS = { bare: t => t.replace('const s = await ev(', 'const s = await p.evaluate(').replace('await ev(', 'await p.evaluate(') };
function run(read, tracked, P0) { const plant = P0 && (P0.p || P0); let t = read('tools/walk-signed.js'); if (plant) t = PLANTS[plant](t);
  const out = [], bare = (t.match(/\bp\.evaluate\(/g) || []).length;
  if (!/const ev = \(f, a\) => Promise\.race\(\[p\.evaluate\(f, a\), new Promise\([^]*?L\.waitMs\)/.test(t)) out.push('the walk has no bounded look (ev, given up after L.waitMs)');
  if (bare !== 1) out.push((bare - 1) + ' look(s) into the page with no time limit (p.evaluate outside ev)');
  return out; }
module.exports = { run, fail: 'a look into the page can wait for ever', pass: 'every look into the page ends within L.waitMs', breaks: [{ what: 'one look made bare', p: 'bare' }] };
