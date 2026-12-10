/* @family. — tools/checks/one-activity.js ONE ACTIVITY TABLE (owner, 10 Dec): everything said of an activity (its store, tab, prefix, shelf,
   facets, how its body is drawn) is said in kinds.json `activities`, once. A second table of activities anywhere in kinds.json (a `library`
   block, a `details.activity`, any other key named activity or activities holding activities by name) fails, and so does an activity said by
   a kind. Planted: details.activity back; a library block back. because: should.once */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function faults(plant) {
  const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/kinds.json'), 'utf8')), out = [];
  if (plant && plant.edit) plant.edit(j);
  if (!j.activities || typeof j.activities !== 'object') return ['kinds.json has no `activities` table'];
  const names = Object.keys(j.activities).filter(k => k !== 'say');
  /* every other object in kinds.json: one keyed activity/activities, or `library`, holding an entry named as an activity, is a second table */
  const walk = (o, at) => { if (!o || typeof o !== 'object') return;
    Object.keys(o).forEach(k => { const v = o[k], here = at + '.' + k;
      if (v && typeof v === 'object' && !Array.isArray(v) && /^(activity|activities|library)$/.test(k) && here !== '.activities') {
        const inner = v.activities && typeof v.activities === 'object' ? v.activities : v;
        const twice = Object.keys(inner).filter(n => n !== 'say' && inner[n] && typeof inner[n] === 'object' && !Array.isArray(inner[n]));
        if (twice.length) out.push('kinds.json' + here + ' is a second activity table (' + twice.slice(0, 4).join(', ') + '): say it in `activities`'); }
      if (here !== '.activities') walk(v, here); }); };
  walk(j, '');
  names.forEach(n => { if ((j.kinds || {})[n] && (j.kinds[n].draw || j.kinds[n].store)) out.push('the kind ' + n + ' says what its activity says'); });
  return out;
}
module.exports = { fail: 'every activity is said once, in kinds.json `activities`', pass: 'one activity table: kinds.json `activities` (no library block, no details.activity)',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'details.activity back', edit: j => { j.details.activity = { chess: { draw: 'chessBoard_', shelf: 'chess' } }; } },
    { what: 'a library block back', edit: j => { j.library = { activities: { question: { shelf: 'learn' } } }; } }] };
if (require.main === module) { const f = faults(); f.forEach(y => console.error('one-activity: ' + y)); console.log('one-activity: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
