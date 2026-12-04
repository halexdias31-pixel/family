#!/usr/bin/env node
/* @family. — tools/live-check.js THE ONE LIVE LOOK AFTER A DEPLOY (audit 1 Dec, items 3 and 4): plain fetch and jsdom, no browser.
   .github/workflows/pages.yml runs it last: `node tools/live-check.js <sha> <stamp>`. It fails loudly (exit 1) unless, within a few minutes
   (the Pages edge caches for ten), the served commit.txt names the deployed sha and stamp.txt the stamp this build wrote; then the guest
   home screen paints in jsdom from the live files with no page error. The site's address is CNAME's. THEN THE ONE FINISH STEP (owner, 4 Dec:
   done is seen live): every screen walked again (tools/screen-walk.js, the same generated paths) on the data live serves now (tools/shape.js,
   no person in it) over this deployed build; any rule broken turns the run red. The walk is signed in by the fixture's accounts: no test
   keeper account's credentials exist in CI, so live's signed-in answers are not yet walked. because: word:keeper (the keeper answers for the site and is a person it should help) */
'use strict';
const fs = require('fs'), path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
const ROOT = path.join(__dirname, '..');
const SITE = 'https://' + fs.readFileSync(path.join(ROOT, 'CNAME'), 'utf8').trim() + '/';
const [sha, stamp] = process.argv.slice(2);
const wait = ms => new Promise(o => setTimeout(o, ms));
const get = f => fetch(SITE + f + '?_=' + Date.now(), { cache: 'no-store' }).then(r => (r.ok ? r.text() : '')).then(t => t.trim()).catch(() => '');

async function served() {
  let said = '';
  for (let i = 0; i < 30; i++) {
    const [s, c] = await Promise.all([get('stamp.txt'), get('commit.txt')]);
    said = 'served stamp ' + (s || '(none)') + ' commit ' + (c || '(none)');
    if (s === stamp && c === sha) return '';
    await wait(30000);
  }
  return 'live is not this deploy after 15 minutes: want stamp ' + stamp + ' commit ' + sha + ', ' + said;
}
async function home() {
  const errors = [], vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push(String((e && e.message) || e)));
  const dom = await JSDOM.fromURL(SITE + '?_=' + Date.now(), { runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc, beforeParse: w => { w.fetch = (u, o) => fetch(new URL(u, w.location.href), o); } });
  const w = dom.window;
  w.addEventListener('error', e => errors.push(String((e && e.message) || 'page error')));
  for (let i = 0; i < 40 && !(w.document.getElementById('s-stuff') || {}).innerHTML; i++) await wait(500);
  await wait(3000);
  const s = w.document.getElementById('s-stuff'), trouble = w.document.getElementById('boot-trouble');
  const out = [].concat(errors.map(e => 'page error: ' + e), !s || !s.innerHTML.trim() ? ['the home screen drew nothing'] : [],
    trouble ? ['the page says: ' + trouble.textContent.trim().slice(0, 200)] : []);
  w.close();
  return out;
}
/* walk(): the screens walked on live's data now; each broken rule a failure line. */
function walk() {
  const cp = require('child_process'), os = require('os'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shape-'));
  const env = { ...process.env, SITE_PAYLOAD: path.join(dir, 'payload.json') };
  try { cp.execFileSync(process.execPath, [path.join(ROOT, 'tools/shape.js'), dir], { cwd: ROOT, stdio: 'inherit' }); }
  catch (e) { return ['the live data could not be read for the walk']; }
  const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools/screen-walk.js')], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 26 });
  process.stdout.write(r.stdout || ''); process.stderr.write(r.stderr || '');
  return r.status === 0 ? [] : (r.stdout || '').split('\n').filter(l => /^  /.test(l)).map(l => 'walk: ' + l.trim()).concat(r.stdout ? [] : ['the walk did not run']).slice(0, 50).concat(r.status ? ['the screen walk on live data failed'] : []);
}
(async () => {
  if (!/^[0-9a-f]{7,40}$/.test(sha || '') || !/^[0-9a-f]{6,}$/.test(stamp || '')) { console.error('usage: live-check.js <sha> <stamp>'); process.exit(2); }
  const bad = [await served()].filter(Boolean);
  if (!bad.length) bad.push(...await home());
  if (!bad.length) bad.push(...walk());
  bad.forEach(b => console.error('live-check: ' + b));
  console.log('live-check: ' + (bad.length ? bad.length + ' failure(s)' : 'live is ' + sha.slice(0, 8) + ', stamp ' + stamp + ', home paints, every screen walked on live data'));
  process.exit(bad.length ? 1 : 0);
})();
