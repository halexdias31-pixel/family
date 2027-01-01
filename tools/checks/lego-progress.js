/* @family. — tools/checks/lego-progress.js THE LEGO CHECK'S PHOTOS ARE WORKED THROUGH ONE BY ONE, SAID, AND NEVER STUCK (owner, 25 Dec: a
   progress tag "Photo 3 of 8" while photos are worked through; 27 Dec: errors about 1 in 10,000). In js/view.js photosTaken_, the LEGO branch
   says photo-n-of as each photo is worked through (not when it is merely read), catches each photo on its own so one bad photo (a HEIC the
   browser cannot open, a huge JPEG) never stops the rest, and a file that cannot be read still moves on to the next. A rule of tools/ci.js. */
'use strict';
function run(text, tracked, plant) {
  const t = plant ? plant.text : text('js/view.js'), bad = [];
  const fn = (t.match(/function photosTaken_\([\s\S]*?\n {2}next\(0\); \}/) || [''])[0];
  if (!fn) return ['js/view.js: no photosTaken_ found'];
  const lego = (fn.match(/if \(lego\)[^\n]*/) || [''])[0];
  if (!/said\(/.test(lego) || !/legoPhoto_\(/.test(lego)) bad.push('js/view.js photosTaken_: the LEGO check does not say "Photo N of M" as each photo is worked through');
  if (!/\.catch\(/.test(lego)) bad.push('js/view.js photosTaken_: one LEGO photo that fails stops the rest (no catch per photo)');
  if (!/rd\.onerror\s*=/.test(fn)) bad.push('js/view.js photosTaken_: a photo that cannot be read stops the rest (no onerror)');
  return bad;
}
const base = () => require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'js', 'view.js'), 'utf8');
module.exports = { run,
  breaks: [
    { what: 'no catch per LEGO photo', get text() { return base().replace('return legoPhoto_(f, file); }).catch(() => null)', 'return legoPhoto_(f, file); })'); } },
    { what: 'progress said on read, not on work', get text() { return base().replace('said(n + i + 1); return legoPhoto_', 'return legoPhoto_'); } },
    { what: 'no onerror', get text() { return base().replace('rd.onerror = () => next(i + 1); ', ''); } }],
  fail: 'the LEGO check\'s photos are said and worked through one by one, none able to stop the rest',
  pass: 'the LEGO check\'s photos are said as worked through, each caught on its own' };
/* AND A PHOTO WHOSE PIECES' SCALE IS NOT SHARP BORROWS THE BATCH'S LAST SCALE (same size, same surface) rather than being dropped */
/* EACH PART'S OWN WORK ONCE UNPLANTED (CI, 1 Jan: 124 s, every one of the ~30 planted breaks ran every part's photos again): a part of this rule
   (each `layer_`) owns the breaks pushed after it, up to the next part; for a break it does not own, its faults are its unplanted run's, worked
   out once. A break is still caught by the part it breaks, run whole. */
const LAYERS_ = [], UNPLANTED_ = new Map();
const layer_ = (prev, body) => { const me = { from: module.exports.breaks.length }; LAYERS_.push(me);
  const owns = plant => { const i = module.exports.breaks.indexOf(plant), nx = LAYERS_[LAYERS_.indexOf(me) + 1]; return i === -1 || (i >= me.from && i < (nx ? nx.from : Infinity)); };
  return (text, tracked, plant) => { const bad = prev(text, tracked, plant); if (!plant || !owns(plant)) { if (!UNPLANTED_.has(me)) UNPLANTED_.set(me, body(text, tracked, null)); return bad.concat(UNPLANTED_.get(me)); }
    return bad.concat(body(text, tracked, plant)); }; };
const _run = module.exports.run;
module.exports.run = layer_((text, tracked, plant) => _run(text, tracked, plant && plant.text ? plant : null), (text, tracked, plant) => { const bad = [];
  let LC; try { LC = plant && plant.lc ? plant.lc : require('../../js/lego-check.js'); } catch (e) { return bad.concat('js/lego-check.js: ' + e.message); }
  const seen = { surface: [95, 0, 0], of: 3, w: 4000, h: 3000 }, prev = { sc: { mmPerPx: 0.1, sure: true }, seen };
  const u = LC.scaleUse({ from: 'pieces', sharp: 0, mmPerPx: 0.2 }, seen, prev, { pieces: { set: 3, library: 1.4 } }, false);
  if (!u.sc || u.sc.from !== 'borrowed') bad.push('js/lego-check.js scaleUse: a photo whose pieces\' scale is not sharp is dropped though the batch\'s last scale could be borrowed');
  return bad; });
module.exports.breaks.push({ what: 'unsharp pieces scale dropped', lc: { scaleUse: () => ({ said: 'lego-no-box' }) } });
/* AND A SET TYPED AS ON THE BOX ("42218") IS FOUND: js/lego-data.js loads it as "42218-1", and the card names it from the whole database */
const _run2 = module.exports.run;
module.exports.run = layer_(_run2, (text, tracked, plant) => { const bad = [];
  let D; try { D = plant && plant.ld ? plant.ld : require('../../js/lego-data.js'); } catch (e) { return bad.concat('js/lego-data.js: ' + e.message); }
  if (!D.setKey || D.setKey('42218') !== '42218-1' || D.setKey('42218-2') !== '42218-2') bad.push('js/lego-data.js: a set typed as on the box (42218) is not read as 42218-1');
  return bad; });
module.exports.breaks.push({ what: 'box number not normalised', ld: { setKey: t => t } });
/* AND A SHEET PHOTOGRAPHED AT AN ANGLE READS ITS PIECES AT THEIR TRUE SIZE (js/lego-recog.js flatten from the sheet's four corners), and a
   photo without the sheet takes its scale from the same pieces measured on the sheet (js/lego-check.js scaleFromSheetPieces) */
const _run3 = module.exports.run;
function skewed_(R, dst) { const W = 900, H = 680, img = { w: W, h: H, ch: 4, data: new Uint8ClampedArray(W * H * 4) }, inv = R.homography(dst, [[0, 0], [297, 0], [297, 210], [0, 210]]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const z = inv[6] * x + inv[7] * y + 1, u = (inv[0] * x + inv[1] * y + inv[2]) / z, v = (inv[3] * x + inv[4] * y + inv[5]) / z;
    let c = [60, 50, 40]; if (u >= 0 && u <= 297 && v >= 0 && v <= 210) c = u > 132 && u < 163.8 && v > 97 && v < 112.8 ? [200, 30, 20] : [240, 240, 235]; img.data.set([c[0], c[1], c[2], 255], (y * W + x) * 4); }
  return img; }
module.exports.run = layer_(_run3, (text, tracked, plant) => { const bad = [];
  const R = plant && plant.rec ? Object.assign({}, require('../../js/lego-recog.js'), plant.rec) : require('../../js/lego-recog.js');
  const LC = plant && plant.lc2 ? plant.lc2 : require('../../js/lego-check.js');
  const img = skewed_(R, [[260, 110], [760, 80], [880, 640], [40, 600]]), sc = R.scaleFromSheet(img, R.RULERS.a4), f = sc && R.flatten(img, sc);
  const ms = f ? (s => s.regions.map(r => R.measure(s, r, f.mmPerPx)))(R.segment(f.img, { mmPerPx: f.mmPerPx })) : [];
  if (ms.length !== 1 || Math.abs(ms[0].len / 31.8 - 1) > 0.05 || Math.abs(ms[0].wid / 15.8 - 1) > 0.08) bad.push('js/lego-recog.js flatten: a 31.8 x 15.8 mm brick on an angled sheet does not read at its size: ' + JSON.stringify(ms.map(m => [m.len, m.wid])));
  const mm = [31.8, 31.8, 15.8, 23.8, 7.8], b = LC.scaleFromSheetPieces(mm, mm.map(v => v / 0.25)), no = LC.scaleFromSheetPieces(mm, [100, 30, 12, 90, 4]);
  if (!b || Math.abs(b.mmPerPx - 0.25) > 1e-6 || no) bad.push('js/lego-check.js scaleFromSheetPieces: the same pieces do not lend the sheet\'s scale, or pieces that disagree do');
  return bad; });
module.exports.breaks.push({ what: 'angled sheet not made flat', rec: { flatten: (img, sc) => ({ img, mmPerPx: sc.mmPerPx }) } },
  { what: 'any pieces lend a scale', lc2: { scaleFromSheetPieces: () => ({ mmPerPx: 0.25 }) } });
/* AND A SQUARE PIECE TURNED ANY WAY READS ITS SIDE, NOT ITS DIAGONAL (js/lego-recog.js measure, K.squareEig): a 2x2 (15.8 mm) at 0.4 rad */
const _run4 = module.exports.run;
module.exports.run = layer_(_run4, (text, tracked, plant) => { const bad = [];
  const R = require('../../js/lego-recog.js'), K = R.K || {}, keep = K.squareEig; if (plant && plant.flatSquare) K.squareEig = 0;
  try { const W = 200, H = 200, img = { w: W, h: H, ch: 4, data: new Uint8ClampedArray(W * H * 4) }, half = 15.8 / 0.3 / 2;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = (x - 100) * Math.cos(0.4) + (y - 100) * Math.sin(0.4), v = -(x - 100) * Math.sin(0.4) + (y - 100) * Math.cos(0.4);
      const c = Math.abs(u) < half && Math.abs(v) < half ? [0, 85, 191] : [240, 240, 235]; img.data.set([c[0], c[1], c[2], 255], (y * W + x) * 4); }
    const seg = R.segment(img, { mmPerPx: 0.3 }), ms = seg.regions.map(r => R.measure(seg, r, 0.3));
    if (ms.length !== 1 || Math.abs(ms[0].len / 15.8 - 1) > 0.05) bad.push('js/lego-recog.js measure: a turned 15.8 mm square reads ' + JSON.stringify(ms.map(m => m.len.toFixed(1))) + ' mm (its diagonal)');
  } finally { K.squareEig = keep; }
  return bad; });
