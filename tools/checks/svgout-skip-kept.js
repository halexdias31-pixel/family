/* @family. — tools/checks/svgout-skip-kept.js EVERY SKIPPED ROW KEPT, WITH WHY (27 Dec: live, svg-out-26dec cut its skip list to the last 300, so
   past 300 the oldest were tried and skipped again each batch and the door's left never reached 0; no run said why). Runs the backend's
   svgOutSkipAdd_ over 700 made-up skips with a fake property store: all 700 read back, none twice, each property under 9 KB, the reasons
   counted by kind. Planted: the old cut to 300. because: should.now */
'use strict';
function faults(plant) {
  const props = {}, out = [];
  const B = require('../lib/backend-vm.js').load({ at: true, google: { PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) } } });
  const $ = c => B.$('(() => {' + c + '})()');
  if (plant && plant.code) $(plant.code);
  $('for (let i = 0; i < 700; i++) svgOutSkipAdd_("q" + i, "q" + i + (i % 2 ? " did not read back" : ": no picture could be kept @@12 of 40/41: x | y")); svgOutSkipAdd_("q5", "again");');
  const got = JSON.parse($('return JSON.stringify(svgOutSkip_());')), why = JSON.parse($('return JSON.stringify(svgOutWhy_());'));
  if (got.length !== 700 || new Set(got).size !== 700) out.push('the skipped rows did not all read back once (' + got.length + ' of 700)');
  Object.keys(props).forEach(k => { if (props[k].length > 9000) out.push(k + ' is over a property\'s size (' + props[k].length + ')'); });
  const n = Object.keys(why).map(k => why[k].n).sort().join(' ');
  if (!Object.keys(why).some(k => (why[k].at || [])[0] === '12 of 40/41: x | y')) out.push('where a serve-back first parted was not kept with its reason');
  if (n !== '350 350') out.push('the reasons were not counted by kind (' + n + ')');
  return out;
}
module.exports = { fail: 'a skipped svg-out row is lost or tried again, or no reason is kept', pass: 'every skipped svg-out row is kept once, with its reason counted',
  run: (t, tr, plant) => faults(plant),
  breaks: [{ what: 'the old cut to 300', code: 'const __s = svgOutSkip_; svgOutSkip_ = () => __s().slice(-300);' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('svgout-skip-kept: ' + x)); console.log('svgout-skip-kept: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
