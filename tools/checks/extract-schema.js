/* @family. — tools/checks/extract-schema.js EVERY SOURCE IS A LAYOUT; EVERY PAPER IS EXTRACTED TO THE ONE SCHEMA (owner, 6 Dec; docs/derive.md).
   (1) No tool reads a paper's cover or facts by its own patterns: a file under tools/ that runs pdftotext on a paper requires
   tools/lib/extract.js (the readers named below), and tools/lib/extract.js is the only one holding the schema's patterns.
   (2) Each kept paper record (.cache/papers/<id>.facts.json, beside its kept text) holds every schema field its own text has. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'), CACHE = path.join(ROOT, '.cache/papers');
const READERS = ['tools/gen/paper-pdfs.js', 'tools/drive-papers.js'];
function run(read, tracked, plant) {
  const bad = [], src = f => plant && plant.files && f in plant.files ? plant.files[f] : read(f);
  READERS.forEach(f => { if (!/require\([^)]*lib\/extract\.js['"]\)/.test(src(f))) bad.push(f + ' reads papers without the one extractor (tools/lib/extract.js)'); });
  /* a schema field's pattern written into a reader is a bypass */
  const schema = JSON.parse(src('data/settings/schema.json')).extract; /* schema.json `extract` (was extract.json) */
  READERS.forEach(f => { if (/total mark for this paper|Total out of|Paper\\s\+\[Rr\]eference/i.test(src(f))) bad.push(f + ' holds its own cover pattern (it belongs in data/settings/schema.json extract)'); });
  /* the kept records: each holds every field its text has */
  const E = require(path.join(ROOT, 'tools/lib/extract.js'));
  const recs = plant && plant.records ? plant.records : (fs.existsSync(CACHE) ? fs.readdirSync(CACHE).filter(f => f.endsWith('.facts.json')).map(f => {
    const id = f.replace(/\.facts\.json$/, ''), t = fs.existsSync(path.join(CACHE, id + '.pdf.txt')) ? fs.readFileSync(path.join(CACHE, id + '.pdf.txt'), 'utf8') : null;
    let facts = {}; try { facts = JSON.parse(fs.readFileSync(path.join(CACHE, f), 'utf8')); } catch (e) { /* none */ } return { id, text: t, facts }; }) : []);
  recs.forEach(r => { if (r.text == null) return; const m = E.missing(r.text, r.facts); if (m.length) bad.push(r.id + ' lacks ' + m.join(', ') + ' (its PDF has them)'); });
  return bad;
}
module.exports = { run,
  fail: 'a source bypasses the one extractor, or a paper lacks a field its PDF has',
  pass: 'every source goes through tools/lib/extract.js; every kept paper holds the full schema',
  breaks: [
    { what: 'a reader with its own page-total pattern', files: { 'tools/gen/paper-pdfs.js': "require('../lib/extract.js'); const t = /Total out of (\\d{1,2})/gi;" } },
    { what: 'a reader that drops the extractor', files: { 'tools/drive-papers.js': "const fs = require('fs'); // reads covers itself" } },
    { what: 'a paper missing its total', records: [{ id: 'P-1MA1-0000-1H', text: 'Paper Reference 1MA1/1H\nThe total mark for this paper is 80', facts: { spec: '1MA1', paper: '1H' } }] }
  ] };