module.exports.breaks.push({ what: 'a square measured on its moments', flatSquare: true });
/* AND A LOOK-ALIKE OVER ITS COUNT IS READ AS THE ONE THE SET LACKS, never a part made up (js/lego-recog.js settle); a textured photo uses the
   gates measured on textured surfaces (js/lego-check.js sure, tools/lego-sure-merge.js), and none measured there means never sure */
const _run5 = module.exports.run;
module.exports.run = layer_(_run5, (text, tracked, plant) => { const bad = [];
  const R = plant && plant.settle ? Object.assign({}, require('../../js/lego-recog.js'), { settle: plant.settle }) : require('../../js/lego-recog.js');
  const inv = { p: [['3023', 4, 2, 0], ['3069b', 4, 1, 0]] }, f = (part, alts) => ({ part, color: 4, alts });
  const got = R.settle([f('3069b', [['3069b', 1], ['3023', 1.1]]), f('3069b', [['3069b', 1], ['3023', 1.4]]), f('3023', [['3023', 1]])], inv).map(x => x.part).sort().join();
  if (got !== '3023,3023,3069b') bad.push('js/lego-recog.js settle: two tiles read where the set holds one tile and two plates were not read as the plate: ' + got);
  const made = R.settle([f('3069b', [['3069b', 1], ['3023', 1.1]])], { p: [['3069b', 4, 1, 0], ['3023', 4, 1, 0]] }).map(x => x.part).join();
  if (made !== '3069b') bad.push('js/lego-recog.js settle: a piece the set holds was moved to fill a missing one: ' + made);
  const LC = require('../../js/lego-check.js'), M = plant && plant.merge ? plant.merge : require('../lego-sure-merge.js').merge;
  const st = { textured: true, agree: [1], margin: 1, typed: true, weights: [] };
  if (LC.sure(st, { agree: 0, margin: 0, tol: {} })) bad.push('js/lego-check.js sure: a textured photo was sure with no textured gates measured');
  if (!LC.sure(st, { agree: 0, margin: 0, tol: {}, textured: { agree: 0.5, margin: 0, tol: {} } })) bad.push('js/lego-check.js sure: a textured photo above its measured textured gates was not sure');
  const t = M([{ agree: 0.5, margin: 0.1, tol: { completeAt: 1, incompleteAbove: 3 } }, { agree: 0.7, margin: 0.05, tol: { completeAt: 0, incompleteAbove: 5 } }]);
  if (!t || t.agree !== 0.7 || t.margin !== 0.1 || t.tol.completeAt !== 0 || t.tol.incompleteAbove !== 5 || M([{ agree: 0.5, margin: null, tol: {} }])) bad.push('tools/lego-sure-merge.js: the textured gates are not the strictest of every run, or a run with a gate unset still made them');
  return bad; });
