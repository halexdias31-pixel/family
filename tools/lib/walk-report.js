/* @family. — tools/lib/walk-report.js THE PAPER WALK'S REPORT, BY FAULT CLASS (the nightly issue's body), from one part or several
   (paper walk, 31 Dec: paper-walk.yml's four parts each overwrote the one artifact, and a part stopped at its time wrote no report, so the
   issue said "No report: the walk did not finish" and three parts' faults were lost). A part's tally: { passed, walked, listed, when, base,
   classes: { class: ["id: why", ...] } }; merge adds them up. tools/paper-cards.js writes each part's (--classes), tools/walk-report.js
   joins them. tools/checks/walk-parts.js */
'use strict';
const merge = parts => parts.reduce((o, p) => { o.passed += p.passed || 0; o.walked += p.walked || 0; o.listed = Math.max(o.listed, p.listed || 0); o.when = p.when || o.when; o.base = p.base || o.base; o.stopped = o.stopped || !!p.stopped;
  Object.keys(p.classes || {}).forEach(k => { o.classes[k] = (o.classes[k] || []).concat(p.classes[k]); }); return o; }, { passed: 0, walked: 0, listed: 0, when: '', base: '', stopped: false, classes: {} });
const md = T => { const C = T.classes || {}, K = Object.keys(C).sort((a, b) => C[b].length - C[a].length);
  return '**' + T.passed + ' of ' + T.walked + ' past papers passed** (' + T.listed + ' listed), walked ' + T.when + ' on ' + T.base + (T.stopped ? ' (a part stopped at its time: the papers it did not reach are not counted)' : '') + '\n\n' +
    (K.length ? '| fault class | papers | examples |\n|---|---|---|\n' + K.map(k => '| ' + k + ' | ' + C[k].length + ' | ' + C[k].slice(0, 4).map(x => '`' + x.replace(/[|`]/g, ' ') + '`').join('<br>') + ' |').join('\n') +
      '\n\n<details><summary>every failing paper, by class</summary>\n\n' + K.map(k => '### ' + k + ' (' + C[k].length + ')\n' + C[k].map(x => '- ' + x.replace(/`/g, ' ')).join('\n')).join('\n\n') + '\n</details>\n' : 'No fault.\n'); };
module.exports = { merge, md };
