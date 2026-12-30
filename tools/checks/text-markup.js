/* @family. — tools/checks/text-markup.js A TEXT'S OWN SOURCE MARKS NEVER REACH A READING (checks sweep, seed 1022, 30 Dec: Quran 22:77 read
   "returned. $$A"; the scan of every built reading the same day): every line of every book, read through tools/lib/texts.js chapters, holds no
   "$$", no _italic_ underscores, no HTML entity, no note mark glued to a word. Planted: each rule taken out of the reader in turn.
   because: word:shows */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.join(__dirname, '../..');
const CLASSES = { '$$': /\$\$/, italic: /_/, entity: /&(?:#\d+|#x[0-9a-f]+|amp|lt|gt|quot|apos|nbsp);/i, note: /[A-Za-z]{2,}[\])]?\*(?=[\s,.;:\]]|$)/ };
const RULES = ["[/\\s*\\$\\$(?:[A-Z](?=\\s|$))?\\s*/g, ' '], ", "[/_+/g, ''],", "[/&(#\\d+|#x[0-9a-f]+|[a-z]{2,6});/gi,", "[/([A-Za-z]{2,}[\\])]?)\\*(?=[\\s,.;:\\]]|$)/g, '$1']"];
const PLANT = [[RULES[0], ''], [RULES[0], "[/\\s*\\$\\$\\s*/g, ' '], "], [RULES[1], ''], [RULES[2], '[/^\\b\\B/g,'], [RULES[3], "[/^\\b\\B/g, '']"]];
function load(plant) { const f = path.join(ROOT, 'tools/lib/texts.js'); let src = fs.readFileSync(f, 'utf8');
  if (plant != null) { const [a, b] = PLANT[plant]; if (src.indexOf(a) === -1) throw new Error('the planted break did not apply: ' + a); src = src.replace(a, b); }
  const m = new Module(f, module); m.filename = f; m.paths = Module._nodeModulePaths(path.dirname(f)); m._compile(src, f); return m.exports; }
function faults(plant) {
  let T; try { T = load(plant); } catch (e) { return [e.message]; }
  const out = [], n = {};
  /* the mark with its letter (Quran 22:76 "returned. $$A") goes whole; a word in another script after it stays (a hadith's "$$عليك") */
  const one = T.plain(['returned. $$A', 'x $$\u0639\u0644\u064a\u0643 y']);
  if (one[0] !== 'returned.') out.push('the "$$A" mark left a letter behind: ' + JSON.stringify(one[0]));
  if (one[1] !== 'x \u0639\u0644\u064a\u0643 y') out.push('a word after "$$" was lost: ' + JSON.stringify(one[1]));
  (T.index().texts || []).forEach(t => T.books(t.id).forEach(b => { b.t = t; b.text = t.id; let c; try { c = T.chapters(b); } catch (e) { return; }
    c.forEach((L, i) => (L || []).forEach(l => { if (typeof l !== 'string') return; Object.keys(CLASSES).forEach(k => { if (CLASSES[k].test(l)) { n[k] = (n[k] || 0) + 1; if (n[k] <= 3) out.push(k + ': ' + t.id + ' ' + (b.file || '') + ' ch ' + (i + 1) + ': ' + l.slice(0, 80)); } }); })); }));
  return out;
}
module.exports = { fail: 'a reading shows its source\'s marks ($$, _italic_, an entity, a glued note mark)', pass: 'no reading line holds a source mark',
  run: (r, t, plant) => faults(plant ? plant.i : null), breaks: PLANT.map((x, i) => ({ what: ['$$ left', 'the letter of $$A left', 'underscores left', 'entities left', 'note marks left'][i], i })) };
if (require.main === module) { const o = faults(null); o.slice(0, 12).forEach(x => console.error('text-markup: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b.i).length).map(b => b.what);
  console.log('text-markup: ' + (o.length || miss.length ? 'FAIL' : 'ok') + (miss.length ? ' (not caught: ' + miss.join(', ') + ')' : '')); process.exit(o.length || miss.length ? 1 : 0); }