module.exports.breaks.push({ what: 'look-alikes never settled', settle: l => l }, { what: 'textured gates the loosest', merge: r => r[0] && r[0].tol ? r[0] : null });
/* AND A STRAY (nearest library part not the set's, every set part much farther) is left out of the set's count, never made one of its pieces
   (js/lego-recog.js again, K.strayGap; measured with tools/lego-accuracy.js --strays) */
const _run6 = module.exports.run;
module.exports.run = layer_(_run6, (text, tracked, plant) => { const bad = [];
  const R = require('../../js/lego-recog.js'), K = R.K, keep = K.strayGap; if (plant && plant.noStray) K.strayGap = 1e9;
  try { const W = 120, H = 120, img = { w: W, h: H, ch: 4, data: new Uint8ClampedArray(W * H * 4) };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = x > 40 && x < 93 && y > 40 && y < 67 ? [200, 30, 20] : [240, 240, 235]; img.data.set([c[0], c[1], c[2], 255], (y * W + x) * 4); }
    const seg = R.segment(img, { mmPerPx: 0.3 }), m = R.measure(seg, seg.regions[0], 0.3), ref = (part, len, wid) => Object.assign({}, m, { part, len, wid });
    const refs = [ref('3020', m.len, m.wid), ref('3001', 1.2 * m.len, 1.2 * m.wid)], f = { m, parts: R.partOf(m, refs, 5), part: '3020', color: 4 };
    const got = R.again([f], refs, R.palette({ 4: ['Red', 'C91A09', 0] }), { p: [['3001', 4, 1, 0]], n: {} })[0];
    if (got.part != null) bad.push('js/lego-recog.js again: a stray (nearest part not the set\'s) was counted as the set\'s ' + got.part);
  } catch (e) { bad.push('js/lego-recog.js again: ' + e.message); } finally { K.strayGap = keep; }
  return bad; });
module.exports.breaks.push({ what: 'strays counted as the set\'s', noStray: true });
/* AND THE MERGED SURE.JSON COUNTS EVERY SHEET PART'S SETS AND BATCHES (tools/lego-sure-merge.js, 28 Dec: it showed the first part's batches) */
const _run7 = module.exports.run;
module.exports.run = layer_(_run7, (text, tracked, plant) => { const bad = [];
  const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'sure-'));
  try { const g = { agree: 0, margin: 0.1, tol: { completeAt: 0, incompleteAbove: 2 } };
    fs.writeFileSync(path.join(d, 'a.json'), JSON.stringify(Object.assign({ sets: 50, batches: 80 }, g))); fs.writeFileSync(path.join(d, 'b.json'), JSON.stringify(Object.assign({ sets: 50, batches: 90 }, g)));
    execFileSync(process.execPath, [plant && plant.mergeTool ? plant.mergeTool : path.join(__dirname, '..', 'lego-sure-merge.js'), '--out', path.join(d, 'o.json'), '--sheet', path.join(d, 'a.json'), path.join(d, 'b.json')], { stdio: 'ignore' });
    const o = JSON.parse(fs.readFileSync(path.join(d, 'o.json'), 'utf8')); if (o.sets !== 100 || o.batches !== 170) bad.push('tools/lego-sure-merge.js: the merged sets/batches are ' + o.sets + '/' + o.batches + ', not every part\'s (100/170)');
  } catch (e) { bad.push('tools/lego-sure-merge.js: ' + e.message); } finally { fs.rmSync(d, { recursive: true, force: true }); }
  return bad; });
/* AND A PHONE PHOTO'S GATES MEASURED BUT UNSET (sure.json `photo: null`) MEAN NEVER SURE; set, the stricter of the two (js/lego-check.js) */
const _run8 = module.exports.run;
module.exports.run = layer_(_run8, (text, tracked, plant) => { const bad = [];
  const LC = plant && plant.lc3 ? plant.lc3 : require('../../js/lego-check.js'), st = { agree: [1], margin: 1, typed: true, weights: [] }, T = { agree: 0, margin: 0, tol: { completeAt: 0, incompleteAbove: 2 } };
  if (LC.sure(st, Object.assign({}, T, { photo: null }))) bad.push('js/lego-check.js sure: sure though the phone-photo gates were measured and could not be set');
  if (!LC.sure(st, T)) bad.push('js/lego-check.js sure: not sure with plain sheet gates passed');
  if (LC.sure(Object.assign({}, st, { agree: [0.5] }), Object.assign({}, T, { photo: { agree: 0.9, margin: 0, tol: T.tol } }))) bad.push('js/lego-check.js sure: the phone-photo agreement gate (0.9) was not applied');
  return bad; });
