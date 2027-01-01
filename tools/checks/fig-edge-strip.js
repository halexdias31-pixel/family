/* @family. — tools/checks/fig-edge-strip.js A PAGE'S MARGIN STRIP IS NO FIGURE (GCSE maths audit, 1 Jan: Edexcel 1MA1 Nov 2019 3H Q17's graph
   shown beside a redrawn strip 18 pt wide and a page tall, the barred "DO NOT WRITE IN THIS AREA" column): tools/gen/paper-pdfs.js withFigs
   never shows a wordless redrawing no wider than a margin and ten times as tall; a tall narrow figure with words, and the question's own
   figure, are shown. Planted: the strip let through. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
function run(read, tracked, plant) {
  const out = []; let src = fs.readFileSync(path.join(__dirname, '../gen/paper-pdfs.js'), 'utf8');
  if (plant && plant.p === 'off') src = src.replace('return w > 0 && w <= 30 && h >= 10 * w; };', 'return false; };');
  if (plant && plant.p === 'label') src = src.replace('if (!f && !drawn && mine.some(x => x.eq && x.svg) && FIG_LABEL_P.test(t)) return;', '');
  const f = path.join(__dirname, '../gen/.plant-fig-edge-strip.js'); let P; try { fs.writeFileSync(f, src); P = require(f); } finally { try { fs.unlinkSync(f); } catch (e) { /* gone */ } delete require.cache[f]; }
  const fig = (clip, words, svg) => ({ q: 17, part: '', page: 15, clip, eq: false, svg: '<svg>' + svg + '</svg>', words, name: '' });
  const a = { html: '<p>Use the graph to find estimates.</p>' };
  P.withFigs(a, { place: '17', words: '' }, [fig([8.3, 87.3, 26.6, 742.7], [], 'strip'), fig([61, 55, 546.1, 510.9], ['y', 'x'], 'graph'), fig([40, 60, 60, 400], ['Height'], 'scale')], new Set());
  if (/strip/.test(a.html)) out.push('a page\'s margin strip is shown as a figure');
  if (!/graph/.test(a.html) || !/scale/.test(a.html)) out.push('the question\'s own figures are not all shown: ' + a.html);
  /* (and, the strip gone, a sum's stray letters beside the sum's own picture are the picture's: 1MA1 Nov 2019 3H Q10a's "x", "y") */
  const b = { html: '<p>x</p><p>Solve</p><p>y</p>' }; P.withFigs(b, { place: '10a', words: '' }, [Object.assign(fig([110, 58, 146, 95], ['x'], 'sum'), { eq: true, q: 10 })], new Set());
  if (/<p>[xy]<\/p>/.test(b.html) || !/Solve/.test(b.html)) out.push('a sum\'s stray letters are shown beside its picture: ' + b.html);
  return out;
}
module.exports = { run, fail: 'a page\'s margin strip is shown as a figure', pass: 'a page\'s margin strip is never a figure; the question\'s own are', breaks: [{ what: 'the strip let through', p: 'off' }, { what: 'a sum\'s stray letters shown', p: 'label' }] };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length); o.forEach(x => console.error('fig-edge-strip: ' + x));
  console.log('fig-edge-strip: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
