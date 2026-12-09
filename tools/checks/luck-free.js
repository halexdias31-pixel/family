/* @family. — tools/checks/luck-free.js NO CHECK RESTS ON LUCK (owner, 9 Dec: flakes from the real date, a Wednesday, and an unprinted random):
   a check, the smoke test, the path walk or the page harness that reads the real clock (Date.now(), new Date() with nothing in it) or calls
   Math.random may do so only as often as tools/luck-ratchet.json allows that file; an entry above what the code has fails too, so the list
   only shrinks. A day the check means is a fixed one (site-browser `now`, backend-vm `at`); a random walk prints its seed (path-walk). */
'use strict';
const SCOPE = f => /^tools\/checks\/[^/]+\.js$/.test(f) || ['tools/smoke.js', 'tools/path-walk.js', 'tools/lib/site-browser.js'].indexOf(f) !== -1;
const count = t => { const c = String(t).replace(new RegExp('/\\*[\\s\\S]*?\\*/', 'g'), '');
  return { clock: (c.match(/\bDate\.now\(\)|\bnew Date\(\s*\)/g) || []).length, random: (c.match(/\bMath\.random\b/g) || []).length }; };
function run(text, tracked, plant) {
  const allow = JSON.parse(text('tools/luck-ratchet.json')).allow, out = [], files = tracked.filter(SCOPE).concat(plant ? Object.keys(plant.files) : []);
  const seen = {};
  files.forEach(f => { const n = count(plant && plant.files[f] != null ? plant.files[f] : text(f)), a = allow[f] || {}; seen[f] = n;
    ['clock', 'random'].forEach(k => { if (n[k] > (a[k] || 0)) out.push(f + ': ' + n[k] + ' ' + (k === 'clock' ? 'read(s) of the real clock' : 'Math' + '.random') + ', allowed ' + (a[k] || 0) + ' (hold the clock on a fixed day; seed and print a random walk)'); }); });
  if (!plant) Object.keys(allow).forEach(f => ['clock', 'random'].forEach(k => { const h = (seen[f] || {})[k] || 0; if ((allow[f][k] || 0) > h) out.push('tools/luck-ratchet.json allows ' + allow[f][k] + ' ' + k + ' for ' + f + ' but the code has ' + h + ': lower it'); }));
  return out;
}
module.exports = { run, breaks: [
  { what: 'a check reads the real day', files: { 'tools/checks/x-luck.js': 'const today = new Date' + '().toISOString().slice(0, 10);' } },
  { what: 'a check rolls an unseeded die', files: { 'tools/checks/x-luck.js': 'const pick = a => a[Math.floor(Math.' + 'random() * a.length)];' } }],
  fail: 'a check reads the real clock or a random number beyond tools/luck-ratchet.json', pass: 'no check reads the clock or a random beyond the shrinking allowlist' };
