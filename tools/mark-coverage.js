#!/usr/bin/env node
/* @family. — tools/mark-coverage.js HOW MUCH OF THE LIBRARY THE ONE MARKER MARKS (docs/derive.md "One marker"): over the held questions
   (data-private/questions.json, never in CI; LIB_ROOT names where it is), each `rule:` type in an accept, how many the engine reads
   (js/mark-levels.js markRule_) and how many of those score their own key or accept full marks; and the questions no code can mark yet (a rule
   of a type not read), the gaps. Run by hand: `node tools/mark-coverage.js [type]` lists that type's misses. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..');
const box = { module: undefined, WORDS_FILE: {} };
vm.runInNewContext(['js/shared-marking.js', 'js/mark-levels.js'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n') + '\nthis.R = markRule_; this.O = markRulesOf_;', box);
const lib = JSON.parse(fs.readFileSync(path.join(process.env.LIB_ROOT || ROOT, 'data-private/questions.json'), 'utf8'));
const by = {}, miss = {}; let ruled = 0, gaps = 0, full = 0;
Object.keys(lib).forEach(id => { const x = lib[id], rules = box.O(x); if (!rules.length) return; ruled++;
  /* its own forms: the key's words before its explanation, the key, each accept that is not a rule */
  const forms = [String(x.answer || '').split(/&mdash;|—/)[0], x.answer].concat(String(x.accept || '').split('|').filter(a => !/^\s*rule:/i.test(a))).filter(f => f && String(f).trim());
  let read = false, ok = false;
  rules.forEach(r => { const t = /rule:\s*([a-z]+)/i.exec(r)[1].toLowerCase(), s = by[t] = by[t] || { rules: 0, read: 0, full: 0 }; s.rules++;
    const got = forms.map(f => box.R(r, f, x, '|')); if (!got.length || got[0] === null) return; s.read++; read = true;
    if (got.some(g => g && g.marks >= g.of)) { s.full++; ok = true; } else (miss[t] = miss[t] || []).push(id + '  ' + r.slice(0, 120)); });
  if (!read) gaps++; else if (ok) full++; });
console.log('one marker: ' + Object.keys(lib).length + ' questions; ' + ruled + ' carry rules: ' + full + ' fully markable by the engine, ' +
  (ruled - full - gaps) + ' read but their own key does not score full, ' + gaps + ' gaps (a rule type not read yet: "Can not be marked yet")');
Object.keys(by).sort((a, b) => by[b].rules - by[a].rules).forEach(t => console.log('  ' + t.padEnd(9) + String(by[t].rules).padStart(6) + ' rules, ' + String(by[t].read).padStart(6) + ' read, ' + String(by[t].full).padStart(6) + ' score their key'));
if (process.argv[2]) (miss[process.argv[2]] || []).slice(0, 40).forEach(l => console.log('    ' + l));
