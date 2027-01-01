/* @family. — tools/checks/quota-today.js TODAY'S COUNTS SERVED AS THEY STAND (1 Jan: the day's fetches spent again by 10:45, and `?quota=1`
   served only the night's report, so nothing named the spender that day). backend's vm: doGet `?quota=today` answers QUOTA_USE, each
   host's fetches in it. Planted: the ask not answered. because: should.now */
'use strict';
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', 'backend', f), 'utf8');
function run(t, tracked, plant) {
  const props = { QUOTA_USE: JSON.stringify({ '2027-01-01': { fetches: 3, 'fetch a.example': 3 } }), QUOTA_REPORT: '{"fetches":0.1}' };
  const B = require('../lib/backend-vm.js').load({ console: { log() {}, warn() {}, error() {} }, src: plant ? plant.src() : {}, google: {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty() {}, getProperties: () => props }) } } });
  const out = []; let got = ''; try { got = String(B.$('quotaUseRaw_()')); } catch (e) { return ['quotaUseRaw_ threw: ' + e.message]; }
  if (!/fetch a\.example/.test(got)) out.push('today\'s counts by host are not what quotaUseRaw_ serves: ' + got.slice(0, 120));
  const dg = (plant && plant.src()['doget.gs']) || R('doget.gs');
  if (!/if \(S\(p\.quota\) === 'today'\) return jsonRaw_\(quotaUseRaw_\(\)\);/.test(dg)) out.push('doGet does not answer ?quota=today with them');
  return out;
}
module.exports = { run, fail: "today's counts are not served", pass: "?quota=today serves today's counts by host",
  breaks: [{ what: 'the ask not answered', src: () => ({ 'doget.gs': R('doget.gs').replace("if (S(p.quota) === 'today') return jsonRaw_(quotaUseRaw_());", '') }) }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('quota-today: ' + x)); const m = module.exports.breaks.filter(b => !run(null, null, b).length); m.forEach(b => console.error('quota-today: break not caught: ' + b.what)); console.log('quota-today: ' + (o.length || m.length ? 'FAIL' : 'ok')); process.exit(o.length || m.length ? 1 : 0); }
