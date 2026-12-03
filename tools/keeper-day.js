#!/usr/bin/env node
/* @family. — tools/keeper-day.js THE KEEPER'S DAY PARTS, DERIVED (owner, 3 Dec: his day has three equal parts, the first from 05:00; the last is
   his night). data/settings/settings.json keeperDay holds only that one fact ({ first, parts }); the bounds are 24 h ÷ parts from first, and his
   night is the part that holds rest: the one the day's turn (00:00) falls in. tools/cards-gen.js puts the derived { bounds, night } into
   SHARED_SETTINGS.keeperDay; the Docket (js/shared-time.js) and the nightly jobs (backend/nightly.gs) read them; nothing types a bound.
   --prove: breaks the derivation each way and fails unless each break is caught. because: keeper+persons (his night is one of his day parts) */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const DAY = 24 * 60, hm = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'), mins = s => +s.slice(0, 2) * 60 + +s.slice(3);
function derive(K) {
  if (!K || !/^\d\d:\d\d$/.test(K.first || '') || !Number.isInteger(K.parts) || K.parts < 1 || DAY % K.parts) throw new Error('settings.json keeperDay: { first: "HH:MM", parts: a whole divisor of 24 h } expected');
  const f = mins(K.first), len = DAY / K.parts, starts = Array.from({ length: K.parts }, (_, i) => (f + i * len) % DAY);
  const n = starts.findIndex(s => (DAY - s) % DAY < len || s === 0); /* the part 00:00 falls in */
  return { bounds: starts.map(hm).sort(), night: { starts: hm(starts[n]), ends: hm((starts[n] + len) % DAY) } };
}
function faults(K, got) {
  const out = []; let d; try { d = derive(K); } catch (e) { return [e.message]; }
  if (JSON.stringify(d) !== JSON.stringify(got)) out.push('SHARED_SETTINGS.keeperDay does not match its derivation: ' + JSON.stringify(got) + ' vs ' + JSON.stringify(d));
  return out;
}
function prove() {
  const d = derive({ first: '05:00', parts: 3 });
  if (JSON.stringify(d) !== JSON.stringify({ bounds: ['05:00', '13:00', '21:00'], night: { starts: '21:00', ends: '05:00' } })) throw new Error('keeper-day --prove: 05:00 in three did not give 05–13, 13–21, 21–05 with the night 21–05');
  if (derive({ first: '00:00', parts: 1 }).night.starts !== '00:00') throw new Error('keeper-day --prove: one part from midnight is not the night');
  if (!faults({ first: '05:00', parts: 3 }, { bounds: ['06:00', '12:00', '18:00'], night: { starts: '21:00', ends: '06:00' } }).length) throw new Error('keeper-day --prove: hand-typed bounds were not caught');
  if (!faults({ first: '05:00', parts: 7 }, d).length) throw new Error('keeper-day --prove: parts not dividing the day were not caught');
  if (!faults({ first: '5am', parts: 3 }, d).length) throw new Error('keeper-day --prove: a bad start was not caught');
}
if (require.main === module) {
  if (process.argv.includes('--prove')) prove();
  const K = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')).keeperDay || {};
  const f = faults({ first: K.first, parts: K.parts }, derive({ first: K.first, parts: K.parts }));
  if (f.length) { console.error(f.join('\n')); process.exit(1); }
  const d = derive(K); console.log('keeper-day: ' + d.bounds.join(', ') + '; night ' + d.night.starts + '–' + d.night.ends);
}
module.exports = { derive, faults };
// @check --prove (tools/check.js runs it in CI)
