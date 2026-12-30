/* @family. — tools/checks/greek-ascii.js GREEK IS READ IN GREEK LETTERS (text scan, 30 Dec: Schaff's History kept its Greek in its edition's ASCII
   Greek font, "pro;” tou;” diabavllonta” ta;” aJgiva” eijkovna”"). tools/lib/texts.js `greek`, in the one reader: known lines come out in Greek
   letters, English (ajar over, sojourn there;, Elijah, energy”) stays; and no line any book gives still holds such a run. Planted: the
   converter off; its English guard off. because: word:shows */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.join(__dirname, '../..');
const CASES = [['Lovgoi ajpologhtikoi; pro;” tou;” diabavllonta” ta;” aJgiva” eijkovna” (ed.', 'Λόγοι ἀπολογητικοὶ πρὸς τοὺς διαβάλλοντας τὰς ἁγίας εἰκόνας (ed.'],
  ['Terminis ejn qevlhma und miva ejnevrgeia den', 'Terminis ἐν θέλημα und μία ἐνέργεια den'], ['Filthy” (oJ rJuparov”) and mataiva” aiJrevsew”', 'Filthy” (ὁ ῥυπαρός) and ματαίας αἱρέσεως'],
  ['the door was ajar over the hill', null], ['to sojourn there; and Elijah', null], ['the “one energy” (ejnevrgeia, operatio)', 'the “one energy” (ἐνέργεια, operatio)']];
const LEFT = /(?:^|[\s(])[aeiouhw]{1,2}[jJ[\]{}\\`][a-z]+[;”]?[\s,]+[a-z]*[aehiouw]v(?![ei])[a-z]*/;
const PLANTS = [["if (!/[aehiouwr][jJ[\\]{}\\\\`]|^j$/m.test(l)", "if (true || !/[aehiouwr][jJ[\\]{}\\\\`]|^j$/m.test(l)"], ["const gkSign_ = w => /^[aehiouwAEHIOUW][aehiouw]?[jJ", "const gkSign_ = w => /[a-z]?[aehiouwAEHIOUW][aehiouw]?[jJ"]];
function load(plant) { const f = path.join(ROOT, 'tools/lib/texts.js'); let src = fs.readFileSync(f, 'utf8');
  if (plant != null) { const [a, b] = PLANTS[plant]; if (src.indexOf(a) === -1) throw new Error('the planted break did not apply: ' + a); src = src.replace(a, b); }
  const m = new Module(f, module); m.filename = f; m.paths = Module._nodeModulePaths(path.dirname(f)); m._compile(src, f); return m.exports; }
function faults(plant) {
  let T; try { T = load(plant); } catch (e) { return [e.message]; }
  const out = [];
  CASES.forEach(([x, want]) => { const got = T.greek(x); if (got !== (want == null ? x : want)) out.push('"' + x + '" read as "' + got + '"'); });
  if (plant == null) (T.index().texts || []).forEach(t => T.books(t.id).forEach(b => { b.t = t; b.text = t.id; let c; try { c = T.chapters(b); } catch (e) { return; }
    c.forEach((L, i) => (L || []).forEach(l => { if (typeof l === 'string' && LEFT.test(l) && out.length < 12) out.push(t.id + ' ' + (b.file || '') + ' ch ' + (i + 1) + ' still in the ASCII font: ' + l.match(LEFT)[0].slice(0, 60)); })); }));
  return out;
}
module.exports = { fail: 'Greek read in an ASCII font, or English read as Greek', pass: 'the ASCII Greek font is read in Greek letters; English stays English',
  run: (r, t, plant) => faults(plant ? plant.i : null), breaks: [{ what: 'the converter off', i: 0 }, { what: 'its English guard off', i: 1 }] };
if (require.main === module) { const o = faults(null); o.forEach(x => console.error('greek-ascii: ' + x)); const miss = module.exports.breaks.filter(b => !faults(b.i).length).map(b => b.what);
  console.log('greek-ascii: ' + (o.length || miss.length ? 'FAIL' : 'ok') + (miss.length ? ' (not caught: ' + miss.join(', ') + ')' : '')); process.exit(o.length || miss.length ? 1 : 0); }
