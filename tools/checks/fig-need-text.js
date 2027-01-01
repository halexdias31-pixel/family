/* @family. — tools/checks/fig-need-text.js AN EQUATION SHOWN AS TEXT, AND A SHAPE THE ANSWER DRAWS, NEED NO FIGURE (1 Jan: OCR H033 June 2016
   01 Q4 "the reaction shown below." then "N2 + 3H2 … 2NH3", H032 June 2025 01 Q22a "The equation is shown below.", AQA 7405's "Draw the shape
   of a BrF3 molecule … the shape you have drawn": js/shared-lost.js figNeedNow_ read "shown below" before a capital, and "the shape", as a
   figure shown, so each was withheld for a figure it never had). A reaction or equation "shown below" whose next line is one (" + " or an
   arrow), and readings shown below as text, are text; the shape a question asks drawn is its answer. Still a figure: a structure shown
   below ("alcohol A, shown below" then its drawing's labels), a displayed formula, a cross-section "shown below. The height …" (H556),
   the shape a question shows ("the shape below"). Planted: the equation rule taken out; the drawn-shape rule taken out.
   because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const F = path.join(__dirname, '..', '..', 'js', 'shared-lost.js');
const CUT = { equation: /\.replace\(\/\\b\(equations\?\|reactions\?\)[^\n]*?'\$1\$2'\)/, shape: /\.replace\(\/\\b\(\?:draw\|drawn\|influences\?[^\n]*?gi, ' '\)/ };
function load(plant) { let src = fs.readFileSync(F, 'utf8'); if (plant) { const t = src.replace(CUT[plant], ''); if (t === src) throw new Error('plant found nothing to change'); src = t; }
  const m = { exports: {} }; new Function('module', 'exports', 'require', src)(m, m.exports, require); return m.exports; }
const NONE = [
  ['an equation after "the reaction shown below."', '<p>Ammonia is made by the reaction shown below.</p><p>N<sub>2</sub> + 3H<sub>2</sub>       2NH<sub>3</sub></p><p>Which conditions will result in the greatest yield?</p>'],
  ['an equation after "The equation is shown below."', '<p>The equation is shown below.</p><p>Br<sub>2</sub>(aq) + 2NaOH(aq)        NaBr(aq) + NaBrO(aq) + H2O(l)</p><p>Explain what is meant by the term disproportionation.</p>'],
  ['a shape the answer draws', '<p>Draw the shape of a BrF3 molecule.</p><p>Include any lone pairs of electrons that influence the shape.</p><p>Explain why the BrF3 molecule has the shape you have drawn.</p><p>Shape</p>']];
const SOME = [
  ['a structure shown below', '<p>A chemist investigates two reactions of alcohol A, shown below.</p><p>OH</p><p>alcohol A</p><p>What is the systematic name of alcohol A?</p>'],
  ['a displayed formula shown below', '<p>The displayed formula for propene is shown below:</p><p>H           H                 H</p><p>What is the empirical formula of propene?</p>'],
  ['a cross-section shown below', '<p>The cross-section of the drum is shown below. The height of the drum is 2.0 m.</p>'],
  ['a shape shown', '<p>Work out the area of the shape below.</p>']];
function run(read, tracked, plant) {
  const L = load(plant && plant.p), out = [];
  NONE.forEach(([what, h]) => { if (L.learnFigNeed_(h)) out.push(what + ' is taken as a figure shown: withheld for a figure it never had'); });
  SOME.forEach(([what, h]) => { if (!L.learnFigNeed_(h)) out.push(what + ' is no longer taken as a figure shown'); });
  return out;
}
module.exports = { run, fail: 'an equation shown as text, or a shape the answer draws, is withheld as a lost figure', pass: 'an equation shown as text and a shape the answer draws need no figure; a drawing shown still does',
  breaks: [{ what: 'the equation rule taken out', p: 'equation' }, { what: 'the drawn-shape rule taken out', p: 'shape' }] };
if (require.main === module) { const o = run(), miss = module.exports.breaks.filter(b => !run(null, null, b).length); o.forEach(x => console.error('fig-need-text: ' + x));
  miss.forEach(b => console.error('fig-need-text: break not caught: ' + b.what));
  const bad = o.length || miss.length; console.log('fig-need-text: ' + (bad ? 'FAIL' : module.exports.pass)); process.exit(bad ? 1 : 0); }
