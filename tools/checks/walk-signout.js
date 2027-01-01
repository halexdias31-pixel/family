/* @family. — tools/checks/walk-signout.js THE WALK'S SIGN-OUT ENDS THE TEST ACCOUNT EVERYWHERE (1 Jan: a run killed before its sign-out left its
   tokens open, and no later runner holds them): tools/live-check.js signOutAll, run in a sandbox with a made-up backend, signs out each token
   this run made and asks the last `everywhere`, so the account's sessions from any runner end. Planted: `everywhere` never asked. because: persons */
'use strict';
const vm = require('vm');
const PLANTS = { nowhere: t => t.replace('everywhere: last', 'everywhere: false') };
async function page(plant) { const fs = require('fs'), path = require('path'); let t = fs.readFileSync(path.join(__dirname, '../live-check.js'), 'utf8'); if (plant) t = PLANTS[plant](t);
  const a = t.indexOf('async function signOutAll()'); if (a < 0) return { err: 'tools/live-check.js: signOutAll not found' };
  const src = t.slice(a, t.indexOf('\n}', a) + 2), calls = [];
  const box = { TOKENS: ['tok-a', 'tok-b'], apiUrl: () => 'https://backend.example/exec', console: { log: () => {} }, Math,
    fetch: (u, o) => { const q = JSON.parse(o.body); calls.push(q); return Promise.resolve({ json: () => ({ success: true, ended: q.everywhere ? 5 : 1 }) }); } };
  vm.runInNewContext(src + '\nthis.go = signOutAll;', box); await box.go(); return { calls }; }
function run(read, tracked, P0) { const plant = P0 && (P0.p || P0);
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'nowhere' }])[plant === 'nowhere' ? 1 : 0];
  if (!g || g.error || g.err) return ['the sign-out did not run: ' + ((g && (g.error || g.err)) || '')];
  const calls = g.calls, out = [], ev = calls.filter(c => c.everywhere);
  if (calls.length !== 2 || calls.some(c => c.action !== 'signOut')) out.push('signOutAll did not sign out each token this run made (' + calls.length + ' calls)');
  if (ev.length !== 1) out.push('signOutAll asked `everywhere` ' + ev.length + ' times: the test account\'s sessions from other runners stay open');
  else if (calls[calls.length - 1].everywhere !== true) out.push('`everywhere` was not the last sign-out');
  return out; }
module.exports = { run, fail: 'the walk\'s sign-out leaves the test account signed in on other runners', pass: 'the walk signs out its tokens and the test account everywhere', breaks: [{ what: '`everywhere` never asked', p: 'nowhere' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
