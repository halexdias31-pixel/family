/* @family. — tools/checks/live-mixed.js A DEPLOY STILL SPREADING IS LOOKED AT AGAIN, NOT CALLED BROKEN (pages run 52991550961, 31 Dec: live-check
   failed with 111 "go is not defined": a CDN edge served a page beside the next version's bundle, which stopped at its seal, and jsdom cannot
   follow the page's swap). tools/live-check.js unmixed, run with a made-up look: a look that says "bundle X under page Y" and then is clean
   comes back clean; one that stays mixed past the wait is one fault, "versions still mixed"; a real page error is kept as it is.
   Planted: a mixed look taken as it came. because: should.now */
'use strict';
const { execFileSync } = require('child_process'), path = require('path');
const PLANTS = { blind: "L.MIXED_.test = () => false;" };
function run(read, tracked, P0) { const plant = P0 && (P0.p || P0);
  const src = "const L = require(" + JSON.stringify(path.join(__dirname, '..', 'live-check.js')) + ");" + (PLANTS[plant] || '') + `
    const mixed = ['page error: bundle aaaaaaaaaaaa under page bbbbbbbbbbbb', 'page error: go is not defined'];
    const o = { budget: 50, pause: 10 }; let n = 0;
    (async () => { const a = await L.unmixed(async () => (n++ ? [] : mixed), 'made up', o);
      const b = await L.unmixed(async () => mixed, 'made up', o);
      const c = await L.unmixed(async () => ['page error: a real one'], 'made up', o);
      process.stdout.write(JSON.stringify({ a, b, c })); process.exit(0); })();`;
  let r; try { r = JSON.parse(execFileSync(process.execPath, ['-e', src], { encoding: 'utf8', env: Object.assign({}, process.env, { LIVE_SITE: 'https://example.invalid/' }), timeout: 60000 }).split('\n').pop()); } catch (e) { return ['live-check unmixed did not run: ' + String(e.message).slice(0, 200)]; }
  const f = [];
  if (r.a.length) f.push('a look mixed once, then clean, still reports: ' + r.a.join(' | '));
  if (!(r.b.length === 1 && /versions still mixed/.test(r.b[0]))) f.push('a look mixed past the wait is not one "versions still mixed" fault: ' + r.b.join(' | '));
  if (r.c.join() !== 'page error: a real one') f.push('a real page error was not kept as it is: ' + r.c.join(' | '));
  return f; }
module.exports = { run, fail: 'live-check calls a deploy still spreading broken, or hides a real page error', pass: 'a mixed page is looked at again; a real page error is kept', breaks: [{ what: 'a mixed look taken as it came', p: 'blind' }] };
