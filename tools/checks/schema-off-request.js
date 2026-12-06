/* @family. — tools/checks/schema-off-request.js NO PERSON WAITS ON THE SHEET'S SCHEMA (owner, 6 Dec: the first open after a deploy took 20 s):
   a page load with the sheet behind the code (backend/doget.gs getCatchUp_) never reads the tabs' headers (schemaGaps); setup does it, in its
   own trigger (setup.gs schemaStamp_), stamping the version only when nothing is missing. Run as the backend runs (tools/lib/backend-vm.js). because: should.now */
'use strict';
function faults(plant) {
  const props = { SCHEMA_VERSION: 'old' }, out = [];
  const B = require('../lib/backend-vm.js').load({ at: true, google: { PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; }, getProperties: () => props, deleteProperty: k => { delete props[k]; } }) } } });
  const $ = c => B.$('(() => {' + c + '})()');
  $('globalThis.__gaps = 0; const __g = schemaGaps; schemaGaps = () => { __gaps++; return globalThis.__missing ? { people: ["x"] } : {}; };');
  if (plant && plant.code) $(plant.code);
  $('getCatchUp_({}, () => null);');
  if ($('return __gaps;')) out.push('a page load read the schema (' + $('return __gaps;') + ' times)');
  $('globalThis.__missing = true;'); if ($('return schemaStamp_();') !== 'behind' || props.SCHEMA_VERSION !== 'old') out.push('setup stamped a sheet with gaps');
  $('globalThis.__missing = false;'); if ($('return schemaStamp_();') !== 'stamped' || props.SCHEMA_VERSION === 'old') out.push('setup did not stamp a sheet with none');
  return out;
}
module.exports = {
  fail: 'a page load waits on the schema', pass: 'the schema is checked in setup, never on a page load',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the schema read on the request again', code: 'const __c = getCatchUp_; getCatchUp_ = (p, a) => { schemaGaps(); return __c(p, a); };' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('schema-off-request: ' + x)); console.log('schema-off-request: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
