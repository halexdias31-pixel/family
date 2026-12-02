#!/usr/bin/env node
/* @family. — tools/quota.js HOW CLOSE TO GOOGLE'S LIMITS (owner, 30 Nov). Reads the backend's `?quota=1` (backend/nightly.gs quotaReport_,
   written each night for the day just ended: emails, trigger runtime, URL fetches as shares of Google's daily limits; Ledger cells of the
   per-spreadsheet cap; settings.json safety.google), prints it, and warns on any share past its limit (the day's use past it). Never fails. because: persons+world (persons agree to do things in return for something; time is limited) */
'use strict';
const fs = require('fs'), path = require('path');
const URL_ = (/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/.exec(fs.readFileSync(path.join(__dirname, '..', 'js/store.js'), 'utf8')) || [])[0];
(async () => {
  const j = JSON.parse(await (await fetch(URL_ + '?quota=1', { redirect: 'follow' })).text());
  if (!j.day) { console.log('quota: no report yet (the backend writes one each night)'); return; }
  const said = { emails: 'emails', runtime: 'trigger runtime', fetches: 'URL fetches', cells: 'Ledger cells of the cap' };
  Object.keys(said).forEach(k => {
    const line = 'quota: ' + said[k] + ' ' + Math.round(j[k] * 100) + '% (' + j.day + ')';
    console.log(j[k] > 1 ? '::warning::' + line : line);
  });
})().catch(e => console.log('::warning::quota: could not read the report: ' + e.message));
