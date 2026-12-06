/* @family. — tools/checks/docket-lessons.js EVERY LESSON IN THE WEEK AHEAD IS ON THE DOCKET (owner, 6 Dec: Monday's new lessons, the daily
   sessions and Wednesday's were missing; a lesson showed only its next date): on a made-up child's page (jsdom, the clock held on Sunday 6 Dec
   2026), lessons of the owner's shapes: weekly from tomorrow (not yet begun), weekdays with a cancelled date, and a list of dates. Each
   occurrence in the next seven days is its own row, the cancelled one is not, and none is drawn twice. The page runs in a child process. */
'use strict';
const { spawnSync } = require('child_process');
const LS = [
  { id: 'L-mon', start: '2026-12-07T18:30', rrule: 'FREQ=WEEKLY;BYDAY=MO', end: '2026-12-18', subject: 'Maths', title: 'Lesson Maths' },
  { id: 'L-week', start: '2026-11-30T09:30', rrule: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', exdate: ['2026-12-07T09:30'], end: '2026-12-18', subject: 'English', title: 'Lesson English' },
  { id: 'L-dates', start: '2026-12-09T13:15', rrule: '', dates: ['2026-12-09T13:15', '2026-12-20T13:15'], end: '2026-12-20', subject: 'Science', title: 'Lesson Science' }];
const WANT = { 'L-mon': ['2026-12-07T18:30'], 'L-week': ['2026-12-08T09:30', '2026-12-09T09:30', '2026-12-10T09:30', '2026-12-11T09:30'], 'L-dates': ['2026-12-09T13:15'] };
async function page(plant) {
  const SB = require('../lib/site-browser.js'), NOW = Date.UTC(2026, 11, 6, 12, 0);
  const answer = q => (q.action === 'lessons' ? { success: true, lessons: LS.map(l => Object.assign({ kind: 'lesson', minutes: 60, tutorId: 'P002', learnerId: 'P-E1', learners: ['P-E1'], from: l.start.slice(0, 10), as: 'self' }, l)) } : null);
  const js = plant ? t => t.replace('occ = o.length ? tickIso_(o[o.length - 1]) : f != null ? tickIso_(f) : null;', 'occ = o.length ? tickIso_(o[o.length - 1]) : null;') : undefined;
  const pg = await SB.open({ as: 'child', at: '#kindLabel=Docket', answer, js, now: NOW, timeout: 60000 });
  await pg.waitForTimeout(1500);
  const rows = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff article[data-k]')].map(e => e.getAttribute('data-k')).filter(k => /^habit:[a-z]+:L-/.test(k)));
  await pg.close(); SB.closeAll && SB.closeAll(); return rows;
}
function faults(plant) {
  const r = spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant }), encoding: 'utf8', timeout: 170000 });
  let rows; try { rows = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  const out = [], seen = {};
  rows.forEach(k => { seen[k] = (seen[k] || 0) + 1; });
  Object.keys(seen).filter(k => seen[k] > 1).forEach(k => out.push(k + ' drawn ' + seen[k] + ' times'));
  Object.keys(WANT).forEach(id => WANT[id].forEach(at => { if (!rows.some(k => k.indexOf(':' + id + '@') !== -1 && k.endsWith(at)) && !rows.some(k => k.indexOf(':' + id + '@') !== -1 && /@(once)?$/.test(k) && WANT[id].length === 1)) out.push(id + ' on ' + at + ' is not on the Docket'); }));
  if (rows.some(k => k.endsWith('2026-12-07T09:30'))) out.push('the cancelled weekday lesson is on the Docket');
  return out.length ? out.concat(['rows: ' + JSON.stringify(rows).slice(0, 400)]) : out;
}
module.exports = { fail: 'a lesson in the week ahead is missing from the Docket', pass: 'every lesson occurrence of the week ahead is its own row, the cancelled one not, none twice',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'a lesson not yet begun has no key' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o)); process.exit(0); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('docket-lessons: ' + x)); console.log('docket-lessons: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
