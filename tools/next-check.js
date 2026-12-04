#!/usr/bin/env node
/* @family. — tools/next-check.js THE /next/ SITE READS ONLY ITS ONE DOCUMENT (owner, 4 Dec): next/ names no kind or shelf of
   data/settings/site-spec.json, and its render on the built things (real papers; the live shape's payload when SITE_PAYLOAD is set) shows
   on Questions › Maths one row with "Does not matter" first. because: should.once+site.form */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), bad = [];
const spec = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/site-spec.json'), 'utf8'));
const src = ['site.js', 'index.html', 'site.css'].map(f => fs.readFileSync(path.join(ROOT, 'next', f), 'utf8')).join('\n');
spec.kinds.forEach(k => [k.id, k.shelf].forEach(w => { if (new RegExp('[\'"`.]' + w + '\\b').test(src)) bad.push('next/ names "' + w + '"'); }));
const site = require(path.join(ROOT, 'next/site.js'));
site.S.spec = spec;
if (process.env.SITE_PAYLOAD) site.S.payload = JSON.parse(fs.readFileSync(process.env.SITE_PAYLOAD, 'utf8'));
const built = path.join(ROOT, 'next', spec.built);
if (fs.existsSync(built)) {
  const things = JSON.parse(fs.readFileSync(built, 'utf8')).map(t => site.intake(t.raw, t.kind));
  const first = spec.kinds[0], f = Object.keys(things.find(t => t.kind === first.id && Object.values(t.facets).flat().includes('Maths')).facets).find(k => true && things.some(t => (t.facets[k] || [])[0] === 'Maths'));
  const html = site.render(spec, things, [{ f: '', v: first.id }, { f, v: 'Maths' }]);
  const rows = html.match(/<nav class="row">[\s\S]*?<\/nav>/g) || [];
  if (rows.length !== 2) bad.push(first.shelf + ' › Maths shows ' + (rows.length - 1) + ' rows, not one');
  else if (!/^<nav class="row"><button class="pill" data-pick="">/.test(rows[1]) || rows[1].indexOf('>' + spec.words.any + '<') < 0) bad.push(first.shelf + ' › Maths: the row does not start with ' + spec.words.any);
} else console.log('next-check: no ' + built + ' (run tools/next-build.js); render not walked');
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log('next-check: ok');
// @check
