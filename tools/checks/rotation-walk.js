/* @family. — tools/checks/rotation-walk.js EVERY HOUR OF A WEEK, THE SAME TASKS (owner, 9 Dec: his special lists become ordinary tasks;
   behaviour identical; 10 Dec: food and exercise are notes, no picking engine). The anonymised owner Docket (tools/fixtures/owner-docket.js)
   as food-notes-10dec left it (tools/fixtures/rotation-cell.json, made-up food and exercise rows as notes), read at every hour from 1 to 9 Dec 2026: each task's id, title and its count (no reading passage: reading stops cycling,
   owner 11 Dec). The whole walk must hash to tools/fixtures/rotation-walk.sha256 (re-recorded once on 10 Dec, when the food and exercise
   columns went, with the owner's approval; the reading column unchanged; re-recorded again on 11 Dec when the reading column went, owner's decision), so every later step proves it changed nothing.
   `node tools/checks/rotation-walk.js --lines` prints the walk. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const HASH = path.join(__dirname, '..', 'fixtures', 'rotation-walk.sha256');
function lines(plant) {
  const B = require('../lib/backend-vm.js').load({ at: true }), $ = c => B.$('(() => {' + c + '})()');
  /* THE DOCKET AS FOOD-NOTES-10DEC LEFT IT (tools/fixtures/rotation-cell.json: the anonymised fixture, food and exercise as notes, frozen once that job was proven live). */
  const cell = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'rotation-cell.json'), 'utf8'));
  if (plant && plant.code) $(plant.code);
  return JSON.parse($('const cell = ' + JSON.stringify(cell) + ', out = [], E = taskRead_(cellOf_(cell).lists[0].tasks);'
    + ' for (let d = 1; d <= 9; d++) for (let h = 0; h < 24; h++) { const now = "2026-12-0" + d + " " + String(h).padStart(2, "0") + ":30";'
    + ' E.forEach((x, i) => { out.push([now, x.id || x.title, x.title, tickCount_(x, now)].join(" | ")); }); }'
    + ' return JSON.stringify(out);'));
}
const hashOf = L => crypto.createHash('sha256').update(L.join('\n')).digest('hex') + ' ' + L.length;
function faults(plant) {
  const L = lines(plant), got = hashOf(L), want = fs.readFileSync(HASH, 'utf8').trim();
  if (!L.length) return ['the walk is empty'];
  return got === want ? [] : ['the walk hashes to ' + got + ', not ' + want + ' (worked out before the rotations moved)'];
}
module.exports = { fail: 'a task, its order or its count moved in the hourly walk', pass: 'every hour of nine days reads the same tasks and counts',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'a task counted wrong', code: 'const __t = tickCount_; tickCount_ = (x, now) => x.unit === "hour" ? 0 : __t(x, now);' }] };
if (require.main === module) {
  if (process.argv[2] === '--lines') { lines(null).forEach(l => console.log(l)); process.exit(0); }
  if (process.argv[2] === '--hash') { console.log(hashOf(lines(null))); process.exit(0); }
  const f = faults(); f.forEach(x => console.error('rotation-walk: ' + x)); console.log('rotation-walk: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
