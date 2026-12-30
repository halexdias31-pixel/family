/* @family. — tools/lib/lang-engine.js THE ONE READING ENGINE, PER LANGUAGE (owner, 30 Dec: one engine, each language data only). English is
   tools/lib/english-derive.js as it loads; every other language is a fresh copy of that one file, configured by its row of settings.json
   `readingLanguages` (its code, texts, records, ids, locale, letters). Adding a language adds a row and its data, never code. */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.join(__dirname, '..', '..'), FILE = path.join(__dirname, 'english-derive.js'), made = {};
const langs = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')).readingLanguages.value;
function engine(code) {
  if (made[code]) return made[code];
  const row = langs()[code]; if (!row) throw new Error('lang-engine: no row for ' + code + ' in settings.json readingLanguages');
  const m = new Module(FILE, module); m.filename = FILE; m.paths = Module._nodeModulePaths(__dirname);
  m._compile(fs.readFileSync(FILE, 'utf8'), FILE);
  return (made[code] = m.exports.configure(row));
}
module.exports = { engine, langs };
