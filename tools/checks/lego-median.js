/* @family. — tools/checks/lego-median.js A MIDDLE VALUE WITHOUT SORTING ALL (owner photos of 42218, 1 Jan: 12-34 s a photo on the live
   page, a third of it sorting whole colour lists for their middle). js/lego-recog.js median picks the value a sort would put in the middle
   (Hoare's select); every reading is the same as with a sort. Checked against a sort on made-up lists: odd, even, repeats, one value.
   Planted break: the select stops one place early. */
'use strict';
function run(read, tracked, plant) {
  let t = read('js/lego-recog.js'); if (plant && plant.file === 'js/lego-recog.js') t = plant.edit(t);
  const m = { exports: {} }; try { new Function('module', 'require', 'exports', t)(m, () => ({ K: {} }), m.exports); } catch (e) { return ['js/lego-recog.js does not load: ' + e.message]; }
  const R = m.exports; if (typeof R.median !== 'function') return ['js/lego-recog.js gives no median'];
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, out = [];
  for (let n = 1; n < 60; n++) for (let rep = 0; rep < 4; rep++) {
    const a = Array.from({ length: n }, () => rep & 1 ? Math.floor(rnd() * 4) : rnd() * 200 - 100), want = a.slice().sort((p, q) => p - q)[n >> 1], got = R.median(a);
    if (got !== want) { out.push('js/lego-recog.js median of ' + JSON.stringify(a) + ' is ' + got + ', a sort puts ' + want + ' in the middle'); return out; } }
  return out;
}
module.exports = { run, fail: 'a middle value must be the one a sort puts in the middle', pass: 'the middle value is picked without sorting all, as a sort would',
  breaks: [{ what: 'the select stops one place early', file: 'js/lego-recog.js', edit: t => t.replace('if (k <= j) hi = j;', 'if (k < j) hi = j;') }] };
