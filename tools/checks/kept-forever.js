/* @family. — tools/checks/kept-forever.js EVERYTHING IS KEPT FOREVER, FOR NOW (owner, 9 Dec, data/settings/owner.json decisions): attempts,
   done marks and messages (the submissions tab, a task's replies) are never purged. The only time-based deletes are the 30-day purge of
   deleted items (backend/items.gs deletedPurge_, which takes only rows whose `deleted` is old) and the trim of health events
   (settings.json storeTrim: health alone); no other backend line cuts a row of the submissions or a reply.
   Planted: attempts in the trim; a purge of submissions; the deleted purge taking any old row. because: should.safe+persons */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..');
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const LOGS_ONLY = ['health'];
/* a file's code without its block comments (what a line says is not what it does). */
const code = t => t.split('/*').map((x, i) => (i ? x.slice(x.indexOf('*/') + 2) : x)).join(''); /* the kinds a trim may take: logs, never a person's work */
function faults(plant) {
  plant = plant || {};
  const out = [], v = x => (x && x.value !== undefined ? x.value : x);
  const trim = plant.trim || v(require(path.join(ROOT, 'data/settings/settings.json')).storeTrim) || {};
  Object.keys(trim).filter(k => LOGS_ONLY.indexOf(k) < 0).forEach(k => out.push('settings.json storeTrim trims ' + k + ' (only logs may be trimmed: ' + LOGS_ONLY.join(', ') + ')'));
  const items = plant.items || rd('backend/items.gs'), pm = /function deletedPurge_\([\s\S]*?\n\}/.exec(items);
  if (!pm || !/\.filter\(it => deletedOld_\(it\.data\[DELETED_F\], now\)\)/.test(pm[0])) out.push('the 30-day purge (backend/items.gs deletedPurge_) does not take deleted items alone');
  const files = fs.readdirSync(path.join(ROOT, 'backend')).filter(f => /\.gs$/.test(f) && f.indexOf('access-job-') !== 0 && f !== 'constants.gs' && f !== 'cards-gen.gs');
  files.forEach(f => { const t = (plant.file && plant.file[0] === f ? plant.file[1] : rd('backend/' + f)); 
    code(t).split('\n').forEach((l, i) => { if (/(delRow|tabCut_|deleteRows?)\(/.test(l) && /entries|submissions|replies|messages|attempt/i.test(l)) out.push('backend/' + f + ':' + (i + 1) + ' cuts attempts or messages: ' + l.trim().slice(0, 120)); }); });
  return out;
}
module.exports = { code, fail: 'an attempt, done mark or message can be purged', pass: 'attempts, done marks and messages are kept forever; only deleted items (30 days) and health logs go',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'attempts in the trim', trim: { health: 'at', attempt: 'at' } }, { what: 'a purge of submissions', file: ['nightly.gs', 'function x() { tabCut_(read(TAB.entries).sheet, [2]); }'] },
    { what: 'the deleted purge taking any old row', items: rd('backend/items.gs').replace('.filter(it => deletedOld_(it.data[DELETED_F], now))', '.filter(it => it.data)') }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('kept-forever: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) console.error('kept-forever: break not caught: ' + b.what); });
  console.log('kept-forever: ' + (f.length ? 'FAIL' : 'ok')); process.exit(f.length ? 1 : 0); }
