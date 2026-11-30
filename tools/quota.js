#!/usr/bin/env node
/* @family. — tools/quota.js HOW CLOSE TO GOOGLE'S LIMITS (owner, 30 Nov). Reads the backend's `?quota=1` (backend/nightly.gs quotaReport_,
   written each night for the day just ended: emails, trigger runtime, URL fetches as shares of Google's daily limits; Ledger cells of the
   per-spreadsheet cap; settings.json safety.google), prints it, and warns at settings.json safety.warnAt. Never fails the run. CI runs it. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), WARN = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')).safety.warnAt;
const URL_ = (/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/.exec(fs.readFileSync(path.join(ROOT, 'js/data.js'), 'utf8')) || [])[0];
(async () => {
  const j = JSON.parse(await (await fetch(URL_ + '?quota=1', { redirect: 'follow' })).text());
  if (!j.day) { console.log('quota: no report yet (the backend writes one each night)'); return; }
  const said = { emails: 'emails', runtime: 'trigger runtime', fetches: 'URL fetches', cells: 'Ledger cells of the cap' };
  Object.keys(said).forEach(k => {
    const line = 'quota: ' + said[k] + ' ' + Math.round(j[k] * 100) + '% (' + j.day + ')';
    console.log(j[k] >= WARN ? '::warning::' + line : line);
  });
})().catch(e => console.log('::warning::quota: could not read the report: ' + e.message));