module.exports.breaks.push({ what: 'unset photo gates ignored', lc3: Object.assign({}, require('../../js/lego-check.js'), { sure: (st, T) => require('../../js/lego-check.js').sure(st, Object.assign({}, T, { photo: undefined })) }) });
/* AND A TEXTURED PHOTO IS HELD TO THE TEXTURED GATES THEMSELVES, not merely their presence (28 Dec: textured agreement 1 was not applied) */
const _run9 = module.exports.run;
module.exports.run = layer_(_run9, (text, tracked, plant) => { const bad = [];
  const LC = require('../../js/lego-check.js'), T = { agree: 0, margin: 0, tol: {}, textured: { agree: 1, margin: 0, tol: {} } };
  if (LC.sure({ textured: true, agree: [0.5], margin: 1, typed: true, weights: [] }, T)) bad.push('js/lego-check.js sure: a textured photo below the textured agreement gate (1) was sure');
  return bad; });
/* AND THE REFERENCE DOWNLOAD PER CHECK IS CAPPED (tools/lego-refs.js budget, 28 Dec: the flat bins in all, and one set's shadowed views; over
   either, the data build fails and publishes nothing) */
const _run10 = module.exports.run;
module.exports.run = layer_(_run10, (text, tracked, plant) => { const bad = [];
  const fs = require('fs'), os = require('os'), path = require('path'), RF = plant && plant.refs ? plant.refs : require('../lego-refs.js'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'refs-'));
  try { const O = path.join(d, 'ref'), S = path.join(d, 'set'); [path.join(O, 'lit'), S].forEach(x => fs.mkdirSync(x, { recursive: true }));
    fs.writeFileSync(path.join(O, 'b1.json'), JSON.stringify([['a', 1, 1]])); fs.writeFileSync(path.join(O, 'index.json'), '["b1"]');
    fs.writeFileSync(path.join(O, 'lit', RF.litFile('a/1')), JSON.stringify([['a/1', 1, 1]])); fs.writeFileSync(path.join(S, '00.json'), JSON.stringify({ 'T-1': { p: [['a/1', 4, 1, 0]] } }));
    const none = { flatMaxBytes: 0, litSetMaxBytes: 0 }, ample = { flatMaxBytes: 1e3, litSetMaxBytes: 1e3 }, over = RF.budget(O, d, none);
    if (!over.some(x => /flat/.test(x))) bad.push('tools/lego-refs.js budget: flat references over their cap pass');
    if (!over.some(x => /T-1/.test(x))) bad.push('tools/lego-refs.js budget: a set\'s shadowed views over their cap pass');
    if (RF.budget(O, d, ample).length) bad.push('tools/lego-refs.js budget: references within their caps fail');
  } catch (e) { bad.push('tools/lego-refs.js budget: ' + e.message); } finally { fs.rmSync(d, { recursive: true, force: true }); }
  return bad; });
module.exports.breaks.push({ what: 'reference download not capped', refs: Object.assign({}, require('../lego-refs.js'), { budget: () => [] }) },
  { what: 'shadowed views not capped', refs: Object.assign({}, require('../lego-refs.js'), { budget: (o, d, c) => require('../lego-refs.js').budget(o, d, Object.assign({}, c, { litSetMaxBytes: Infinity })) }) });
/* AND NO RULER IS TAKEN FROM WHAT IS NOT ONE (owner photo, 28 Dec: a cardboard box read as the recommended box, and a sheet run into a pale box wall
   read as the sheet): walls not in the box's shape are no box, and a sheet with corners on the photo's edge is no sheet (js/lego-recog.js) */
const _run11 = module.exports.run;
module.exports.run = layer_(_run11, (text, tracked, plant) => { const bad = [];
  const R = require('../../js/lego-recog.js'), K = R.K, keep = [K.boxAspectTol, K.sheetEdgeCorners];
  const keepClear = K.boxClear; if (plant && plant.anyBox) { K.boxAspectTol = Infinity; K.boxClear = Infinity; } if (plant && plant.edgeSheet) K.sheetEdgeCorners = 4; // (anyBox sets the clear-walls test aside too, tools/checks/lego-box-safe.js, so the shape is what is tested)
  try { const W = 160, H = 150, pic = f => { const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d.set(f(x, y).concat(255), (y * W + x) * 4); return { w: W, h: H, ch: 4, data: d }; };
    // a near-square block filling the middle: rows and columns full, but not the box's 335 x 210 shape
    if (R.scaleFromBox(pic((x, y) => x > 20 && x < 140 && y > 10 && y < 140 ? [240, 240, 235] : [120, 90, 60]), R.RULERS.rub9)) bad.push('js/lego-recog.js scaleFromBox: walls not in the box\'s shape were taken for the box');
    // a pale region running off the photo's top edge (two corners on it)
    if (R.scaleFromSheet(pic((x, y) => x > 40 && x < 120 && y < 130 ? [240, 240, 235] : [120, 90, 60]), R.RULERS.a4)) bad.push('js/lego-recog.js scaleFromSheet: a sheet with corners on the photo\'s edge was taken for the sheet');
  } catch (e) { bad.push('js/lego-recog.js rulers: ' + e.message); } finally { K.boxAspectTol = keep[0]; K.sheetEdgeCorners = keep[1]; K.boxClear = keepClear; }
  return bad; });
module.exports.breaks.push({ what: 'any full rows taken for the box', anyBox: true }, { what: 'a sheet run off the photo taken for the sheet', edgeSheet: true });
/* AND THE REFERENCES PACK TIGHT AND COME BACK THE SAME (js/lego-recog.js pack/unpack, 28 Dec: the shadowed views went over their download cap):
   a measured piece packed and unpacked is the same picture, and its packed picture is no longer than the old base64 bytes */
