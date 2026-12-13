/* @family. — tools/checks/text-words.js EVERY IMPORTED TEXT HOLDS ALL ITS SOURCE'S WORDS (7 Dec: the Didache's prayers, set as verse, were lost).
   Each file named in data/texts/source-words.json (its source's paragraphs and verse lines, counted by tools/import-texts.js --ccel-verses) holds
   at least that many words. because: should.true */
'use strict';
const { words } = require('../import-texts.js'); /* the importer's own word count */
function run(read, tracked, plant) {
  const bad = [], sw = JSON.parse(read('data/texts/source-words.json'));
  /* a key with ~ is a Gutenberg file, held to 98% of its source range (a tidied mark may split or join a word) */
  Object.keys(sw).filter(k => k[0] !== '_').forEach(key => {
    const k = key.replace(/^~/, ''), want = key[0] === '~' ? Math.floor(sw[key] * 0.98) : sw[key];
    const t = plant && plant.files && plant.files[k] != null ? plant.files[k] : read('data/texts/' + k);
    let j; try { j = JSON.parse(t); } catch (e) { bad.push(k + ' does not parse'); return; }
    const w = words((j.chapters || []).map(c => c.join(' ')).join(' '));
    if (w < want) bad.push(k + ' holds ' + w + ' words; its source has ' + sw[key] + ' (lines lost on import?)');
  });
  return bad;
}
/* the planted break: the Didache as it was before its verse was put back */
const OLD = '{"text":"fathers-en","work":"Didache","chapters":[["But as touching the eucharistic thanksgiving give ye thanks thus. First, as regards the cup: Then as regarding the broken bread: But let no one eat or drink."]]}';
module.exports = { run, fail: 'an imported text lost words its source has', pass: 'every imported text holds its source\'s words (CCEL exactly, Gutenberg to 98%)',
  breaks: [{ what: 'the Didache without its prayers', files: { 'fathers-en/didache.json': OLD } },
    { what: 'Macbeth without its last act', files: { 'aqa-shakespeare/macbeth.json': (() => { const fs = require('fs'), path = require('path'); const j = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/texts/aqa-shakespeare/macbeth.json'), 'utf8')); j.chapters = j.chapters.slice(0, -4); return JSON.stringify(j); })() } }] };
