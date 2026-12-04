/* @family. — tools/gen/pdf-text.js A SHAPE OF tools/gen.js: each PDF a country's manifest lists (`country`; data/settings/curriculum/<country>/
   sources/manifest.json) downloaded, stored as its text with its type (one row per run: page, top, left, size, bold, text, pdftohtml's own
   reading) and its sha256 recorded in the manifest; tools/spec-read.js reads the stored text. Writes its own files, so it returns null. because: world:dfe */
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const { ROOT } = require('../lib/gen.js');
const { manifest, sha, DIR, SRC } = require('../spec-read.js');
/* ---- EXTRACTION (only with --fetch: needs the network and pdftohtml; the build reads the stored text) ---- */
const ent = s => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
function extract(pdf) {
  const xml = cp.execFileSync('pdftohtml', ['-xml', '-i', '-stdout', '-q', '-nodrm', pdf], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const sizes = {}, out = [];
  let page = 0;
  xml.split('\n').forEach(line => {
    let m;
    if ((m = /<page number="(\d+)"/.exec(line))) page = +m[1];
    else if ((m = /<fontspec id="(\d+)" size="(-?\d+)"/.exec(line))) sizes[m[1]] = +m[2];
    else if ((m = /<text top="(-?\d+)" left="(-?\d+)" width="\d+" height="\d+" font="(\d+)">(.*)<\/text>/.exec(line))) {
      const t = ent(m[4]).replace(/[\t\r\n]/g, ' ');
      if (!t.trim()) return;
      out.push([page, +m[1], +m[2], sizes[m[3]], /<b>/.test(m[4]) ? 1 : 0, t].join('\t'));
    }
  });
  return out.join('\n') + '\n';
}
/* ---- FETCH: download each PDF of the manifest, store its text, record its sha256 (the card names the country). ---- */
function shape(c) {
  const country = c.country, tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'spec-')), M = manifest(country);
  Object.keys(M.docs).forEach(k => {
    const d = M.docs[k], pdf = path.join(tmp, k + '.pdf');
    cp.execFileSync('curl', ['-sSL', '-o', pdf, d.pdf]);
    const buf = fs.readFileSync(pdf), text = extract(pdf);
    fs.writeFileSync(path.join(ROOT, DIR, country, SRC, d.file), text);
    Object.assign(d, { sha256: sha(buf), bytes: buf.length, text_sha256: sha(text), fetched: new Date().toISOString().slice(0, 10) });
    console.log('gen: ' + k + ' ' + buf.length + ' bytes -> ' + d.file);
  });
  fs.writeFileSync(path.join(ROOT, DIR, country, SRC, 'manifest.json'), JSON.stringify(M, null, 2) + '\n');
  return null;
}

module.exports = shape;
module.exports.extract = extract;
