#!/usr/bin/env node
/* @step fast — data/settings/site-spec.json + the files it names -> next/things.json, every clean thing of every built shelf (owner, 4 Dec: one spec, one things file, one build). because: should.once */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
async function run(root = ROOT) {
  const site = require(path.join(root, 'next/site.js')), spec = JSON.parse(fs.readFileSync(path.join(root, 'data/settings/site-spec.json'), 'utf8'));
  site.S.spec = spec;
  const cache = {}, read = u => (cache[u] = cache[u] || JSON.parse(fs.readFileSync(path.join(root, 'next', u), 'utf8')));
  const out = [];
  for (const K of spec.kinds) if (!K.source.payload) out.push(...await site.sourceRows(K, read));
  fs.writeFileSync(path.join(root, 'next', spec.built), JSON.stringify(out.map(t => ({ kind: t.kind, raw: t.raw }))));
  console.log('next-build: ' + out.length + ' things');
  return out;
}
module.exports = { run };
module.exports.io = { reads: ['data/settings/site-spec.json', 'data/settings/concepts.json', 'data/q/index.json', 'next/site.js'], writes: ['next/things.json'] };
if (require.main === module) run().catch(e => { console.error(e); process.exit(1); });
