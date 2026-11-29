#!/usr/bin/env node
/* @family. — tools/policies-gen.js THE POLICY PAGES (owner, 29 Nov): docs/policies/*.md are written from the rules they state, never hand copies.
   Each rule in data/settings/rules.json carries its policy sentences as `policy: [{ page, heading, n, text, gap?, join? }]`: the page's file, the
   heading it sits under ('' before the first), its place on the page, the owner-approved line; `gap` opens a paragraph, `join` continues the line
   before. Placeholders ([email], [phone], [address] …) stay as written: the site fills them at render from the business settings (`DATA.policy`). */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, read, main } = require('./lib/gen.js');

const SRC = 'data/settings/rules.json', DIR = 'docs/policies';
function entries() {
  const out = [];
  ((read(SRC) || {}).rules || []).forEach(r => (r.policy || []).forEach(p => out.push(Object.assign({ rule: r.id }, p))));
  return out;
}
function pages() {
  const by = {};
  entries().forEach(e => (by[e.page] = by[e.page] || []).push(e));
  const out = {};
  Object.keys(by).sort().forEach(page => {
    const es = by[page].sort((a, b) => a.n - b.n), lines = [];
    let heading = '';
    es.forEach(e => {
      if (e.heading !== heading) { heading = e.heading; lines.push('', '## ' + heading); }
      else if (e.gap) lines.push('');
      if (e.join && lines.length) lines[lines.length - 1] += e.text; else lines.push(e.text);
    });
    out[page] = lines.join('\n') + '\n';
  });
  return out;
}
function run() {
  const ps = pages();
  Object.keys(ps).forEach(p => fs.writeFileSync(path.join(ROOT, DIR, p + '.md'), ps[p]));
  console.log('policies-gen: wrote ' + Object.keys(ps).length + ' pages in ' + DIR + ' from ' + SRC);
}
module.exports = { entries, pages, run };
main(module, run);
