/* @family. — tools/checks/computed-keys.js A MATHS KEY COMPUTED FROM THE QUESTION (owner, 7 Dec; docs/derive.md "One wood chipper"): the
   marker's `compute` rows (data/settings/marking.json, js/mark-levels.js markComputed_) work out a sum's value, a percentage of an amount and a
   linear equation's root, a percentage change, one amount as a percentage of another, a fraction of an amount, a quadratic's roots, a pair of simultaneous equations, the HCF or LCM of whole numbers, a number rounded, an exact root or reciprocal, an amount shared in a ratio, a rectangle's area or perimeter, money at simple or compound interest, the mean, median or range of a listed set and a metric conversion from the question's own words, and refuse words whose markup they could lose (a root, a power). Where the private
   words are held (never in CI), every computed key must equal its scheme's key: a disagreement is a fault to look into (the scheme wins on the
   card). Planted: the solver's sign turned, the markup guard dropped, HCF and LCM swapped, rounding left to binary fractions, a share given to the other person. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..');
const ROWS = [['<p>Work out 3 + 4 &times; 2</p>', 11], ['Work out (2 + 3) × 4.', 20], ['<p>Work out <sup>3</sup>&frasl;<sub>4</sub> + <sup>1</sup>&frasl;<sub>8</sub></p>', 0.875],
  ['Work out 15% of 80', 12], ['Calculate 12.5% of £240', 30], ['Solve 3<i>x</i> + 5 = 20', 5], ['Solve 2(x - 3) = x + 4', 10], ['Solve 7 - w = 3w - 5', 3],
  ['Work out &radic;49', null], ['Work out 7<sup>2</sup> &times; 3<span class="x">1</span>', null], ['Solve x^2 = 9', [-3, 3]], ['<p>Solve x&sup2; + 5x + 6 = 0</p>', [-3, -2]], ["<p>Solve the simultaneous equations</p><p class='num'>5<i>x</i> &minus; 2<i>y</i> = 23<br>2<i>x</i> &minus; 3<i>y</i> = 18</p>", [3, -4]],
  ['Increase 80 by 15%', 92], ['Decrease £240 by 12.5%', 210], ['Write 18 as a percentage of 72', 25], ['Work out <sup>3</sup>&frasl;<sub>5</sub> of 40', 24], ['Work out 3/4 of £60', 45],
  ['Change 3.5 km to m.', 3500], ['Convert 250 g into kg', 0.25], ['Change 6 ounces to grams.', null], ['Describe the transformation.', null],
  ['Find the highest common factor (HCF) of 12, 18 and 21', 3], ['Find the lowest common multiple (LCM) of 6 and 8', 24], ['Find the lowest common multiple (LCM) of 10, 30 and 40', 120], ['Find the highest common factor of 0 and 8', null],
  ['Round 3.65 to 1 decimal place.', 3.7], ['Round 1.005 to 2 decimal places', 1.01], ['Round 0.0849 to one significant figure.', 0.08], ['Round 155 to the nearest ten.', 160], ['Round 39,462 to the nearest 1,000.', 39000], ['Round 99.96 to 1 decimal place.', 100], ['Round 7 to the nearest 30.', null],
  ['Find the square root of 64', 8], ['Work out the cube root of 125', 5], ['Find the square root of 50', null], ['Work out the value of the reciprocal of 0.625', 1.6], ['Find the reciprocal of 3', null],
  ['Adam and Bella share &pound;63 in the ratio 2 : 5 Work out how much money Bella receives.', 45], ['<p>Two friends share &pound;30 in the ratio 5 : 1</p><p>Work out the value of the smaller share.</p>', 5],
  ['Share £405 in the ratio 2:3', [162, 243]], ['Charlie and Daisy share some money in the ratio 2 : 5 Charlie receives &pound;28 Work out how much Daisy receives.', null],
  ['Natalie, Olivia and Hugo share 240 sweets in the ratio 3:5:4 How many more sweets does Olivia have than Hugo?', null],
  ['A rectangle is 17 cm long and 18 cm wide. Work out its area.', 306], ['A rectangle is 17 cm long and 18 cm wide. Work out its perimeter.', 70], ['A rectangle is 17 cm long and 18 m wide. Work out its area.', null],
  ['Carmen invests &pound;800 for 2 years in an account paying 3% compound interest. Work out the value of Carmen&rsquo;s investment at the end of 2 years.', 848.72],
  ['Jamal invests &pound;500 for 3 years in an account paying 4% simple interest. Work out the value of Jamal&#39;s investment at the end of 3 years', 560],
  ['Isaac invests &pound;2000 for 3 years in an account paying 4% compound interest. Work out how much interest Isaac made at the end of the 3 years.', 249.73],
  ['The points in each match are 62, 55, 40, 59 Work out the mean number of points scored', 54], ['Here are some numbers: 3, 9, 4, 7. Work out the median.', 5.5], ['Here are some numbers: 3, 9, 4. Work out the range.', 6],
  ['Here are some numbers: 3, 4, 4. Work out the mean.', null]];
function load(read, plant) {
  let lv = read('js/mark-levels.js');
  if (plant === 'sign') lv = lv.replace('null : -f0 / (f1 - f0); },', 'null : f0 / (f1 - f0); },');
  if (plant === 'common') lv = lv.replace('return /^highest/i.test(m[1]) ? g :', 'return /^lowest/i.test(m[1]) ? g :');
  if (plant === 'half') lv = lv.replace('if (k >= fp.length) return +s;', 'return Math.round(+s * Math.pow(10, k)) / Math.pow(10, k);');
  if (plant === 'share') lv = lv.replace('return i < 0 ? null : S[i]; },', 'return i < 0 ? null : S[R.length - 1 - i]; },');
  if (plant === 'compound') lv = lv.replace('const v = simple ? P * (1 + r * n) : P * Math.pow(1 + r, n)', 'const v = P * (1 + r * n)');
  if (plant === 'median') lv = lv.replace('return s.length % 2 ? s[(s.length - 1) / 2] :', 'return s.length % 2 ? s[(s.length - 1) / 2] : s[s.length / 2] || ');
  if (plant === 'guard') lv = lv.replace("if (/[<&√∛]/.test(", 'if (false && /[<&√∛]/.test(');
  const box = { WORDS_FILE: {} }; vm.runInNewContext(read('js/shared-marking.js') + '\n' + lv + '\nthis.C = markComputed_; this.N = markNumsOf_;', box);
  const D = { rows: JSON.parse(read('data/settings/marking.json')) }; return { C: h => box.C(h, D), N: box.N };
}
function faults(read, plant, words) {
  let M; try { M = load(read, plant); } catch (e) { return ['the marker does not load: ' + e.message]; }
  const out = [], one = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)),
    same = (a, b) => a === b || (Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((n, i) => one(n, b[i])) : a != null && b != null && !Array.isArray(a) && !Array.isArray(b) && one(a, b));
  ROWS.forEach(([h, want]) => { const v = M.C(h); if (!same(v, want)) out.push(JSON.stringify(h) + ' computes ' + v + ', not ' + want); });
  let n = 0;
  if (words) Object.keys(words).forEach(id => { const x = words[id], v = x.html && M.C(x.html); if (v == null) return;
    const k = M.N(String(x.answer || '').split(/&mdash;|—/)[0]); if (!k.length) return; n++;
    const want = Array.isArray(v) ? k.slice(0, v.length).map(n => n.v).sort((a, b) => a - b) : k[0].v, got = Array.isArray(v) ? v.slice().sort((a, b) => a - b) : v;
    if (!same(got, want)) out.push(id + ': computed ' + v + ', its scheme says ' + k.slice(0, [].concat(v).length).map(n => n.t).join(', ') + ' (the scheme wins; look into it)'); });
  if (words) console.log('computed-keys: ' + n + ' held questions computed and checked against their schemes');
  return out;
}
const held = () => { try { return JSON.parse(fs.readFileSync(path.join(process.env.LIB_ROOT || ROOT, 'data-private/questions.json'), 'utf8')); } catch (e) { return null; } };
module.exports = { fail: 'a computed maths key is wrong', pass: 'sums, percentages, equations and conversions computed from the question, lost markup refused',
  run: (read, tracked, plant) => faults(read, plant && plant.p, null), breaks: [{ what: 'the solver sign turned', p: 'sign' }, { what: 'the markup guard dropped', p: 'guard' }, { what: 'HCF and LCM swapped', p: 'common' }, { what: 'rounding by binary fractions', p: 'half' }, { what: 'a share given to the other person', p: 'share' }, { what: 'compound interest worked as simple', p: 'compound' }, { what: 'an even list\'s median its upper middle', p: 'median' }] };
if (require.main === module) { const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), f = faults(read, null, held()); f.slice(0, 40).forEach(x => console.error('computed-keys: ' + x));
  console.log('computed-keys: ' + (f.length ? f.length + ' fault(s)' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
