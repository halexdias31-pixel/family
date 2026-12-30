#!/usr/bin/env node
/* @family. — tools/lang-web-steps.js EACH LANGUAGE'S READING STEPS INTO THE ONE WEB (owner, 30 Dec: one engine, each language data only).
   For every row of settings.json readingLanguages, the derived reading web (tools/lib/lang-engine.js) written as core steps
   (tools/lib/web-core.js) into the row's `out`: each step's claim is its node's `def` (nodes saying the same def are one step), its `on` the
   claim of the node it comes from, word for word; the engine's premise is the meaning layer's "Sounds stand for meaning, and marks stand for
   sounds." (data/web/meanings.json), "Spoken <name> is made of its sounds." rests on it, read from the dictionary's sounds the premise adds,
   and the first links on that. Run: node tools/lang-web-steps.js [code] (write) or --check (fail if a file is not what the derivation gives). */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
const SOUNDS = 'Spoken language is made of sounds.';
/* THE ONE LANGUAGE-FREE PREMISE OF EVERY READING ENGINE (its `premise` node's def), said once on the meaning layer; each language's start rests on it */
const MARKS = 'Sounds stand for meaning, and marks stand for sounds.';
const LE = () => require('./lib/lang-engine.js');
const startOf = name => 'Spoken ' + name + ' is made of its sounds.';
function steps(code, W) {
  const row = LE().langs()[code], START = startOf(row.name); W = W || LE().engine(code).web();
  const by = new Map(W.nodes.map(n => [n.id, n])), seen = new Set(), out = [];
  W.nodes.forEach(n => { if (seen.has(n.def)) return; seen.add(n.def);
    if (n.rule === 'premise') { if (!n.def.startsWith(MARKS)) throw new Error('lang-web-steps: ' + code + '\'s premise is not the meaning layer\'s: ' + n.def); const rest = n.def.slice(MARKS.length).trim(); return out.push({ claim: START, on: MARKS, rule: rest ? 'read from its source: ' + rest : 'given' }); }
    const from = by.get((n.from || [])[0]), on = !from || from.rule === 'premise' || from.def === n.def ? START : from.def;
    out.push({ claim: n.def, on, rule: n.rule }); });
  return { about: 'THE ' + row.name.toUpperCase() + ' READING STEPS (written by tools/lang-web-steps.js from the one reading engine, tools/lib/lang-engine.js, on its ' + code + ' row of settings.json readingLanguages; never by hand): from the sounds, each sound and the letters that spell it in the derived order. Format: tools/checks/web-core.js.', steps: out };
}
const text = (code, W) => JSON.stringify(steps(code, W), null, 1) + '\n';
module.exports = { steps, text, startOf, SOUNDS, MARKS };
if (require.main === module) { const want = process.argv.slice(2).filter(a => !a.startsWith('--')), codes = want.length ? want : Object.keys(LE().langs()); let bad = 0;
  codes.forEach(c => { const row = LE().langs()[c], f = path.join(ROOT, row.out), t = text(c);
    if (process.argv.includes('--check')) { const ok = fs.existsSync(f) && fs.readFileSync(f, 'utf8') === t; if (!ok) bad++; console.log('lang-web-steps: ' + row.out + (ok ? ' up to date' : ' STALE: run node tools/lang-web-steps.js ' + c)); }
    else { fs.writeFileSync(f, t); console.log('lang-web-steps: wrote ' + row.out); } });
  process.exit(bad ? 1 : 0); }
