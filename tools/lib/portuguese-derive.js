/* @family. — tools/lib/portuguese-derive.js THE PORTUGUESE READING WEB (owner, 22 Dec: each language is its own web of sounds and words;
   one engine). A second copy of the reading engine (tools/lib/english-derive.js), run with Portuguese's own: its code (settings.json
   portuguesePhonics), its texts (data/pdtexts-pt, tools/portuguese-texts.js), its words counted from them, its letters and its calendar,
   its questions' words from the one word table's pt-BR. Read as the subject Português (tools/lib/curriculum.js), its own levels. */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const file = path.join(__dirname, 'english-derive.js'), m = new Module(file, module);
m.filename = file; m.paths = Module._nodeModulePaths(__dirname);
m._compile(fs.readFileSync(file, 'utf8'), file);
module.exports = m.exports.configure({ lang: 'pt-BR', phonics: 'portuguesePhonics', texts: 'data/pdtexts-pt', modern: 'data/pdtexts-wiki-pt', freq: null, records: 'data/portuguese-records.json',
  stem: 'web.pt.read.', setPrefix: 'P-FAM-GEN-WEB-PR-', rowPrefix: 'Q-GEN-WEB-PR-', qid: 'ptr-', locale: 'pt-BR',
  lower: 'a-záàâãéêíóôõúüç', upper: 'A-ZÁÀÂÃÉÊÍÓÔÕÚÜÇ', vowels: 'aeiouáàâãéêíóôõú' });
