#!/usr/bin/env node
/* @family. — tools/choices.js EVERY FREE CHOICE IS SAID ONCE (owner, 3 Dec). data/settings/choices.json holds each way the facts leave open:
   each entry has a `way`, a `because` naming a fact in axioms.json or a world:<source> in sources.json, and `at`, a file that cites it as
   `choices:<id>`. Fails on a missing part, an unknown because, or an `at` that does not cite its id. because: keeper (the keeper says each way the facts leave open) */
'use strict';
const fs = require('fs'), R = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const C = R('data/settings/choices.json'), A = R('data/settings/axioms.json'), S = R('data/settings/sources.json'), bad = [];
Object.keys(C).filter(k => k[0] !== '_').forEach(k => {
  const c = C[k];
  if (!c.way) bad.push(`${k}: no way`);
  if (!(c.because in A || c.because in S)) bad.push(`${k}: because ${c.because} names no fact or source`);
  if (!c.at || !fs.existsSync(c.at) || !fs.readFileSync(c.at, 'utf8').includes(`choices:${k}`)) bad.push(`${k}: ${c.at} does not cite choices:${k}`);
});
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`choices: ${Object.keys(C).length - 1} free choices, each said once and cited`);
// @check
