/* @family. — tools/checks/lego-hole-scale.js THE BEAMS' HOLES AGREE, THE ODD CHAIN LEFT OUT (owner photo of 42218, 1 Jan: three beams read
   0.158, 0.164 and 0.180 mm a pixel and two chains 0.632 and 0.791, at twice a stud's pitch; the median, 0.180, had only two votes near it, so
   the photo had no scale of its own and borrowed another's). js/lego-recog.js holeScale takes the votes' densest cluster. Planted break:
   the median again. */
'use strict';
function run(read, tracked, plant) {
  let t = read('js/lego-recog.js'); if (plant && plant.file === 'js/lego-recog.js') t = plant.edit(t);
  const m = { exports: {} }; try { new Function('module', 'require', 'exports', t)(m, () => ({ K: {} }), m.exports); } catch (e) { return ['js/lego-recog.js does not load: ' + e.message]; }
  const R = m.exports; if (!R.holeScale) return ['js/lego-recog.js gives no holeScale'];
  const v = [0.158, 0.164, 0.180, 0.632, 0.791], got = R.holeScale(v), lo = Math.min(...v.slice(0, 3)), hi = Math.max(...v.slice(0, 3));
  return got && got.mmPerPx >= lo && got.mmPerPx <= hi && got.agree === 3 ? [] : ['three agreeing beams and two odd chains gave ' + JSON.stringify(got) + ', not the three beams\' scale'];
}
module.exports = { run, fail: 'the beams\' holes must give the scale most of them agree on', pass: 'the densest cluster of hole votes gives the scale, odd chains left out',
  breaks: [{ what: 'the median again', file: 'js/lego-recog.js', edit: t => t.replace('near = lv.reduce(function (b, c) { var n = around(c); return n.length > b.length ? n : b; }, []);', 'near = around(lv.slice().sort(function (a, b) { return a - b; })[lv.length >> 1]);') }] };
