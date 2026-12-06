/* @family. — tools/checks/cycle-hours.js THE CYCLE'S LENGTH IS THE ONE ROOT (owner, 6 Dec: "one number, 8 hours today"): settings.json ownerDay
   holds cycleHours alone; the parts of a day, their bounds and the night are derived (tools/owner-day.js), and at 8 hours they are byte for byte
   today's (00:00, 08:00, 16:00; night 00:00–08:00). A length that does not divide the day is refused by name, never drawn wrong (not yet drawn). */
'use strict';
function faults(plant) {
  const out = [], D = require('../owner-day.js'), K = require('../lib/one-settings.js').values().ownerDay || {};
  const k = plant ? Object.assign({}, K, { cycleHours: 6 }) : K;
  if (Object.keys(K).filter(x => x !== 'because' && x !== 'sources').join() !== 'cycleHours') out.push('ownerDay holds more than the cycle length: ' + Object.keys(K).join(', '));
  const d = JSON.stringify(D.derive(k)), want = '{"bounds":["00:00","08:00","16:00"],"night":{"starts":"00:00","ends":"08:00"}}';
  if (d !== want) out.push('8-hour cycles are not today\'s parts: ' + d);
  let msg = ''; try { D.derive({ cycleHours: 7 }); } catch (e) { msg = e.message; } if (!/does not divide the day/.test(msg)) out.push('a 7-hour cycle was not refused by name');
  return out;
}
module.exports = { fail: 'the day parts are not derived from the cycle length', pass: 'cycleHours the one root; 8 h byte-identical to today; 7 h refused by name', run: (t, tr, p) => faults(p), breaks: [{ what: 'a 6-hour cycle' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('cycle-hours: ' + x)); console.log('cycle-hours: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
