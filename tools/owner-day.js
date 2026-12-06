#!/usr/bin/env node
/* @family. — tools/owner-day.js THE DAY PARTS, DERIVED (owner, 4 Dec: everybody's day starts at 00:00, local
   time, owner, 3 Dec: the day has equal parts). data/settings/settings.json ownerDay holds only { parts }; the one start is
   DAY_START (00:00, from the persons fact), the bounds are 24 h ÷ parts from it, and the night is the part 00:00 falls in (the first). tools/cards-gen.js puts the derived { bounds, night } into
   SHARED_SETTINGS.ownerDay; the Docket (js/shared-time.js) and the nightly jobs (backend/nightly.gs) read them; nothing types a bound.
   --prove: breaks the derivation each way and fails unless each break is caught. because: owner+persons (his night is one of his day parts) */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const DAY = 24 * 60, DAY_START = '00:00' /* because: persons (every person's day has 00:00 as its first time) */, hm = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'), mins = s => +s.slice(0, 2) * 60 + +s.slice(3);
/* THE ONE ROOT IS THE CYCLE'S LENGTH (owner, 6 Dec: cycleHours, 8 today): the parts of a day are 24 h ÷ it, so a day is not assumed to have 3. */
function derive(K) {
  if (K && K.cycleHours !== undefined) { const h = +K.cycleHours;
    if (!Number.isInteger(h) || h < 1 || h > 24 || 24 % h) throw new Error('settings.json ownerDay: cycleHours ' + K.cycleHours + ' does not divide the day (a cycle that does not is not yet drawn)');
    K = Object.assign({}, K, { parts: 24 / h }); delete K.cycleHours; }
  if (K && K.first !== undefined && K.first !== DAY_START) throw new Error('settings.json ownerDay: the day starts at ' + DAY_START + ' for every person, not ' + K.first);
  K = Object.assign({}, K, { first: DAY_START });
  if (!K || !/^\d\d:\d\d$/.test(K.first || '') || !Number.isInteger(K.parts) || K.parts < 1 || DAY % K.parts) throw new Error('settings.json ownerDay: { first: "HH:MM", parts: a whole divisor of 24 h } expected');
  const f = mins(K.first), len = DAY / K.parts, starts = Array.from({ length: K.parts }, (_, i) => (f + i * len) % DAY);
  const n = starts.findIndex(s => (DAY - s) % DAY < len || s === 0); /* the part 00:00 falls in */
  return { bounds: starts.map(hm).sort(), night: { starts: hm(starts[n]), ends: hm((starts[n] + len) % DAY) } };
}
function faults(K, got) {
  const out = []; let d; try { d = derive(K); } catch (e) { return [e.message]; }
  if (JSON.stringify(d) !== JSON.stringify(got)) out.push('SHARED_SETTINGS.ownerDay does not match its derivation: ' + JSON.stringify(got) + ' vs ' + JSON.stringify(d));
  return out;
}
function prove() {
  if (JSON.stringify(derive({ cycleHours: 8 })) !== JSON.stringify(derive({ parts: 3 }))) throw new Error('owner-day --prove: 8-hour cycles are not the three parts');
  let threw = false; try { derive({ cycleHours: 7 }); } catch (e) { threw = true; } if (!threw) throw new Error('owner-day --prove: a 7-hour cycle was drawn as if it divided the day');
  const d = derive({ parts: 3 });
  if (JSON.stringify(d) !== JSON.stringify({ bounds: ['00:00', '08:00', '16:00'], night: { starts: '00:00', ends: '08:00' } })) throw new Error('owner-day --prove: three parts did not give 00–08, 08–16, 16–24 with the night 00–08');
  if (derive({ parts: 1 }).night.starts !== '00:00') throw new Error('owner-day --prove: one part from midnight is not the night');
  if (!faults({ parts: 3 }, { bounds: ['06:00', '12:00', '18:00'], night: { starts: '21:00', ends: '06:00' } }).length) throw new Error('owner-day --prove: hand-typed bounds were not caught');
  if (!faults({ parts: 7 }, d).length) throw new Error('owner-day --prove: parts not dividing the day were not caught');
  if (!faults({ first: '05:00', parts: 3 }, d).length) throw new Error('owner-day --prove: a day start other than 00:00 was not caught');
  if (!faults({ first: '5am', parts: 3 }, d).length) throw new Error('owner-day --prove: a bad start was not caught');
}
if (require.main === module) {
  if (process.argv.includes('--prove')) prove();
  const K = require('./lib/one-settings.js').values().ownerDay || {};
  const f = faults(K, derive(K));
  if (f.length) { console.error(f.join('\n')); process.exit(1); }
  const d = derive(K); console.log('owner-day: ' + d.bounds.join(', ') + '; night ' + d.night.starts + '–' + d.night.ends);
}
module.exports = { derive, faults };
// @check --prove (tools/check.js runs it in CI)
