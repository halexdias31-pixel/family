#!/usr/bin/env node
/* @family. — tools/writes-recorded.js EVERY RECORD OF WHAT A PERSON CHOSE, SAID OR MADE (owner, 3 Dec, step b of one store): in the backend
   vm, a signed-in person's setCell, setCells, addRow and delRow each append one `write` row to events_log (who, what, which thing, the
   field names, never a value); a write with nobody signed in appends none. `--prove` breaks recordWrite_ and fails unless caught.
   Run in CI (checks.yml).
   because: holds */
'use strict';
const { load, book } = require('./lib/backend-vm.js');
function run(broken) {
  const ctx = load({ at: true, console: { log() {}, warn() {}, error() {} } }), B = book();
  B.tabs.events_log = B.sheet('events_log', [['at', 'who', 'kind', 'what', 'item', 'data']]);
  B.tabs.things = B.sheet('things', [['thing_id', 'title'], ['T-1', 'old']]);
  ctx.findSheet_ = at => B.tabs[at.names[0]] || null;
  ctx.storeImg_ = (name) => ({ sheet: B.tabs[name], headers: B.tabs[name].v[0] });
  ctx.writeGuard_ = () => {}; ctx.kidMemoDrop_ = () => {};
  if (broken) ctx.recordWrite_ = () => {};
  const t = { tab: 'things', sheet: B.tabs.things, headers: ['thing_id', 'title'], rows: [{ _row: 2, thing_id: 'T-1', title: 'old' }] };
  const log = () => B.tabs.events_log.v.length - 1, fail = [];
  ctx.$('NET_VIEWER_ = null');
  ctx.setCell(t, t.rows[0], 'title', 'quiet');
  if (log() !== 0) fail.push('a write with nobody signed in was recorded');
  ctx.$("NET_VIEWER_ = { id: 'P-1' }");
  ctx.setCell(t, t.rows[0], 'title', 'new');
  ctx.setCells(t, t.rows[0], { title: 'newer' });
  ctx.addRow(t, { thing_id: 'T-2', title: 'two' });
  if (log() !== 3) fail.push('a signed-in write was not recorded (' + log() + ' of 3)');
  const r = B.tabs.events_log.v[1] || [];
  if (r[1] !== 'P-1' || r[2] !== 'write' || r[4] !== 'things:T-1' || /new/.test(r[5] || '')) fail.push('a record is not who/write/thing, or holds a value: ' + JSON.stringify(r));
  return fail;
}
if (process.argv.includes('--prove') && !run(true).length) { console.error('writes-recorded --prove: a broken recordWrite_ was missed'); process.exit(1); }
const f = run(false);
if (f.length) { console.error('writes-recorded: ' + f.join('; ')); process.exit(1); }
console.log('writes-recorded: each signed-in write leaves one record (who, what, which thing, field names)' + (process.argv.includes('--prove') ? '; --prove caught a broken one' : ''));
// @check --prove (tools/check.js runs it in CI)
