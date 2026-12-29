#!/usr/bin/env node
/* @step fast — imports the one meaning layer and refuses a bad row (tools/lib/lang-sources.js importLayer) because: owner (One schema) */
/* READS data/web/*.json and data/meanings/*.json; a prime with no source, a language-free step resting on a language, or a word naming no meaning stops the build. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
const LS = require('./lib/lang-sources.js');
const files = () => ['data/web', 'data/meanings'].flatMap(d => fs.readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.json')).map(f => d + '/' + f));
function run() { const n = LS.importLayer(f => fs.readFileSync(path.join(ROOT, f), 'utf8'), files()); console.log('meaning-layer: imported ' + JSON.stringify(n)); }
module.exports = { run, files };
module.exports.io = { reads: ['data/web/*.json', 'data/meanings/*.json'], writes: [] };
if (require.main === module) { try { run(); } catch (e) { console.error('meaning-layer: ' + e.message); process.exit(1); } }