const _run12 = module.exports.run;
module.exports.run = layer_(_run12, (text, tracked, plant) => { const bad = [];
  const R = plant && plant.rec2 ? plant.rec2 : require('../../js/lego-recog.js'), G = R.K.grid, m = { len: 31.8, wid: 15.8, fill: 0.9, holes: 0, mask: new Float32Array(G * G), shd: new Float32Array(G * G) };
  for (let i = 0; i < G * G; i++) { const x = i % G, y = (i - x) / G; if (x > 3 && x < 16 && y > 6 && y < 13) { m.mask[i] = 1; m.shd[i] = (x - 10) / 10; } }
  try { const p = R.pack('3001', m), u = R.unpack(p), q = R.unpack(R.pack('3001', u));
    if ([...u.mask].some((v, i) => Math.abs(v - q.mask[i]) > 1e-6) || [...u.shd].some((v, i) => Math.abs(v - q.shd[i]) > 1e-6)) bad.push('js/lego-recog.js pack/unpack: a reference does not come back the same');
    if ([...u.mask].some((v, i) => Math.abs(v - m.mask[i]) > 1 / R.K.levels) || [...u.shd].some((v, i) => m.mask[i] && Math.abs(v - m.shd[i]) > 2 / R.K.levels)) bad.push('js/lego-recog.js pack/unpack: the mask or the shade is lost in packing');
    if (p.slice(5).join('').length > Math.ceil(G * G / 3) * 4) bad.push('js/lego-recog.js pack: the packed picture is longer than the old base64 bytes');
  } catch (e) { bad.push('js/lego-recog.js pack/unpack: ' + e.message); }
  return bad; });
module.exports.breaks.push({ what: 'the shade lost in unpacking', rec2: Object.assign({}, require('../../js/lego-recog.js'), { unpack: r => { const u = require('../../js/lego-recog.js').unpack(r); u.shd = u.shd.map(() => 0); return u; } }) },
  { what: 'packed loose', rec2: Object.assign({}, require('../../js/lego-recog.js'), { pack: (p, m) => require('../../js/lego-recog.js').pack(p, m).concat('x'.repeat(1000)) }) });
/* AND THE SHEET IS FOUND BY ITS STRAIGHT EDGES INSIDE A BOX, AND REFUSED WHEN THE EDGES DO NOT HOLD IT (js/lego-recog.js scaleFromSheetEdges,
   owner photo 28 Dec; the rule set on rendered sheet-in-box scenes): a turned sheet beside a pale wall, pieces on it, light falling off, gives
   its four corners (the check's scale, js/lego-check.js scaleOf); the same sheet run into a wall of its own colour is refused, not cut short */
const _run13 = module.exports.run;
module.exports.run = layer_(_run13, (text, tracked, plant) => { const bad = [];
  const R = require('../../js/lego-recog.js'), LC = require('../../js/lego-check.js'), K = R.K, keep = [K.edgeOutside, K.edgeStep, K.edgeSides];
  if (plant && plant.edgeAny) { K.edgeOutside = Infinity; K.edgeSides = 0; } if (plant && plant.edgeNone) K.edgeStep = 0;
  try { const W = 1000, H = 900, q = [[180, 170], [860, 230], [820, 720], [150, 660]], occ = [[300, 300, 360, 330], [500, 400, 600, 440], [650, 520, 700, 600], [250, 500, 330, 540]];
    const inq = (x, y) => { let s = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); if (!s) s = Math.sign(c); else if (c && Math.sign(c) !== s) return false; } return true; };
    const pic = (wallX, wc) => { const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let c = x > wallX ? wc : [175, 150, 115]; if (inq(x, y)) c = [236, 236, 240];
      for (const o of occ) if (x > o[0] && x < o[2] && y > o[1] && y < o[3]) c = [30, 30, 35]; const k = 1 - 0.3 * x / W; d.set([c[0] * k, c[1] * k, c[2] * k, 255], (y * W + x) * 4); } return { w: W, h: H, ch: 4, data: d }; };
    const r = R.scaleFromSheetEdges(pic(840, [200, 197, 190]), R.RULERS.a4), long = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]);
    if (!r || !r.corners || q.some(p => Math.min(...r.corners.map(c => Math.hypot(c[0] - p[0], c[1] - p[1]))) > 0.02 * long)) bad.push('js/lego-recog.js scaleFromSheetEdges: a turned sheet beside a pale wall was not found by its four edges');
    if (R.scaleFromSheetEdges(pic(700, [236, 236, 240]), R.RULERS.a4)) bad.push('js/lego-recog.js scaleFromSheetEdges: a sheet run into a wall of its own colour was cut short and taken, not refused');
  } catch (e) { bad.push('js/lego-recog.js scaleFromSheetEdges: ' + e.message); } finally { K.edgeOutside = keep[0]; K.edgeStep = keep[1]; K.edgeSides = keep[2]; }
  return bad; });
module.exports.breaks.push({ what: 'a sheet\'s edges taken whatever they leave out', edgeAny: true }, { what: 'the sheet in a box not found by its edges', edgeNone: true });
/* AND THE SHEET'S EDGES ARE ASKED FIRST, AND THE BOX ONLY WHEN IT FILLS THE PHOTO (rendered sheet scenes, 28 Dec: the box and the plain sheet
   gave a wrong scale in 5 of 80 photos, the edges none): a sheet beside a wall that the plain sheet also reads is scaled by its edges, and a
   small patch of full rows in the box's shape is no box */
