/* @family. — tools/checks/figures-book.js A QUESTION'S FIGURES ARE KEPT ONCE OUTSIDE THE LEDGER AND SERVED BACK EXACTLY (22 Dec: lib_questions'
   newest rows were 85% data:image runs and the Ledger refused a pack as too large; backend/library-figs.gs). Three facts, each planted:
   (1) the import never stores a picture in lib_questions: its words pass figsOut_ before they are cut into cells; (2) no reference is written
   without its figure: figsOut_ makes a reference only of a picture read back whole from the book, and the migration writes a row only when it
   serves back as it was; (3) what is served is what was written: every door that serves the words restores them (libContent_, its cache too,
   and libExport_), and the pure split and join give back the words byte for byte. because: owner+should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const B = f => fs.readFileSync(path.join(__dirname, '..', '..', 'backend', f), 'utf8');
function pure(src) { return new Function('svgGridded_', 'CORE_', src + '\nreturn { figsSplit_, figsJoin_, figsRefs_, FIGS_ };')(require('../../js/shared-lost.js').svgGridded_, { cacheS: 21600 }); }
function faults(plant) {
  const out = []; let figs = B('library-figs.gs'), drive = B('library-drive.gs'), lib = B('library.gs');
  if (plant === 'store') drive = drive.replace('const jsons = figsOutMany_(parsed.plan[key].map(', 'const jsons = (l => l.map(String))(parsed.plan[key].map(');
  if (plant === 'new') figs = figs.replace("if (v === f.type + ':' + f.b64) {", 'if (true) {');
  if (plant === 'ref') figs = figs.replace('if (back && back.b64 === f.b64) return true;', 'return true;');
  if (plant === 'serve') lib = lib.replace('JSON.parse(figsIn_(have.json)) : null', 'JSON.parse(have.json) : null');
  if (plant === 'svg') figs = figs.replace("\n    .replace(FIGS_SVG_RE, m => { if (m.length < FIGS_.min) return m; const h = hashOf(m);", "\n    .replace(/$^/, m => { const h = hashOf(m);");
  if (plant === 'stub') figs = figs.replace("'<svg data-fig' + (typeof svgGridded_ === 'function' && svgGridded_(m) ? ' grid' : '') + '>fig:'", "'fig:'");
  if (plant === 'join') figs = figs.replace("'data:image/' + have[h].type + ';base64,' + have[h].b64", "'data:image/' + have[h].type + ',' + have[h].b64");
  /* (1) */
  /* (every row's words through figsOutMany_ at once, 29 Dec, tools/checks/import-cost.js; each row's json from it, before its cells are cut) */
  if (!/const jsons = figsOutMany_\(parsed\.plan\[key\]\.map\(/.test(drive) || !/const json = jsons\[i\];\s*\n\s*try \{ libCells_\(json\); \}/.test(drive)) out.push('the import stores a row\'s words with their pictures in lib_questions (backend/library-drive.gs: figsOut_ before libCells_)');
  /* (2) */
  /* (each new figure a Drive file of its own since 23 Dec, the book having refused writes at 95 MB: figsFileOut_) */
  if (!/if \(back && back\.b64 === f\.b64\) return true;\s*\n\s*file\.setTrashed\(true\); return false;/.test(figs) || !/const ok = named\[h\] === true \|\| \(named\[h\] === false \? \(fresh\[h\] \|\| figsFileNew_\(all\[h\], madeIds\)\) : figsFileOut_\(all\[h\]\)\); if \(ok\) \{ at\[h\] = true;/.test(figs) || !/r\.getContentText\(\) === f\.type \+ ':' \+ f\.b64\) \{ out\[h\] = true;/.test(figs) || !/if \(v === f\.type \+ ':' \+ f\.b64\) \{[^\n]*return true; \}\s*file\.setTrashed\(true\); return false;/.test(figs)) out.push('a reference may be written for a figure whose file did not read back whole (figsFileOut_)');
  if (/sh\.getRange\(from, 1, rows\.length, width\)\.setValues/.test(figs)) out.push('figures are still written as cell text into the Figures book: one book grows without end');
  if (!/const served = figsIn_\(have\.json\);\s*if \(figsIn_\(json\) !== served\) return/.test(figs)) out.push('the migration may write a row that does not serve back as it was (figsMoveRow_)');
  /* (3) */
  if (!/tasks\[t\] = JSON\.parse\(figsIn_\(text\)\)/.test(lib)) out.push('a cached row is served with references, not its pictures (libContent_ cache)');
  if (!/JSON\.parse\(figsIn_\(have\.json\)\) : null/.test(lib)) out.push('a row read from the tab is served with references, not its pictures (libContent_)');
  if (!/content = JSON\.parse\(figsIn_\(have\.json\)\); \} catch/.test(lib)) out.push('the tools\' export gives references, not pictures (libExport_)');
  const P = pure(figs), png = 'iVBORw0KGgo' + 'A'.repeat(400) + 'Zz9+/=', jpg = '/9j/4AAQ' + 'B'.repeat(300) + '==', tiny = 'R0lGODlh';
  const words = JSON.stringify({ html: '<p><img src="data:image/png;base64,' + png + '" alt="a"></p><p>Fig. 1 again <img src="data:image/png;base64,' + png + '"> and <img src="data:image/jpeg;base64,' + jpg + '"> and a dot <img src="data:image/gif;base64,' + tiny + '"></p>', answer: '12' });
  let n = 0; const hashOf = b => 'a' + String(++n).padStart(31, '0');
  const seen = {}, hash = b => seen[b] || (seen[b] = hashOf(b)), s = P.figsSplit_(words, hash);
  if (/data:image\/(png|jpeg);base64,/.test(s.json)) out.push('a picture longer than the least kept stayed in the stored words');
  if (!/data:image\/gif;base64,R0lGODlh/.test(s.json)) out.push('a picture shorter than the least kept was taken out (nothing gained)');
  if (Object.keys(s.figs).length !== 2) out.push('one picture used twice is not kept once (' + Object.keys(s.figs).length + ' kept)');
  if (P.figsJoin_(s.json, s.figs) !== words) out.push('the words served back are not byte for byte the words written');
  if (P.figsJoin_(s.json, {}) !== s.json) out.push('a reference with no figure is not left as it is');
  if (P.figsRefs_(s.json).length !== 2) out.push('the references in the words are not all found');
  if (s.json.length > words.length / 3) out.push('the stored words are not much smaller than with their pictures');
  /* (4) a drawing (<svg>) is a figure too (26 Dec: the Questions book 70 MB, two thirds drawings, every papers pack refused); a short one stays */
  { const svg = '<svg viewBox=\\"0 0 9 9\\">' + '<line x1=\\"1\\" y1=\\"2\\" x2=\\"3\\" y2=\\"4\\"/>'.repeat(20) + '</svg>', dot = '<svg><circle r=\\"1\\"/></svg>';
    const w2 = JSON.stringify({ html: 'x' }).replace('x', '<p>Fig. 2</p>' + svg + '<p>again</p>' + svg + dot), s2 = P.figsSplit_(w2, hash);
    if (s2.json.indexOf('<line') !== -1 || Object.keys(s2.figs).length !== 1) out.push('a drawing (<svg>) stays in the stored words, or one drawn twice is not kept once');
    if (s2.json.indexOf(dot) === -1) out.push('a drawing shorter than the least kept was taken out');
    const L = require('../../js/shared-lost.js'), tok = JSON.parse(s2.json).html; if (!/<svg\b/.test(tok) || !L.lostTokens_({ html: tok }).includes('~grid')) out.push('the stored stub of a drawing no longer says a drawing (or a gridded one) to readers of the stored words (lostTokens_)');
    if (P.figsJoin_(s2.json, s2.figs) !== w2) out.push('a drawing is not served back byte for byte as it was stored'); }
  return out;
}
module.exports = { fail: 'a question\'s figures are stored in the Ledger, or are not served back exactly', pass: 'figures kept once in the Figures book, references in the words, served back byte for byte',
  run: (t, tr, p) => faults(p && p.p), breaks: ['store', 'new', 'ref', 'serve', 'join', 'svg', 'stub'].map(p => ({ what: p + ' taken out', p })) };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('figures-book: ' + x)); console.log('figures-book: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
