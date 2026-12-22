#!/usr/bin/env node
/* @step fast — data/settings/owner.json -> docs/owner.md, the owner's one document made readable (owner, 8 Dec) because: should.once */
/* @family. — tools/owner-doc.js THE OWNER'S ONE DOCUMENT, READABLE: data/settings/owner.json (his model, how we work, the order of work,
   decisions, every feature with its status and where it lives) drawn as docs/owner.md. Built, git-ignored (docs/.gitignore), never edited:
   the json is the one source. Usage: node tools/owner-doc.js */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, main } = require('./lib/gen.js');
const OUT = 'docs/owner.md';
function md(o) {
  const L = ['# The owner\'s one document', '', '_Drawn from `data/settings/owner.json` by `tools/owner-doc.js`; never edit this file, edit the json._', '',
    '## The model', '', ...o.model.map(s => '- ' + s), '', '## How we work', ''];
  Object.keys(o.how).forEach(h => { L.push('### ' + h, '', ...o.how[h].map(s => '- ' + s), ''); });
  L.push('## Top priority', '', ...o.priority.map(s => '- ' + s), '', '## Order of work', '', ...o.order.map((s, i) => (i + 1) + '. ' + s), '',
    '## Decisions (hold until he says otherwise)', '');
  if (Array.isArray(o.decisions)) L.push(...o.decisions.map(s => '- ' + s), '');
  else Object.keys(o.decisions).forEach(g => { L.push('### ' + g, '', ...o.decisions[g].map(s => '- ' + s), ''); });
  L.push(
    '## Open questions', '', ...(o.open || []).map(s => '- ' + s), '',
    '## Rejected (never add)', '', ...(o.rejected || []).map(s => '- ' + s), '', '## Features and ideas', '',
    'Status: ' + Object.keys(o.statuses).map(k => '**' + k + '** (' + o.statuses[k] + ')').join(' · ') + '.', '');
  const areas = [...new Set(o.features.map(f => f.area))];
  areas.forEach(a => { L.push('### ' + a, '');
    o.features.filter(f => f.area === a).forEach(f => L.push('- **' + f.name + '** — ' + f.say + ' — ' + f.status + (f.where ? ' (`' + f.where + '`)' : ''))); L.push(''); });
  return L.join('\n');
}
function run() {
  const o = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/owner.json'), 'utf8'));
  fs.writeFileSync(path.join(ROOT, OUT), md(o));
  console.log('owner-doc: ' + o.features.length + ' features (' + o.features.filter(f => f.status === 'idea').length + ' seedlings) -> ' + OUT);
}
module.exports = { run, md };
main(module, run);
module.exports.io = { reads: ['data/settings/owner.json'], writes: ['docs/owner.md'] };