const _run14 = module.exports.run;
module.exports.run = layer_(_run14, (text, tracked, plant) => { const bad = [];
  const fs = require('fs'), path = require('path'), Mod = require('module'), R = require('../../js/lego-recog.js'), K = R.K, keep = K.boxShare;
  let LC = require('../../js/lego-check.js');
  if (plant && plant.oldOrder) { const f = path.join(__dirname, '..', '..', 'js', 'lego-check.js'), m = new Mod(f); m.filename = f; m.paths = Mod._nodeModulePaths(path.dirname(f));
    m._compile(fs.readFileSync(f, 'utf8').replace('return Rr().scaleFromSheetEdges(img, Rr().RULERS.a4, why) || Rr().scaleFromBox(img, Rr().RULERS.rub9, why && why.box);', 'return Rr().scaleFromBox(img, Rr().RULERS.rub9) || Rr().scaleFromSheet(img, Rr().RULERS.a4) || Rr().scaleFromSheetEdges(img, Rr().RULERS.a4, why);'), f); LC = m.exports; }
  const keepClear2 = K.boxClear; if (plant && plant.anyPatch) { K.boxShare = 0; K.boxClear = Infinity; }
  const keepRamp = K.bgRamp; K.bgRamp = Infinity; // the scene's light falls off so the plain sheet reads it wrong: left unleveled, so the order is what is tested
  try { const W = 1000, H = 900, q = [[180, 170], [860, 230], [820, 720], [150, 660]], occ = [[300, 300, 360, 330], [500, 400, 600, 440], [650, 520, 700, 600], [250, 500, 330, 540]];
    const inq = (x, y) => { let s = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); if (!s) s = Math.sign(c); else if (c && Math.sign(c) !== s) return false; } return true; };
    const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let c = x > 840 ? [200, 197, 190] : [175, 150, 115]; if (inq(x, y)) c = [236, 236, 240];
      for (const o of occ) if (x > o[0] && x < o[2] && y > o[1] && y < o[3]) c = [30, 30, 35]; const k = 1 - 0.3 * x / W; d.set([c[0] * k, c[1] * k, c[2] * k, 255], (y * W + x) * 4); }
    const r = LC.scaleOf({ w: W, h: H, ch: 4, data: d }); if (!r || !r.edges) bad.push('js/lego-check.js scaleOf: a sheet beside a wall was scaled by the plain sheet, not by its four edges');
    const w2 = 400, h2 = 350, p = new Uint8ClampedArray(w2 * h2 * 4); for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) p.set(((x > 100 && x < 150) || (y > 100 && y < 180) ? [240, 240, 235] : [120, 90, 60]).concat(255), (y * w2 + x) * 4);
    if (R.scaleFromBox({ w: w2, h: h2, ch: 4, data: p }, R.RULERS.rub9)) bad.push('js/lego-recog.js scaleFromBox: a small patch of full rows in the box\'s shape was taken for the box');
  } catch (e) { bad.push('js/lego-check.js scaleOf: ' + e.message); } finally { K.boxShare = keep; K.bgRamp = keepRamp; K.boxClear = keepClear2; }
  return bad; });
module.exports.breaks.push({ what: 'the plain sheet asked before the sheet\'s edges', oldOrder: true }, { what: 'any patch of full rows taken for the box', anyPatch: true });
/* AND A PILE RIGHT ACROSS THE SHEET IS REFUSED OR SCALED RIGHT, never cut short (rendered scenes, 28 Dec: the plain sheet gave a wrong scale
   in 4 of 30, the edges refused all 30): js/lego-check.js scaleOf gives no scale, or one within 3% of the sheet's */
const _run15 = module.exports.run;
module.exports.run = layer_(_run15, (text, tracked, plant) => { const bad = [];
  const R = require('../../js/lego-recog.js'), K = R.K, keep = K.edgeOutside; let LC = require('../../js/lego-check.js');
  const keepRamp = K.bgRamp; K.bgRamp = Infinity; // unleveled, as in the scene above: the fallback is what is tested
  if (plant && plant.crossSheet) { const LC0 = LC; LC = Object.assign({}, LC0, { scaleOf: img => LC0.scaleOf(img) || R.scaleFromSheet(img, R.RULERS.a4) }); }
  try { const W = 1000, H = 900, q = [[180, 170], [860, 230], [820, 720], [150, 660]];
    const inq = (x, y) => { let s = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); if (!s) s = Math.sign(c); else if (c && Math.sign(c) !== s) return false; } return true; };
    const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let c = x > 840 ? [200, 197, 190] : [175, 150, 115]; if (inq(x, y)) c = [236, 236, 240];
      if (y > 420 && y < 510 && x > 100 && x < 920) c = Math.floor(x / 40) % 2 ? [30, 30, 35] : [200, 30, 20]; const k = 1 - 0.3 * x / W; d.set([c[0] * k, c[1] * k, c[2] * k, 255], (y * W + x) * 4); }
    const L = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), truth = (297 / ((L(q[0], q[1]) + L(q[2], q[3])) / 2) + 210 / ((L(q[1], q[2]) + L(q[3], q[0])) / 2)) / 2, r = LC.scaleOf({ w: W, h: H, ch: 4, data: d });
    if (r && Math.abs(r.mmPerPx / truth - 1) > 0.03) bad.push('js/lego-check.js scaleOf: a pile right across the sheet gave a wrong scale (' + r.mmPerPx.toFixed(3) + ' mm/px, the sheet ' + truth.toFixed(3) + ')');
  } catch (e) { bad.push('js/lego-check.js scaleOf: ' + e.message); } finally { K.edgeOutside = keep; K.bgRamp = keepRamp; }
  return bad; });
module.exports.breaks.push({ what: 'the plain sheet kept as a fallback', crossSheet: true });
/* AND THE SHEET FINDER'S GATE COMES FROM THE DATA WORKFLOW (tools/lego-edges.js, merged by tools/lego-sure-merge.js --edges, the strictest
   part; a part missing publishes nothing) and is the one used (js/lego-recog.js scaleFromSheetEdges why.gate, from sure.json's edges) */
