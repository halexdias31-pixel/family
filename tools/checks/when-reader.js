/* @family. — tools/checks/when-reader.js ONE READER OF WHEN (owner, 9 Dec: a task's due date and a lesson's time are the same field): no file
   of js/ or backend/ reads a task's time by its old names (`.start`, `.dates`, `.date`, `.due`, or ['start'] and the like) except through
   js/shared-time.js whenRead_: the reader itself (its fallback, until when-one-9dec is proven) and what it hands back (`whenRead_(x).start`, or
   a name it was given on the same line or a line held below). Each other `.start` and the like is named below with why it is not a task's
   time. The old one-off jobs (backend/access-job-*.gs) read the shapes of their own day and are not looked at. Planted: a second time field
   read outside the one reader. because: should.once */
'use strict';
const OLD = /(?:\.|\[['"])(start|dates|date|due)\b(?!\s*\()/g;
/* WHAT HOLDS A WHEN READ BY whenRead_ (its result), and the other names whose `.start` and the like are not a task's time. */
const OK_ = {
  w: 'whenRead_\'s answer', xw: 'whenRead_\'s answer', keep: 'whenRead_\'s answer (whenLost_)', sd: 'whenRead_\'s dates',
  v: 'a when being checked for its form (whenOk_)',
  body: 'a request\'s own words (what a booking form sent), not a stored task', plan: 'lessonPlanPure_\'s answer (its dates), not a task',
  rule: 'a clash rule naming its fields (js/shared-forms.js)', WAIT: 'the store\'s wait state (js/store.js)', l: 'a card line\'s declaration (`date: true`)',
  groups: 'a kind page\'s column groups (constants.gs DATE_COLS)' };
/* THE ONE STORAGE FALLBACK besides the reader: a lesson row's old `time.start` (store-lessons.gs), until when-one-9dec is proven. */
const FILE_OK_ = { 'backend/store-lessons.gs': { t: 'a lesson row\'s time part on its old name (the storage fallback)', o: 'the lesson given that old value, for whenRead_\'s fallback' } };
function faults(read, tracked, plant) {
  const out = [], files = tracked.filter(f => f.split('/').length === 2 && ((f.startsWith('js/') && f.endsWith('.js')) || (f.startsWith('backend/') && f.endsWith('.gs') && !f.startsWith('backend/access-job-'))));
  if (!files.includes('js/shared-time.js')) return ['js/shared-time.js is not tracked'];
  files.forEach(f => {
    let src = read(f); if (plant && plant.file === f) src += '\n' + plant.add;
    const L = src.split('\n');
    /* the reader and writer themselves: from `function whenRead_` to the end of whenWrite_. */
    const a = f === 'js/shared-time.js' ? L.findIndex(l => /^function whenRead_\(/.test(l)) : -1, b = a >= 0 ? L.findIndex((l, i) => i > a && /^const whenOk_ = /.test(l)) : -1;
    if (f === 'js/shared-time.js' && (a < 0 || b < 0)) out.push('js/shared-time.js has no whenRead_ ... whenOk_ block');
    L.forEach((line, i) => {
      if (i >= a && i < b && a >= 0) return;
      const code = line.replace(/\/\*.*?\*\//g, '').replace(/\/\/.*$/, '').replace(/'(?:[^'\\]|\\.)*'(?!\])/g, "''");
      let m; OLD.lastIndex = 0;
      while ((m = OLD.exec(code))) {
        const before = code.slice(0, m.index), who = (/([A-Za-z_$][\w$]*)\s*$/.exec(before.replace(/\)\s*$/, ')')) || [])[1] || '';
        if (/whenRead_\([^()]*(\([^()]*\))*[^()]*\)\s*$/.test(before)) continue; /* whenRead_(x).start */
        if (OK_[who] || (FILE_OK_[f] || {})[who]) continue;
        out.push(f + ':' + (i + 1) + ' reads `' + (who || '?') + m[0] + '` outside the one reader (js/shared-time.js whenRead_): ' + line.trim().slice(0, 120));
      }
    });
  });
  return out;
}
module.exports = { fail: 'a task\'s time is read by an old name outside the one reader', pass: 'every task and lesson time in js/ and backend/ is read through whenRead_',
  run: (read, tracked, p) => faults(read, tracked, p),
  breaks: [{ what: 'a second time field read outside the one reader', file: 'js/learn.js', add: 'const whenTwo_ = x => x.due || x.start;' },
    { what: 'an old name read by its key', file: 'backend/booking.gs', add: 'const whenKey_ = it => it["dates"];' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const tracked = require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(f => f && fs.existsSync(path.join(ROOT, f))).concat(['backend/access-job-whenOne9Dec.gs']);
  const f = faults(read, tracked); f.forEach(x => console.error('when-reader: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(read, tracked, b).length) { f.push(b.what); console.error('when-reader: planted break not caught: ' + b.what); } });
  console.log('when-reader: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
