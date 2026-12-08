/* @family. — tools/checks/worker-parity.js THE WORKER ANSWERS AS APPS SCRIPT DOES (owner, 8 Dec: the backend moves to Cloudflare Workers +
   D1, phase 1 built beside Apps Script; docs/cloudflare-plan.md). Runs tools/worker-test.js in its own process: the made-up Ledger copied into
   a local D1 (miniflare: no network, no Cloudflare account) and proven the same row for row; the front end's real calls made to the backend as
   Apps Script loads it and to the Worker, every reply the same; the two Ledgers the same after; a write on a changed Ledger refused. Planted: a
   row lost in the copy, the Worker on another day's clock, a write on a moved version let through. because: should.safe */
'use strict';
const path = require('path'), { spawnSync } = require('child_process');
function run(t, tr, plant) {
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'worker-test.js')], { encoding: 'utf8', timeout: 120000,
    env: Object.assign({}, process.env, { WORKER_TEST_PLANT: (plant && plant.plant) || '' }) });
  if (r.status === 0) return [];
  const said = String(r.stderr || '').split('\n').filter(l => /^worker: /.test(l)).map(l => l.slice(8));
  return said.length ? said.slice(0, 8) : ['tools/worker-test.js stopped: ' + String(r.stderr || r.error || '').slice(-400)];
}
module.exports = { run, fail: 'the Worker does not answer as Apps Script does, or its Ledger copy is not the same',
  pass: 'the Worker (miniflare + local D1) answers every recorded call as Apps Script does; the Ledger copy and the Ledgers after are the same row for row',
  breaks: [{ what: 'a row lost in the copy', plant: 'copy' }, { what: 'the Worker on another clock', plant: 'clock' }, { what: 'a write on a moved version let through', plant: 'race' }] };
