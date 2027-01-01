/* @family. — tools/checks/maths-steps.js ONE MATHS WEB (owner, 1 Jan): data/web/maths.json, the maths steps of the one tree, is exactly the
   derived maths web the Finder shows (tools/maths-web-steps.js over tools/lib/maths-derive.js), never a hand-written second web.
   Planted: a hand-written step added to the file; a derived step's words edited by hand. because: owner */
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..');
function faults(read, plant) {
  const MS = require('module').createRequire(path.join(ROOT, 'tools', 'x.js'))('./maths-web-steps.js');
  let have = ''; try { have = read(MS.OUT); } catch (e) { return [MS.OUT + ' is missing']; }
  if (plant === 'hand') { const J = JSON.parse(have); J.steps.push({ claim: 'A hand-written step.', on: J.steps[0].claim, rule: 'given' }); have = JSON.stringify(J, null, 1) + '\n'; }
  if (plant === 'edit') have = have.replace('"Adding: ', '"Adding, by hand: ');
  return have === MS.text() ? [] : [MS.OUT + ' is not the derived maths web: run node tools/maths-web-steps.js'];
}
module.exports = { fail: 'data/web/maths.json is not the derived maths web', pass: 'one maths web: data/web/maths.json is the derived web, nothing hand-written',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a hand-written maths step', p: 'hand' }, { what: 'a derived step edited by hand', p: 'edit' }] };
if (require.main === module) { const fs = require('fs'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const o = faults(read), missed = module.exports.breaks.filter(b => !faults(read, b.p).length);
  o.concat(missed.map(b => 'plant not caught: ' + b.what)).forEach(x => console.error('maths-steps: ' + x));
  console.log('maths-steps: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
