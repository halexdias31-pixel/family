/* @family. — tools/checks/fig-power-line.js A LINE THE PICTURE SHOWS, ITS POWERS LOST, IS NOT SHOWN TWICE (GCSE maths audit, 1 Jan: AQA 8300
   Nov 2017 3H Q15's choices "2xy  2xy  12x y  24x y" under the picture's "2xy² 2xy 12x³y² 24x⁴y³"; Nov 2021 2F Q27's "Volume of a sphere =  πr
   where r is the radius" beside its "4/3 πr³"): tools/gen/paper-pdfs.js withFigs drops a line whose words, run together, a redrawing holds
   with its powers and a fraction's lone figures taken out; a line the picture does not hold is kept. Planted: the rule taken out. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
function run(read, tracked, plant) {
  const out = []; let src = fs.readFileSync(path.join(__dirname, '../gen/paper-pdfs.js'), 'utf8');
  if (plant) src = src.replace("return flat(t).length >= 8 && pic.some(x => x.indexOf(flat(t)) !== -1); };", 'return false; };');
  const f = path.join(__dirname, '../gen/.plant-fig-power-line.js'); let P; try { fs.writeFileSync(f, src); P = require(f); } finally { try { fs.unlinkSync(f); } catch (e) { /* gone */ } delete require.cache[f]; }
  const W = P.withFigs; if (!W) return ['tools/gen/paper-pdfs.js does not export withFigs'];
  const FIG = /<svg><\/svg>/g, shown = h => h.replace(FIG, "[fig]");
  const fig = (words) => ({ q: 15, part: '', page: 1, clip: [50, 50, 400, 100], eq: false, svg: '<svg></svg>', words, name: '' });
  const a = { html: '<p>Circle the HCF of these.</p><p>2xy             2xy             12x y    24x y</p>' }; W(a, { place: '15', words: '' }, [fig(['2xy2', '2xy', '12x3y2', '24x4y3'])], new Set());
  if (/12x y/.test(a.html) || !/Circle the HCF/.test(a.html)) out.push('the choices shown twice, or the ask lost: ' + shown(a.html));
  const b = { html: '<p>The ball is a sphere.</p><p>Volume of a sphere =       πr where r is the radius</p>' }; W(b, { place: '15', words: '' }, [fig(['Volume', 'of', 'a', 'sphere', '=', '3', '4', 'πr3', 'where', 'r', 'is', 'the', 'radius'])], new Set());
  if (/πr where/.test(b.html) || !/The ball is a sphere/.test(b.html)) out.push('the formula shown twice, or a line it does not hold lost: ' + shown(b.html));
  return out;
}
module.exports = { run, fail: 'a line the picture shows is shown twice, its powers lost', pass: 'a line a redrawing holds, powers and all, is shown once, in the picture', breaks: [{ what: 'the rule taken out', p: 'off' }] };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length); o.forEach(x => console.error('fig-power-line: ' + x));
  console.log('fig-power-line: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