const _run17 = module.exports.run;
module.exports.run = layer_(_run17, (text, tracked, plant) => { const bad = [];
  const fs = require('fs'), os = require('os'), path = require('path'), Mod = require('module'), { spawnSync } = require('child_process'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'edges-'));
  let R = require('../../js/lego-recog.js');
  if (plant && plant.gateIgnored) { const f = path.join(__dirname, '..', '..', 'js', 'lego-recog.js'), m = new Mod(f); m.filename = f; m.paths = Mod._nodeModulePaths(path.dirname(f)); m._compile(fs.readFileSync(f, 'utf8').replace('why && why.gate != null ? why.gate : K.edgeOutside', 'K.edgeOutside'), f); R = m.exports; }
  try { const g = { agree: 0, margin: 0.1, tol: { completeAt: 0, incompleteAbove: 2 }, sets: 1, batches: 1 }, e = o => Object.assign({ photos: 30, right: 20, wrong: 2, none: 8 }, o);
    fs.writeFileSync(path.join(d, 's.json'), JSON.stringify(g)); fs.writeFileSync(path.join(d, 'a.json'), JSON.stringify(e({ outside: 0.02 }))); fs.writeFileSync(path.join(d, 'b.json'), JSON.stringify(e({ outside: 0.015 })));
    const tool = plant && plant.edgesLoose ? path.join(d, 'm.js') : path.join(__dirname, '..', 'lego-sure-merge.js');
    if (plant && plant.edgesLoose) fs.writeFileSync(tool, fs.readFileSync(path.join(__dirname, '..', 'lego-sure-merge.js'), 'utf8').replace('Math.min(...E.map(e => e.outside))', 'Math.max(...E.map(e => e.outside))').replace(/process\.exit\(1\); \}\n {4}S\.edges/, '}\n    S.edges'));
    const run = (...f) => spawnSync(process.execPath, [tool, '--out', path.join(d, 'o.json'), '--sheet', path.join(d, 's.json'), '--edges', ...f.map(x => path.join(d, x))], { encoding: 'utf8' });
    const ok = run('a.json', 'b.json'), o = ok.status === 0 ? JSON.parse(fs.readFileSync(path.join(d, 'o.json'), 'utf8')) : null;
    if (!o || !o.edges || o.edges.outside !== 0.015) bad.push('tools/lego-sure-merge.js --edges: the sheet finder\'s gate is not the strictest of its parts (0.015): ' + JSON.stringify(o && o.edges));
    fs.rmSync(path.join(d, 'o.json'), { force: true }); if (run('a.json', 'missing.json').status === 0) bad.push('tools/lego-sure-merge.js --edges: an edges part missing still published');
    // the gate passed in is the one used: a right sheet with gate 0 (none of the paper may lie outside) and a tiny share outside is refused
    const W = 1000, H = 900, q = [[180, 170], [860, 230], [820, 720], [150, 660]], img = { w: W, h: H, ch: 4, data: new Uint8ClampedArray(W * H * 4) };
    const inq = (x, y) => { let s = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); if (!s) s = Math.sign(c); else if (c && Math.sign(c) !== s) return false; } return true; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = inq(x, y) ? [236, 236, 240] : [175, 150, 115], k = 1 - 0.3 * x / W; img.data.set([c[0] * k, c[1] * k, c[2] * k, 255], (y * W + x) * 4); }
    const w1 = {}; R.scaleFromSheetEdges(img, R.RULERS.a4, w1);
    if (w1.outside > 0 && R.scaleFromSheetEdges(img, R.RULERS.a4, { gate: w1.outside / 2 })) bad.push('js/lego-recog.js scaleFromSheetEdges: the gate measured by the data workflow (why.gate) is not the one used');
  } catch (e) { bad.push('the sheet finder\'s gate: ' + e.message); } finally { fs.rmSync(d, { recursive: true, force: true }); }
  return bad; });
module.exports.breaks.push({ what: 'the loosest edges gate kept, or a missing part published', edgesLoose: true }, { what: 'the measured edges gate ignored', gateIgnored: true });

/* AND THE LIGHT IS READ FROM THE SHEET (28 Dec: a light falling off across the sheet read its dark side as one great piece): js/lego-recog.js
   segment levels the sheet's lightness cell by cell (level). A sheet falling to 60% across with one red piece on it gives that one piece. */
const _run18 = module.exports.run;
module.exports.run = layer_(_run18, (text, tracked, plant) => { const bad = [];
  const R = require('../../js/lego-recog.js'), keep = R.K.bgRamp; if (plant && plant.levelOff) R.K.bgRamp = 1e9;
  try { const W = 400, H = 300, d = new Uint8Array(W * H * 3);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = 1 - 0.4 * x / W, i = (y * W + x) * 3, p = x > 180 && x < 220 && y > 130 && y < 170; d[i] = p ? 180 : 250 * k; d[i + 1] = p ? 30 : 250 * k; d[i + 2] = p ? 30 : 250 * k; }
    const s = R.segment({ w: W, h: H, data: d, ch: 3 });
    if (s.regions.length !== 1) bad.push('js/lego-recog.js segment: a sheet in uneven light (falling to 60% across) with one piece on it gives ' + s.regions.length + ' pieces, not 1: the light is not read from the sheet');
  } catch (e) { bad.push('the light from the sheet: ' + e.message); } finally { R.K.bgRamp = keep; }
  return bad; });
module.exports.breaks.push({ what: 'the sheet light not leveled', levelOff: true });

/* AND THE BOX FINDER'S GATE COMES FROM THE DATA WORKFLOW TOO (28 Dec): tools/lego-sure-merge.js --edges writes box.share as the widest walls any
   shard's sheet photos fooled the box finder with, never under K.boxShare (the strictest), and js/lego-recog.js scaleFromBox uses why.boxShare. */
