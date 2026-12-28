/* @family. — tools/checks/no-lesson.js THERE IS NO LESSON KIND (owner, 13 Dec, restated: "a lesson is just a task with people and money
   involved"; any task can have a price, a place and people). lesson-tasks-13dec wrote every lesson row as a task (proven live); since then no
   kind `lesson` is declared (data/settings/kinds.json, schema.json), no code asks for one, and no code reads a lesson-only field (a lesson's
   tutorId, payerId, learners, agreement or agreementId, the lesson fetch; the price engine's own per-session amounts are a booking quote's, not a lesson's). Comments aside.
   Planted: a lesson kind declared; a reader of a lesson's tutor put back. because: should.once */
'use strict';
const ST = require('../lib/schema-text.js');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..');
const KIND_RE = /\bkind\s*(?:===?|!==?)\s*['"`]lesson['"`]|\bkind\s*:\s*['"`]lesson['"`]|['"`]lesson:fetch['"`]|\bpostLessons_\b|\ballLessons_\b|\btickLesson_\b/;
const FIELD_RE = /\.(?:tutorId|payerId|learners|agreementId|agreement)\b|\[['"`](?:tutorId|payerId|learners|agreementId)['"`]\]/;
/* every source file the site and backend run (generated copies aside: the build writes them from what is checked here). */
const files = tracked => (tracked || require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n')).filter(f => /^backend\/[^/]+\.gs$|^js\/[^/]+\.js$/.test(f) && ['backend/constants.gs', 'js/core.js', 'js/kinds.js'].indexOf(f) === -1);
function faults(read, plant, tracked) {
  const out = [], strip = t => t.replace(require('../lib/gen.js').COMMENT_RE, ' ');
  files(tracked).forEach(f => { let t; try { t = read(f); } catch (e) { return; } if (plant && plant.file === f) t = plant.edit ? plant.edit(t) : t.replace(plant.find, plant.put);
    const s = strip(t), k = s.match(KIND_RE), d = s.match(FIELD_RE);
    if (k) out.push(f + ' still asks for a lesson: ' + k[0]); if (d) out.push(f + ' still reads a lesson-only field: ' + d[0]); });
  ['data/settings/schema.json'].forEach(f => { let t = read(f); if (plant && plant.file === f) t = plant.edit ? plant.edit(t) : t.replace(plant.find, plant.put);
    const j = Object.assign({}, JSON.parse(t), JSON.parse(t).model); /* the schema with its model's kinds (tools/lib/kinds-text.js) */ ['kinds', 'stored'].forEach(g => { if (j[g] && j[g].lesson) out.push(f + ' still declares a lesson ' + (g === 'stored' ? 'stored kind' : 'kind')); }); });
  return out;
}
module.exports = { fail: 'a lesson kind or a lesson-only field is back', pass: 'no lesson kind declared or asked for, and no lesson-only field read: a lesson is a task',
  run: (read, tr, p) => faults(read, p, tr),
  breaks: [{ what: 'a lesson kind declared', file: 'data/settings/schema.json', edit: t => ST.edit(t, j => ST.first(j.stored, 'lesson', { say: 'planted' })) },
    { what: 'a reader of a lesson\'s tutor put back', file: 'backend/booking-tutors.gs', find: 'const tasksWith_ = id =>', put: 'const tutorOf_ = x => x.tutorId; const tasksWith_ = id =>' }] };
if (require.main === module) { const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), f = faults(rd, null); f.forEach(x => console.error('no-lesson: ' + x)); console.log('no-lesson: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
