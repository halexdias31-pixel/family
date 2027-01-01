/* @family. — tools/checks/lego-slant.js A ROUND PART SEEN AT A SLANT IS STILL THAT PART (owner photos of 42218, 1 Jan: tyres lying tilted read
   27 x 17-21 mm against their 27.6 mm ring references, and no part was taken; with the width let shrink, pile 54.3 -> 57.8%, non-LEGO photos
   15.5% the same, whole local builds). js/lego-recog.js partOf lets a round reference's width (K.roundRef) shrink with the tilt down to
   K.slantMin of the length. A tyre read 27.5 x 19 mm is the 27.6 mm ring; a beam 1 x 3 read 24 x 8 mm (a third) is not. Planted break: no slant. */
'use strict';
const path = require('path');
function run(read, tracked, plant) {
  let t = read('js/lego-recog.js'); if (plant && plant.file === 'js/lego-recog.js') t = plant.edit(t);
  const m = { exports: {} }; try { new Function('module', 'require', 'exports', t)(m, p => require(path.join(__dirname, '..', '..', 'js', p)), m.exports); } catch (e) { return ['js/lego-recog.js does not load: ' + e.message]; }
  const R = m.exports, G = 16, ring = { part: 'tyre', len: 27.6, wid: 27.6, fill: 0.65, holes: 0, mask: new Float32Array(G * G), shd: new Float32Array(G * G) };
  const bad = [], got = (len, wid) => R.partOf({ len, wid, fill: 0.65, holes: 0, mask: ring.mask, shd: ring.shd }, [ring], 1).map(x => x[0])[0];
  if (got(27.5, 19) !== 'tyre') bad.push('a tyre read 27.5 x 19 mm (tilted) was not the 27.6 mm ring');
  if (got(24, 8)) bad.push('a beam read 24 x 8 mm (a third as wide) was taken for the 27.6 mm ring');
  return bad;
}
module.exports = { run, fail: 'a round part seen at a slant must still be that part', pass: 'a tilted tyre is its ring; a thin beam is not',
  breaks: [{ what: 'no slant', file: 'js/lego-recog.js', edit: t => t.replace('m.wid >= K.slantMin * m.len) dw', 'false) dw') }] };
