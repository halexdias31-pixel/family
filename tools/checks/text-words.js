/* @family. — tools/checks/text-words.js EVERY IMPORTED TEXT HOLDS ALL ITS SOURCE'S WORDS (7 Dec: the Didache's prayers, set as verse, were lost).
   Each file named in data/texts/source-words.json (its source's paragraphs and verse lines, counted by tools/import-texts.js --ccel-verses) holds
   at least that many words. because: should.true */
'use strict';
const words = s => (String(s).match(/[A-Za-zÀ-ɏ']+/g) || []).length;
function run(read, tracked, plant) {
  const bad = [], sw = JSON.parse(read('data/texts/source-words.json'));
  Object.keys(sw).filter(k => k[0] !== '_').forEach(k => {
    const t = plant && plant.files && plant.files[k] != null ? plant.files[k] : read('data/texts/' + k);
    let j; try { j = JSON.parse(t); } catch (e) { bad.push(k + ' does not parse'); return; }
    const w = words((j.chapters || []).map(c => c.join(' ')).join(' '));
    if (w < sw[k]) bad.push(k + ' holds ' + w + ' words; its source has ' + sw[k] + ' (lines lost on import?)');
  });
  return bad;
}
/* the planted break: the Didache as it was before its verse was put back */
const OLD = '{"text":"fathers-en","work":"Didache","chapters":[["But as touching the eucharistic thanksgiving give ye thanks thus. First, as regards the cup: Then as regarding the broken bread: But let no one eat or drink."]]}';
module.exports = { run, fail: 'an imported text lost words its source has', pass: 'every CCEL text holds all its source\'s words, verse lines included',
  breaks: [{ what: 'the Didache without its prayers', files: { 'fathers-en/didache.json': OLD } }] };