const _run19 = module.exports.run;
module.exports.run = layer_(_run19, (text, tracked, plant) => { const bad = [];
  const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process'), R = require('../../js/lego-recog.js'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'box-'));
  try { const e = o => JSON.stringify(Object.assign({ outside: 0.02, photos: 30, right: 20, wrong: 2, none: 8 }, o)), K = R.K;
    fs.writeFileSync(path.join(d, 's.json'), JSON.stringify({ agree: 0, margin: 0.1, tol: { completeAt: 0, incompleteAbove: 2 }, sets: 1, batches: 1 }));
    fs.writeFileSync(path.join(d, 'a.json'), e({ box: K.boxShare + 0.1 })); fs.writeFileSync(path.join(d, 'b.json'), e({ box: K.boxShare + 0.2 })); fs.writeFileSync(path.join(d, 'c.json'), e({ box: 0.1 }));
    let tool = path.join(__dirname, '..', 'lego-sure-merge.js');
    if (plant && plant.boxLoose) { tool = path.join(d, 'm.js'); fs.writeFileSync(tool, fs.readFileSync(path.join(__dirname, '..', 'lego-sure-merge.js'), 'utf8').replace("require('../js/lego-recog.js')", 'require(' + JSON.stringify(path.join(__dirname, '..', '..', 'js', 'lego-recog.js')) + ')').replace('Math.max(Rec_K().boxShare, ...E.map(e => e.box || 0))', 'Math.min(...E.map(e => e.box || 0))')); }
    const run = (...f) => { fs.rmSync(path.join(d, 'o.json'), { force: true }); const r = spawnSync(process.execPath, [tool, '--out', path.join(d, 'o.json'), '--sheet', path.join(d, 's.json'), '--edges', ...f.map(x => path.join(d, x))], { encoding: 'utf8' }); return r.status === 0 ? JSON.parse(fs.readFileSync(path.join(d, 'o.json'), 'utf8')) : null; };
    const o1 = run('a.json', 'b.json'), o2 = run('c.json');
    if (!o1 || !o1.box || Math.abs(o1.box.share - (K.boxShare + 0.2)) > 1e-9) bad.push('tools/lego-sure-merge.js --edges: the box gate is not the widest walls any part was fooled by: ' + JSON.stringify(o1 && o1.box));
    if (!o2 || !o2.box || o2.box.share < K.boxShare) bad.push('tools/lego-sure-merge.js --edges: the box gate fell under K.boxShare: ' + JSON.stringify(o2 && o2.box));
    // the gate passed in is used: a box spanning the whole photo is refused when the gate asks for more than it spans
    const W = 300, H = 250, p = new Uint8ClampedArray(W * H * 4), b = [20, 20, 280, 20 + 260 * K.rub9[1] / K.rub9[0]];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const wall = (Math.abs(x - b[0]) < 2 || Math.abs(x - b[2]) < 2) && y >= b[1] && y <= b[3] || (Math.abs(y - b[1]) < 2 || Math.abs(y - b[3]) < 2) && x >= b[0] && x <= b[2]; p.set((wall ? [90, 90, 95] : [236, 236, 240]).concat(255), (y * W + x) * 4); }
    const img = { w: W, h: H, ch: 4, data: p }, w0 = {}, ok = R.scaleFromBox(img, R.RULERS.rub9, w0);
    const scale = plant && plant.boxGateIgnored ? (i, m, w) => R.scaleFromBox(i, m) : R.scaleFromBox;
    if (ok && w0.share > 0 && scale(img, R.RULERS.rub9, { boxShare: w0.share + 0.01 })) bad.push('js/lego-recog.js scaleFromBox: the gate measured by the data workflow (why.boxShare) is not the one used');
    if (!ok) bad.push('js/lego-recog.js scaleFromBox: a plain box filling the photo was not read (the box gate check has nothing to test)');
  } catch (e) { bad.push('the box finder\'s gate: ' + e.message); } finally { fs.rmSync(d, { recursive: true, force: true }); }
  return bad; });
module.exports.breaks.push({ what: 'the loosest box gate kept', boxLoose: true }, { what: 'the measured box gate ignored', boxGateIgnored: true });

/* AND EACH SIDE OF THE SHEET IS TRACED BY ITS PAPER EDGE (28 Dec: 150 rendered photos, quads laid across a pile passed the outside share and
   gave scales 34% wrong): js/lego-recog.js scaleFromSheetEdges reports why.sides and refuses a quad whose least-traced side is under the gate. */
const _run20 = module.exports.run;
module.exports.run = layer_(_run20, (text, tracked, plant) => { const bad = [];
  const R = require('../../js/lego-recog.js'), keep = R.K.edgeSides; if (plant && plant.sidesOff) R.K.edgeSides = 0;
  try { const W = 1000, H = 900, q = [[180, 170], [860, 230], [820, 720], [150, 660]], img = { w: W, h: H, ch: 4, data: new Uint8ClampedArray(W * H * 4) };
    const inq = (x, y) => { let s = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); if (!s) s = Math.sign(c); else if (c && Math.sign(c) !== s) return false; } return true; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) img.data.set((inq(x, y) ? [236, 236, 240] : [175, 150, 115]).concat(255), (y * W + x) * 4);
    const w1 = { gate: Infinity, sidesGate: 0 }; if (!R.scaleFromSheetEdges(img, R.RULERS.a4, w1) || !(w1.sides > R.K.edgeSides)) bad.push('js/lego-recog.js scaleFromSheetEdges: a plain sheet with all four sides showing was refused or its sides not traced (' + w1.sides + ')');
    // the same sheet with a dark pile over most of its top side: that side is no longer traced, and the quad is refused
    for (let x = 200; x < 760; x++) { const b = 240 + (Math.floor(x / 35) % 3) * 30; for (let y = 120; y < b; y++) img.data.set([30, 30, 35, 255], (y * W + x) * 4); } // a ragged pile: no straight edge of its own
    const w2 = { gate: Infinity }; if (R.scaleFromSheetEdges(img, R.RULERS.a4, w2) && w2.sides < keep) bad.push('js/lego-recog.js scaleFromSheetEdges: a sheet with a side hidden under a pile was taken with that side untraced (' + w2.sides.toFixed(2) + ' of its length)');
    if (!(w2.sides < keep)) bad.push('js/lego-recog.js scaleFromSheetEdges: the side hidden under a pile still reads as traced (' + w2.sides + '): the check has nothing to test');
  } catch (e) { bad.push('the sheet sides: ' + e.message); } finally { R.K.edgeSides = keep; }
  return bad; });
module.exports.breaks.push({ what: 'the sheet sides not held to their gate', sidesOff: true });
