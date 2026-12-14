/* @family. — tools/checks/subjects-derived.js THE SUBJECT LIST AND ITS ORDER FROM THE REGISTER (derive, 6 Dec: data/settings/owner.json): js/shared.js
   SUBJECTS.list is the Ofqual register's subjects with the DfE curriculum's and the off-ladder sources' (settings.json subjectsRegister),
   A–Z, nothing added by hand; and no hand-written file types a list of subjects of its own (taxonomy.json's Science, the DfE's three sciences,
   is the curriculum's grouping and its one exception). because: should.once */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function faults(plant) {
  const out = [], snap = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')).subjectsRegister.value;
  const shared = fs.readFileSync(path.join(ROOT, 'js/shared-subjects.js'), 'utf8'), m = /const SUBJECTS = (\{.*?\});?\n/.exec(shared);
  if (!m) return ['js/shared-subjects.js has no SUBJECTS (run the fast build)'];
  let list = JSON.parse(m[1]).list; if (plant && plant.added) list = list.concat('Hand Picked'); if (plant && plant.moved) list = list.slice(-1).concat(list.slice(0, -1));
  const reg = new Set(Object.keys(snap.subjects).concat(snap.dfe || [], (snap.offLadder || []).map(o => o.subject)).map(s => s.toLowerCase()));
  list.filter(s => !reg.has(s.toLowerCase())).forEach(s => out.push('SUBJECTS lists ' + s + ', which no register or curriculum source names'));
  const az = list.slice().sort(); if (JSON.stringify(az) !== JSON.stringify(list)) out.push('SUBJECTS is not in A–Z order (an order typed by hand)');
  const subs = new Set([...reg]), typed = [];
  const scan = (o, p) => { if (Array.isArray(o)) { if (o.length >= 3 && o.every(x => typeof x === 'string' && subs.has(x.toLowerCase())) && p !== 'settings.json.taxonomy.value.Science.subjects') typed.push(p); o.forEach((v, i) => scan(v, p + '[' + i + ']')); }
    else if (o && typeof o === 'object') Object.keys(o).forEach(k => scan(o[k], p + '.' + k)); };
  const dir = path.join(ROOT, 'data/settings');
  /* AN ENTRY GEN FILLS FROM A FETCHED CARD IS NOT HAND-TYPED (tools/lib/one-settings.js genFilled); every other entry is scanned as typed. */
  const genFilled = require('../lib/one-settings.js').genFilled(JSON.parse(fs.readFileSync(path.join(dir, 'settings.json'), 'utf8')));
  fs.readdirSync(dir).filter(f => /\.json$/.test(f)).forEach(f => { let j; try { j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (e) { return; } if (/GENERATED/.test(String(j._about || ''))) return;
    if (f === 'settings.json') { if (plant && plant.typed) j.planted = { value: ['Biology', 'Chemistry', 'Physics'] }; Object.keys(j).filter(k => !genFilled.has(k)).forEach(k => scan(j[k], f + '.' + k)); } else scan(j, f); });
  typed.forEach(p => out.push(p + ' types a list of subjects (the register says them)'));
  return out;
}
module.exports = { fail: 'a subject list or order is typed by hand', pass: 'the subjects are the register\'s and the curriculum\'s, A–Z, none typed by hand',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'a subject added by hand', added: true }, { what: 'a subject put first by hand', moved: true }, { what: 'a subject list typed by hand in a settings entry no card fills', typed: true }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('subjects-derived: ' + x)); console.log('subjects-derived: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
