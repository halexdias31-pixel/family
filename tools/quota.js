#!/usr/bin/env node
/* @family. — tools/quota.js HOW CLOSE TO GOOGLE'S LIMITS (owner, 30 Nov). Reads the backend's `?quota=1` (backend/nightly.gs quotaReport_,
   written late each day: emails, trigger runtime, URL fetches as % of the daily limits; Ledger cells as % of the 10M cap), prints it, and
   warns at 80% or more. Never fails the run: a limit is a warning, not a broken build. CI runs it. */
'use strict';
const fs = require('fs'), path = require('path');
const URL_ = (/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/.exec(fs.readFileSync(path.join(__dirname, '..', 'js/data.js'), 'utf8')) || [])[0];
(async () => {
  const j = JSON.parse(await (await fetch(URL_ + '?quota=1', { redirect: 'follow' })).text());
  if (!j.day) { console.log('quota: no report yet (the backend writes one late each day)'); return; }
  const said = { emailsPct: 'emails today', runtimePct: 'trigger runtime today', fetchPct: 'URL fetches today', cellsPct: 'Ledger cells of 10M' };
  Object.keys(said).forEach(k => {
    const line = 'quota: ' + said[k] + ' ' + j[k] + '% (' + j.day + ')';
    console.log(j[k] >= 80 ? '::warning::' + line : line);
  });
})().catch(e => console.log('::warning::quota: could not read the report: ' + e.message));
