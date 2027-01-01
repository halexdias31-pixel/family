/* @family. — tools/checks/walk-retired.js A RETIRED SOURCE'S PAPER LEAVES THE WALK'S HIDDEN FILE (1 Jan: 33 Physics & Maths Tutor sets,
   retired and offered nowhere, carried walk after walk and counted as faults): tools/walk-hidden.js drops every entry whose paper a retired
   source made, and keeps every other. Planted: retired entries kept; a live paper dropped. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [], root = path.join(__dirname, '../..');
  let src = fs.readFileSync(path.join(root, 'tools/walk-hidden.js'), 'utf8');
  if (p === 'kept') src = src.replace('dropped.forEach(pid => delete j.failed[pid]);', '');
  if (p === 'all') src = src.replace("retiredIds([{ paper_id: pid }], retired)", 'true');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'walk-retired-')), tool = path.join(root, 'tools', '.walk-retired-plant.js');
  try { fs.writeFileSync(tool, src); const ret = require('../lib/sources.js').load().retired()[0];
    fs.writeFileSync(path.join(dir, 'prev.json'), JSON.stringify({ failed: { ['P-' + ret + '-X']: { classes: ['no-marks'] }, 'P-AQA-1-2306-1': { classes: ['no-marks'] } }, slow: 0 }));
    execFileSync('node', [tool, path.join(dir, 'out.json'), path.join(dir, 'prev.json')], { stdio: 'pipe' });
    const f = JSON.parse(fs.readFileSync(path.join(dir, 'out.json'), 'utf8')).failed;
    if (f['P-' + ret + '-X']) out.push('a retired source\'s paper stays in the hidden file');
    if (!f['P-AQA-1-2306-1']) out.push('a paper of a source still offered left the hidden file');
  } catch (e) { out.push('tools/walk-hidden.js does not run: ' + String(e.message).split('\n')[0]); }
  finally { try { fs.unlinkSync(tool); } catch (e) { /* gone */ } fs.rmSync(dir, { recursive: true, force: true }); }
  return out;
}
module.exports = { run, fail: 'a retired source\'s papers are carried as faults', pass: 'a retired source\'s papers leave the walk\'s hidden file, the rest kept',
  breaks: [{ what: 'retired entries kept', p: 'kept' }, { what: 'a live paper dropped', p: 'all' }] };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length); o.forEach(x => console.error('walk-retired: ' + x));
  console.log('walk-retired: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
