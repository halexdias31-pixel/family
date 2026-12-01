#!/usr/bin/env node
/* @family. — tools/docket-private.js A PERSON'S OWN PLAN STAYS THEIRS (owner, 30 Nov: reading plans and prayer texts are his own facts, not code).
   The Docket's code and settings hold no faith content and no person's reading plan: plans live in each person's own todo cell (`plans`).
   Fails if a Docket file names one, or if the old generated tracks file or its generator comes back. Run in CI (checks.yml). because: lawful */
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const WORDS = /\b(bible|scriptures?|prayers?|church fathers?|orthodox|theotokos|liturgy|trisagion|psalms?|jesus|holy spirit|saint \w+)\b/i;
const files = execSync('git ls-files data/settings/kinds/docket.json js/map.js js/shared.js "backend/access*.gs" backend/post-account.gs "backend/post-booking*.gs" "tools/docket-*.js"',
  { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(f => f && f !== 'tools/docket-private.js');
const bad = [];
files.forEach(f => fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').forEach((l, n) => { const m = WORDS.exec(l); if (m) bad.push(f + ':' + (n + 1) + ' "' + m[0] + '"'); }));
['data/tracks.json', 'tools/tracks-gen.js'].forEach(f => { if (fs.existsSync(path.join(ROOT, f))) bad.push(f + ' is back (plans are each person\'s own)'); });
if (bad.length) { console.error('docket-private: FAIL\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('docket-private: ok (' + files.length + ' Docket files hold no faith content or personal plan)');
