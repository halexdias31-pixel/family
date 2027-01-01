// @lazy (loaded when a LEGO check card is first drawn: tools/files-order.js, js/shell.js lazyJs_)
// THE LEGO CHECK, PHOTOS TO RESULT (owner 25 Dec: a result only when sure, else more photos). Per photo: the scale (the Really Useful Box's
// walls, else an A4 sheet), the pieces (js/lego-recog.js segment and measure), only the reference bins near their sizes, then each piece's part
// and colour. Per check: the count (median over a batch's shaken photos, js/lego-match.js), the set (typed, else matched from the pieces), every
// photo looked at again knowing the set, % complete and the missing pieces, each closed batch's weight checked.
// SURE is two measured gates, never hand-picked: the set's margin over the next best (unless typed) and, in every batch, how far its photos
// agree piece for piece; both thresholds are derived by tools/lego-accuracy.js (`threshold`: the lowest value above every wrong answer it
// measured) into data/rebrickable/sure.json with the data. No file, or a gate it could not set, means never sure.
const LEGO_CHECK_ = { neckOn: 1, neckOnSrc: 'on (1): the owner\'s six pile photos of 42218 read 43.1 -> 44.8% with it, six non-LEGO photos 15.5% either way (live page, 1 Jan)', seenGap: 1, seenGapSrc: 'owner photos of 42218 (31 Dec): with the second-best photo counted, 1 keeps six junk photos under 28.4%', pieceMm2: 25, exifWord: 65536, exifWordSrc: 'two 16-bit halves make a 32-bit TIFF offset (2^16)', exifBytes: 131072, exifBytesSrc: 'EXIF sits in the JPEG APP1 segment, at most 64 KB, near the start: twice that is read', guessMm: 0.2, guessMmSrc: 'the owner photos (29-30 Dec), a phone over a box read at 2000 px: about 0.2 mm a pixel', confMargin: 0.05, confMarginSrc: 'a lead of 0.05 in match score counts as a full lead when sure.json has measured no margin (the measured margins have been 0.03-0.07)', confGuessScale: 0.6, confGuessScaleSrc: 'a scale guessed from the pieces themselves is often 10-20% out (tools/lego-pile.js, 29 Dec), so a reading on it is held well under one on a ruler', confPhoto: 0.5, confPhotoSrc: 'each photo halves what is left unsure: one photo at most half sure, three at most 7/8', confUnsure: 0.9, confUnsureSrc: 'a guess the measured gates did not pass stays under 90%', pieceMm2Src: 'the least a piece covers seen from above: a 1 x 1 round plate (8 mm across) is 50 mm2, a Technic pin on its side (4.8 x 16) 77; under half the smallest is a fragment (owner photo, 30 Dec: 386 of 433 regions were under 25 mm2 against about 120 pieces)', notSets: /^DATABASE-/i, notSetsSrc: 'Rebrickable\'s catch-all inventories (DATABASE-2001 Unused Parts) are not sets anyone owns: the owner photo, 30 Dec, was matched to one', edgeLight: 140, edgeLightSrc: 'the paper’s median brightness (0-255, js/lego-recog.js scaleFromSheetEdges light): the sheet scenes (tools/lego-edges.js, seeds 1-20, 29 Dec) 179 or more, the grey table read as a sheet in the clear box (tools/lego-pile.js --kind clear, seed 4) under 110; between them (log scale)', boxAgree: 0.125, boxAgreeSrc: 'half the size gate (js/lego-recog.js sizeGate 0.25, log): the pieces found the scale within 1% on the sheet scenes (tools/lego-accuracy.js --scale library, median) and within 19% on the box piles (tools/lego-pile.js), so a box more than about 13% from them is not the clear box', borrowMin: 3, borrowMinSrc: 'three pieces at least, as a scale from the pieces asks', borrowCount: 0.2, borrowCountSrc: 'the two photos find nearly the same pieces (a fifth may be lost or joined)', piecesSet: 3.18, piecesLibrary: 1.41, piecesLibrarySrc: 'as piecesSetSrc, the set not typed (6 sets a surface)', piecesSetSrc: 'tools/lego-scale-gate.js over tools/lego-accuracy.js --scaledump, tune half, 26 Dec: 18 sets x 3 shakes on each surface (sheet, dim, cardboard, wood, carpet, bedsheet, counter), the set typed, every surface pooled (js/lego-recog.js segment\'s textured flag does not tell a patterned surface: it read cardboard as plain and a dim sheet as textured)', scaleRight: 0.05, scaleRightSrc: 'a scale within 5% keeps every part inside its size gate (js/lego-recog.js sizeGate 0.25-0.3, log)', sameSurface: 6, sameSurfaceSrc: 'CIE76: about 2.3 is just noticeable; a photo of the same surface moments later (light and white balance drifting) stays well under 6, a different surface is far over', minPhotos: 2, minPhotosSrc: 'agreement needs two photos of one batch', cands: 5, candsSrc: 'as js/lego-recog.js recognise asks partOf', maxSide: 2000, maxSideSrc: 'about 0.17 mm a pixel over the 335 mm box: finer than the 0.32 mm the recogniser is measured at (tools/lego-render.js DEFAULTS)', pc: 1, pcSrc: 'one decimal place', unseen: '?', unseenSrc: 'a piece found but not named: its own key, so it never agrees' };
(function (root) {
  'use strict';
  var K = LEGO_CHECK_;
  // the matcher and recogniser, taken when first used (in the page they may load after this file)
  var NODE = typeof module === 'object' && module.exports;
  function Mm() { return NODE ? require('./lego-match.js') : root.LegoMatch; }
  function Rr() { return NODE ? require('./lego-recog.js') : root.LegoRecog; }
  // how far a batch's photos agree: the share of what was seen (each part and colour, and each piece not named) counted the same in every photo
  function agreement(photos) {
    if (!photos || photos.length < K.minPhotos) return 0;
    var per = photos.map(function (list) { var m = {}; list.forEach(function (r) { var k = r.part == null ? K.unseen : Mm().key(r.part, r.color); m[k] = (m[k] || 0) + 1; }); return m; });
    var keys = {}; per.forEach(function (m) { Object.keys(m).forEach(function (k) { keys[k] = 1; }); });
    var all = Object.keys(keys); if (!all.length) return 0;
    return all.filter(function (k) { return k !== K.unseen && per.every(function (m) { return (m[k] || 0) === (per[0][k] || 0); }); }).length / all.length;
  }
  // the best set's lead over the next (a ranked list from LegoMatch.match)
  function margin(ranked) { return ranked && ranked[0] ? ranked[0].score - (ranked[1] ? ranked[1].score : 0) : 0; }
  // A GATE FROM MEASURED SAMPLES [{v, right}]: the lowest value a right answer had above every wrong answer's value; null when none is
  // (no right answer stands above the wrong ones), and then that gate never opens.
  function threshold(samples) {
    var wrong = -Infinity, best = null; samples.forEach(function (s) { if (!s.right && s.v > wrong) wrong = s.v; });
    samples.forEach(function (s) { if (s.right && s.v > wrong && (best === null || s.v < best)) best = s.v; });
    return best;
  }
  // sure: every batch's photos agree at least as the measured gate, the set typed or ahead by its measured margin, every weighed batch fits
  function sure(st, T) {
    // SURE ONLY WHERE MEASURED: the gates are measured on a plain sheet; photos on a textured surface (wood, carpet, a pattern) are counted,
    // but sure only once gates measured on such surfaces say so (T.textured); a photo with no box or sheet, its scale worked out from the
    // pieces (js/lego-recog.js scaleFromPieces), only where its scale was as sharp as the gate measured right for its case (scaleUse)
    // on a textured surface, the gates measured on textured surfaces (T.textured: {agree, margin, tol}); a phone photo's (T.photo) make any
    // check stricter, and measured but unset (null) mean never sure
    if (T && st.textured && T.textured && typeof T.textured === 'object') T = Object.assign({}, T.textured, { textured: true }, 'photo' in T ? { photo: T.photo } : {});
    if (T && 'photo' in T) { var S2 = strictest(T, T.photo); if (!S2) return false; T = S2; }
    if (!T || T.agree == null || (!st.typed && T.margin == null) || !st.agree.length || (st.textured && !T.textured) || (st.noRuler && !st.scaleSure)) return false;
    return st.agree.every(function (a) { return a >= T.agree; }) && (st.typed || st.margin >= T.margin) && st.weights.every(function (w) { return !w || w.fits; });
  }
  // THE STRICTER OF TWO GATE SETS (the sheet's and the phone photo's, sure.json `photo`): the higher agreement and margin, the narrower complete
  // and wider incomplete tolerance; null when the photo's were measured but could not be set (then never sure)
  function strictest(T, P) { if (!P || typeof P !== 'object' || P.agree == null || P.margin == null || !P.tol) return null; var a = T.tol || {}, b = P.tol;
    return Object.assign({}, T, { photo: undefined, agree: Math.max(T.agree, P.agree), margin: Math.max(T.margin == null ? -Infinity : T.margin, P.margin), tol: { completeAt: Math.min(a.completeAt, b.completeAt), incompleteAbove: Math.max(a.incompleteAbove, b.incompleteAbove) } }); }
  // THE CHECK: batches [{photos: [pieces found...], weight: typed or null}]; D: readers (js/lego-data.js) with total(set), refs, pal; opt {set, T}
  // HOW SURE THE BEST GUESS IS, 0-1 (owner, 30 Dec: always the best reading, never a bare refusal; more photos, or a flash photo, make it
  // surer). Sure (the measured gates met): 1. Else the set's lead over the next (its share of the measured margin, K.confMargin when none is
  // measured; a typed set leads fully), the photos' agreement, a scale from a ruler or from a guess (K.confGuessScale), and how many photos
  // there are (each one halves what is left unsure, K.confPhoto), multiplied. prev: the card's last {set, confidence}: while the best set
  // stays the same, an added photo never lowers it (a photo that adds nothing leaves the reading as it was).
  function confidence(o, T, prev) {
    if (!o || !o.set) return 0;
    var c = 1;
    if (!o.sure) { var M = T && T.margin != null ? T.margin : K.confMargin, lead = o.typed ? 1 : Math.max(0, Math.min(1, o.margin / M));
      var ag = o.agree && o.agree.length ? o.agree.reduce(function (s, a) { return s + a; }, 0) / o.agree.length : 0.5;
      c = (lead + ag) / 2 * (o.scaleSure ? 1 : K.confGuessScale) * (1 - Math.pow(K.confPhoto, Math.max(1, o.photos || 1))) * K.confUnsure; }
    return prev && prev.set === o.set && prev.confidence > c ? prev.confidence : c;
  }
  // A FLASH PHOTO BY ITS OWN WORD (owner photos, 30 Dec: room-light photos read as flash by their shadows): the camera writes whether the
  // flash fired in the JPEG's EXIF (tag 0x9209 Flash, bit 0). bytes: the file's first K.exifBytes as a Uint8Array; true, false, or null (no EXIF)
  function exifFlash(b) {
    if (!b || b.length < 4 || b[0] !== 0xFF || b[1] !== 0xD8) return null;
    for (var i = 2; i + 4 < b.length;) { if (b[i] !== 0xFF) return null; var mk = b[i + 1], len = (b[i + 2] << 8) | b[i + 3];
      if (mk === 0xE1 && b[i + 4] === 0x45 && b[i + 5] === 0x78 && b[i + 6] === 0x69 && b[i + 7] === 0x66) { var T0 = i + 10, le = b[T0] === 0x49,
          u16 = function (o) { return le ? b[o] | (b[o + 1] << 8) : (b[o] << 8) | b[o + 1]; }, u32 = function (o) { return le ? u16(o) + u16(o + 2) * K.exifWord : u16(o) * K.exifWord + u16(o + 2); };
        var ifd = function (off, want) { var at = T0 + off; if (at + 2 > b.length) return null; var n = u16(at); for (var k = 0; k < n; k++) { var e = at + 2 + k * 12; if (e + 12 > b.length) return null; if (u16(e) === want) return u16(e + 8) | 0; } return null; };
        var ex = (function () { var at = T0 + u32(T0 + 4), n = u16(at); for (var k = 0; k < n; k++) { var e = at + 2 + k * 12; if (u16(e) === 0x8769) return u32(e + 8); } return null; })();
        if (ex == null) return null; var f = ifd(ex, 0x9209); return f == null ? null : !!(f & 1); }
      if (mk === 0xDA) return null; i += 2 + len; }
    return null;
  }
  function evaluate(batches, D, opt) {
    opt = opt || {};
    var used = batches.filter(function (b) { return b.photos.length; }), counts = Mm().count(used.map(function (b) { return b.photos; }));
    var typed = String(opt.set || '').trim(), out = { sure: false, set: null, margin: 0, agree: [], weights: [], progress: null, left: 0, leftPhotos: [] };
    if (!Object.keys(counts).length) return Promise.resolve(out);
    var pick = typed ? D.loadSet(typed).then(function (inv) { return inv ? { set: typed, inv: inv, typed: true } : null; }) : Promise.resolve(null);
    return pick.then(function (p) {
      if (p) return p;
      return Mm().match(counts, D).then(function (ranked) { ranked = realSets(ranked); if (!ranked.length) return null; out.margin = margin(ranked);
        return D.loadSet(ranked[0].set).then(function (inv) { return inv ? { set: ranked[0].set, inv: inv, typed: false } : null; }); });
    }).then(function (p) {
      if (!p) return out;
      return Promise.resolve(D.litFor ? D.litFor(p.inv) : []).catch(function () { return []; }).then(function (L) { return knowing(p, (L || []).length ? D.refs.concat(L) : D.refs); });
    });
    function knowing(p, refs) {
      // looked at again knowing the set; a figure-sized lump becomes the figure's parts, and a photo with any other lump is left out
      var again = used.map(function (b) { return b.photos.map(function (g) { var r = figsIn(Rr().again(g, refs, D.pal, p.inv, typed && b.photos.length > 1 ? LEGO_CHECK_.seenGap : null), p.inv.f); r.n = g.n; return r; })
        .map(function (r) { if (r.left) { out.left++; out.leftPhotos.push(r.n); } return r.list; }); });
      // (BEST EFFORT, owner 30 Dec: a photo with a joined lump is still read; the lump is warned about and never sure, its pieces just not counted.
      //  On the owner's photos every one had some lump, the box's own edge or two touching pieces, and every photo was dropped)
      var parts = {}; p.inv.p.forEach(function (r) { parts[r[0]] = 1; }); var W = {};
      return Promise.all(Object.keys(parts).map(function (q) { return Promise.resolve(D.weightOf(q)).then(function (w) { W[q] = w; }); })).then(function () {
        out.set = p.set; out.agree = again.filter(function (ph) { return ph.length; }).map(agreement);
        out.weights = used.map(function (b, i) { return b.weight != null ? Mm().weigh(Mm().count([again[i]]), b.weight, function (q) { return W[q]; }) : null; });
        var rough = used.some(function (b) { return b.photos.some(function (g) { return g.textured; }); }), TT = rough && opt.T && typeof opt.T.textured === 'object' ? opt.T.textured : opt.T; if (opt.T && opt.T.photo) TT = strictest(TT, opt.T.photo) || TT;
        // (MORE PHOTOS, SURER, owner 31 Dec: with two or more photos of the pile a piece counts as often as the photo that sees it second most,
        // so one photo's misreading is never counted, and a piece nearest a lookalike is the set's within K.seenGap, not only K.strayGap:
        // the owner's six pile photos of 42218 46.6% -> 52.6%, six photos of screens and a map 32.8% -> 25.0%)
        // (A NAMED SET, EACH PIECE AS OFTEN AS THE PHOTO THAT SEES IT MOST, owner photos of 42218, 31 Dec: six photos of one whole pile read
        // 12-22% each and 6% by their median, a piece hidden or misread in half of them lost; a count is kept to the set's own need, so a
        // misreading counted in one photo cannot add pieces beyond it)
        var need = {}; p.inv.p.forEach(function (r) { if (!r[3]) need[r[0] + '|' + r[1]] = (need[r[0] + '|' + r[1]] || 0) + r[2]; });
        var seenMost = Mm().count(again, typed ? (used.every(function (b) { return b.photos.length > 1; }) ? 2 : 1) : 0), kept = {}; Object.keys(seenMost).forEach(function (k) { kept[k] = typed ? Math.min(seenMost[k], need[k] || 0) : seenMost[k]; if (!kept[k]) delete kept[k]; });
        out.progress = Mm().progress(kept, p.inv, p.inv.n, TT && TT.tol);
        // (EACH PHOTO'S OWN READING, owner photos of 42218, 31 Dec: six of twelve were screens and a map, read as set pieces all the same; no
        // measure told them apart, so each photo's share of the set is shown and a photo that is not of the pile stands out)
        out.perPhoto = []; again.forEach(function (ph, bi) { ph.forEach(function (list, i) { var c = Mm().count([[list]]), own = {}; Object.keys(c).forEach(function (k) { if (need[k]) own[k] = Math.min(c[k], need[k]); });
          out.perPhoto.push({ n: used[bi].photos[i].n, percent: Mm().progress(own, p.inv, null, null).percent }); }); });
        out.textured = rough; var free = used.some(function (b) { return b.photos.some(function (g) { return g.noRuler; }); }); out.noRuler = free;
        var scaleSure = used.every(function (b) { return b.photos.every(function (g) { return !g.noRuler || g.scaleSure; }); });
        out.sure = !out.left && out.progress.verdict != null && sure({ textured: rough, noRuler: free, scaleSure: scaleSure, agree: out.agree, margin: out.margin, typed: p.typed, weights: out.weights }, opt.T);
        out.photos = used.reduce(function (s, b) { return s + b.photos.length; }, 0); out.scaleSure = scaleSure; out.typed = p.typed;
        out.confidence = confidence(out, opt.T, opt.prev);
        return out; });
    }
  }
  // ONE PHOTO'S PIECES: scale from the box walls, else the sheet; a region touching the photo's edge is a wall or the table, never a piece
  function scaleOf(img, why) { return Rr().scaleFromSheetEdges(img, Rr().RULERS.a4, why) || Rr().scaleFromBox(img, Rr().RULERS.rub9, why && why.box); }
  // (the sheet by its edges first: it refuses what it cannot hold to its four sides, where the box and the plain sheet, rendered sheet scenes
  // 28 Dec, gave a wrong scale in 5 of 80 photos and the edges none; the plain sheet no longer at all: with a pile right across the sheet it
  // gave a wrong scale in 4 of 30 and was never the one right)
  // (with the box: only regions strictly inside its walls, so the walls themselves are never a piece)
  // (with the sheet: only inside it, against the sheet's own colour, so the table around it is never the background)
  // TOUCHING PIECES PARTED AT THEIR NECK: a region's outline (its holes filled) worn away from its edge until it falls in two or more cores,
  // each grown back over the region, nearest core first; kept only if every part is a piece's size (least)
  function neckSplit(r, w, least) {
    var x0 = r.x0, y0 = r.y0, bw = r.x1 - r.x0 + 3, bh = r.y1 - r.y0 + 3, n = bw * bh, m = new Uint8Array(n), i, j, q, BIG = Infinity;
    r.pix.forEach(function (p) { var px = p % w, py = (p - px) / w; m[(py - y0 + 1) * bw + px - x0 + 1] = 1; });
    var out = new Uint8Array(n), st = [0]; out[0] = 1; while (st.length) { q = st.pop(); [q - 1, q + 1, q - bw, q + bw].forEach(function (o) { if (o >= 0 && o < n && !out[o] && !m[o] && !((q % bw === 0 && o === q - 1) || (q % bw === bw - 1 && o === q + 1))) { out[o] = 1; st.push(o); } }); }
    var d = new Float64Array(n); for (i = 0; i < n; i++) d[i] = out[i] ? 0 : BIG;
    for (j = 1; j < bh - 1; j++) for (i = 1; i < bw - 1; i++) { q = j * bw + i; if (d[q]) d[q] = Math.min(d[q], d[q - 1] + 1, d[q - bw] + 1, d[q - bw - 1] + Math.SQRT2, d[q - bw + 1] + Math.SQRT2); }
    for (j = bh - 2; j > 0; j--) for (i = bw - 2; i > 0; i--) { q = j * bw + i; if (d[q]) d[q] = Math.min(d[q], d[q + 1] + 1, d[q + bw] + 1, d[q + bw + 1] + Math.SQRT2, d[q + bw - 1] + Math.SQRT2); }
    var top = 0; for (i = 0; i < n; i++) if (m[i] && d[i] > top) top = d[i];
    // the least wear at which the outline falls apart, in one pass: the pixels added deepest first, joined to their added neighbours
    var ord = []; for (i = 0; i < n; i++) if (m[i]) ord.push(i); ord.sort(function (p, q) { return d[q] - d[p]; });
    var par = new Int32Array(n).fill(-1), comps = 0, at = 0, cut = 0, find = function (x) { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    for (var lv = Math.ceil(top) - 1; lv >= 1; lv--) { for (; at < ord.length && d[ord[at]] >= lv; at++) { q = ord[at]; par[q] = q; comps++;
        [q - 1, q + 1, q - bw, q + bw].forEach(function (o) { if (par[o] >= 0) { var A = find(q), B = find(o); if (A !== B) { par[A] = B; comps--; } } }); }
      if (comps >= 2) cut = lv; }
    for (var t = cut || top; t < top; t = top) { var lab = new Int32Array(n).fill(-1), cores = [];
      for (i = 0; i < n; i++) if (m[i] && d[i] >= t && lab[i] < 0) { var k = cores.length, c = [i]; lab[i] = k; st = [i];
        while (st.length) { q = st.pop(); [q - 1, q + 1, q - bw, q + bw].forEach(function (o) { if (m[o] && d[o] >= t && lab[o] < 0) { lab[o] = k; c.push(o); st.push(o); } }); } cores.push(c); }
      if (cores.length < 2) break;
      // grown back, nearest core first (a breadth-first wave from every core at once)
      var wave = [].concat.apply([], cores); for (var h = 0; h < wave.length; h++) { q = wave[h]; [q - 1, q + 1, q - bw, q + bw].forEach(function (o) { if (m[o] && lab[o] < 0) { lab[o] = lab[q]; wave.push(o); } }); }
      var parts = cores.map(function () { return []; }); r.pix.forEach(function (p) { var px = p % w, py = (p - px) / w, v = lab[(py - y0 + 1) * bw + px - x0 + 1]; if (v >= 0) parts[v].push(p); });
      if (parts.some(function (P) { return P.length < least; })) return [r];
      return parts.map(function (P) { var a = { pix: P, x0: Infinity, y0: Infinity, x1: -1, y1: -1 }; P.forEach(function (p) { var px = p % w, py = (p - px) / w; if (px < a.x0) a.x0 = px; if (px > a.x1) a.x1 = px; if (py < a.y0) a.y0 = py; if (py > a.y1) a.y1 = py; }); return Object.assign({}, r, a); }); }
    return [r];
  }
  function measures(img, mmPerPx, rect, within) {
    var seg = Rr().segment(img, within ? { within: within, mmPerPx: mmPerPx, split: true, pieces: true } : { mmPerPx: mmPerPx, split: true, pieces: true }), b = rect || [0, 0, seg.w - 1, seg.h - 1];
    var least = K.pieceMm2 / (mmPerPx * mmPerPx), rs = Rr().carveBeams(seg, mmPerPx).filter(function (r) { return r.x0 > b[0] && r.y0 > b[1] && r.x1 < b[2] && r.y1 < b[3] && r.pix.length >= least; });
    // (a beam's holes, half lit in a photo and seldom showing the floor whole, counted along its middle line too: js/lego-recog.js beamHoles)
    if (K.neckOn) rs = [].concat.apply([], rs.map(function (r) { return neckSplit(r, seg.w, least); }));
    var ms = rs.map(function (r) { var m = Rr().measure(seg, r, mmPerPx); m.holes = Math.max(m.holes, Rr().beamHoles(seg, r, mmPerPx)); return m; });
    ms.textured = seg.textured; return ms;
  }
  // the ranked sets without the catch-all inventories (K.notSets)
  function realSets(ranked) { return ranked.filter(function (r) { return !K.notSets.test(r.set); }); }
  function piecesOf(ms, refs, pal, coloursOf) {
    var got = ms.map(function (m) { var p = Rr().partOf(m, refs, K.cands), c = Rr().colourOf(m, pal), j = Rr().decide(m, p, pal, coloursOf);
      return { x: m.x, y: m.y, part: j ? j.part : null, parts: p, color: j ? j.color : (c.length ? c[0][0] : null), colors: c.slice(0, 3), m: m }; });
    got.textured = !!ms.textured; return got;
  }
  // JOINED LUMPS (owner: pieces are taken apart first): a found piece no LEGO part's reference comes near in size or shape is pieces still
  // joined (or not one piece at all); the card says so, photo by photo
  function lumps(found) { return found.filter(function (g) { return !g.parts.length; }).length; }
  // AN ASSEMBLED MINIFIGURE (owner: it counts as its pieces at once): a lump the size of one of the set's figures (tools/lego-data.js:
  // [fig, qty, its parts, length mm, width mm], derived from its parts' LDraw models) is that figure's parts; each figure as often as the set holds it
  function figsIn(list, figs) {
    var used = {}, left = 0, out = [];
    list.forEach(function (g) { if (g.parts.length || !g.m) { out.push(g); return; }
      var gate = Rr().K.sizeGate, f = (figs || []).find(function (F) { return (used[F[0]] || 0) < F[1] && F[3] && Math.abs(Math.log(g.m.len / F[3])) <= gate[0] && Math.abs(Math.log(g.m.wid / F[4])) <= gate[1]; });
      if (!f) { left++; out.push(g); return; } used[f[0]] = (used[f[0]] || 0) + 1;
      f[2].forEach(function (r) { for (var q = 0; q < r[2]; q++) out.push({ x: g.x, y: g.y, part: r[0], color: r[1], parts: [[r[0], 0]], fig: f[0] }); }); });
    return { list: out, left: left };
  }
  // WHICH SCALE A PHOTO USES, and why not when none (owner 26 Dec: a result only when sure, never a guess). sc: the ruler's (box or sheet), or
  // js/lego-recog.js scaleFromPieces' ({from: 'pieces', sharp}); seen: what scaleFromPieces saw (size, surface colour, pieces found);
  // prev: the scale the same batch's last photo used, with what it saw; T: the measured gates (T.pieces: {set, library}, the lowest sharpness
  // above every scale more than K.scaleRight out, with the set typed or not: tools/lego-scale-gate.js); typed: a set number is typed.
  //   a ruler: used. From the pieces: used when as sharp as the gate for its case (T.pieces when sure.json carries one, else K.piecesSet / K.piecesLibrary; a
  //   case where no sharpness was always right has none: never used); else refused, why: 'type-set'
  //   when no set is typed (the library fits many scales), 'busy' when one is (a pattern's blobs fit any scale); the card's one sentence
  //   (lego-no-box) asks for both, and for pieces apart (the words stay few: tools/checks/schema.js).
  //   Too few pieces (a leftover photo): the batch's last scale, when that photo is the same size and on the same surface (a phone held as
  //   before over the same table); derived from that photo's own measured scale, never guessed. Else "too few pieces".
  function scaleUse(sc, seen, prev, T, typed) {
    seen = seen || {};
    if (sc && !sc.from) return { sc: sc };
    // (a row of holes or studs: measured, used; never sure on its own, as any scale not from a ruler)
    if (sc && sc.from === 'holes') return { sc: sc };
    if (sc) { var P = T && T.pieces && typeof T.pieces === 'object' ? T.pieces : { set: K.piecesSet, library: K.piecesLibrary }, g = P[typed ? 'set' : 'library'];
      if (g != null && sc.sharp >= g) return { sc: Object.assign({ sure: true }, sc) }; }
    // the pieces' own scale not sharp enough (or none): the batch's last scale, on the same terms as a leftover photo (owner, 27 Dec: a photo
    // was dropped while the photo before it, same phone and table, had a scale to lend); refused only when that cannot be borrowed either
    if (prev && prev.seen && prev.seen.surface && seen.surface && seen.of > 0 && prev.seen.w === seen.w && prev.seen.h === seen.h) {
      var a = prev.seen.surface, b = seen.surface, dE = Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2]));
      if (dE < K.sameSurface) return { sc: { mmPerPx: prev.sc.mmPerPx, from: 'borrowed', sure: !!prev.sc.sure } }; }
    return { said: 'lego-no-box', why: sc ? (typed ? 'busy' : 'type-set') : 'few' };
  }
  // ONE PHOTO'S SCALE IN A CHECK: st (the card's state, st.prev the batch's last scale), got (the ruler's sc, else the pieces' sc, seen,
  // typed); the scale used, or what to say; a scale of its own (not borrowed) becomes the batch's last
  function photoScale(st, got, T) { var u = scaleUse(got.sc, got.seen, st.prev, T, got.typed); if (u.sc && u.sc.from !== 'borrowed') st.prev = { sc: u.sc, seen: got.seen || {} }; return u; }
  // A SCALE FROM THE SAME PIECES SEEN ON THE SHEET (owner, 27 Dec: some photos with the A4 sheet, some without, the same pieces): the pieces'
  // lengths in mm from a photo the sheet measured, and this photo's in pixels, matched rank for rank; the scale is their median ratio, and it is
  // used only when the counts nearly match (K.borrowCount) and the ratios agree within K.scaleRight (the gate that keeps every part in its size
  // gate). Else null: the photo is left out as before.
  function scaleFromSheetPieces(mm, px) {
    mm = (mm || []).filter(function (v) { return v > 0; }).sort(function (a, b) { return b - a; }); px = (px || []).filter(function (v) { return v > 0; }).sort(function (a, b) { return b - a; });
    var n = Math.min(mm.length, px.length); if (n < K.borrowMin || Math.abs(mm.length - px.length) > K.borrowCount * Math.max(mm.length, px.length)) return null;
    var r = []; for (var i = 0; i < n; i++) r.push(mm[i] / px[i]); r.sort(function (a, b) { return a - b; });
    var med = r[Math.floor(n / 2)], q1 = r[Math.floor(n / 4)], q3 = r[Math.floor(3 * n / 4)];
    return (q3 - q1) / med <= K.scaleRight ? { mmPerPx: med, from: 'sheet-pieces', sure: true } : null;
  }
  // the box's scale borne out by the pieces' (both {mmPerPx}): within K.boxAgree (log); no pieces' scale bears out nothing
  function boxAgrees(box, pieces) { return !!(box && pieces && pieces.mmPerPx && Math.abs(Math.log(box.mmPerPx / pieces.mmPerPx)) <= K.boxAgree); }
  // a sheet by its edges too dim to vouch for itself (paper under K.edgeLight): the pieces must bear it out, as a box's scale
  function dimSheet(r) { return !!(r && r.edges && !(r.light >= K.edgeLight)); }
  var api = { exifFlash: exifFlash, confidence: confidence, realSets: realSets, dimSheet: dimSheet, boxAgrees: boxAgrees, strictest: strictest, K: K, scaleFromSheetPieces: scaleFromSheetPieces, scaleUse: scaleUse, photoScale: photoScale, lumps: lumps, figsIn: figsIn, agreement: agreement, margin: margin, threshold: threshold, sure: sure, evaluate: evaluate, scaleOf: scaleOf, measures: measures, piecesOf: piecesOf };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.LegoCheck = api;
})(this);

/* IN THE PAGE: each LEGO card's form keeps its batches; a photo is read, its pieces found and the check worked out again; the card's result
   row says the % and one tag per missing piece only when sure, else "more photos needed". */
if (typeof document !== 'undefined') (function () {
  // (A CARD DRAWN AGAIN MID-CHECK KEEPS ITS CHECK, CI walk, 31 Dec: the screen repainted while a photo was read, the card's form was a new
  // one and the reading was drawn into the old; the check is kept by the card's own key, and drawn into the card as it is now)
  const LC = LegoCheck, ST = new Map(), keyOf = f => { const i = f && f.querySelector('.task-photos'); return (i && i.getAttribute('data-k')) || f; };
  const now = f => { const k = keyOf(f); if (typeof k !== 'string') return f; const i = [...document.querySelectorAll('.task-photos')].find(x => x.getAttribute('data-k') === k); return (i && i.closest('form')) || f; };
  let ENV = null;
  const env = () => ENV || (ENV = (() => { const R = LegoData.readers(get_), bins = {}, lits = {};
    return Promise.all([R.colours(), R.sets(), get_('data/rebrickable/sure.json'), get_('data/rebrickable/ref/index.json'), get_('data/rebrickable/ref/lit.json')]).then(([c, s, T, ix, lx]) => { const total = {}; (s || []).forEach(r => { total[r[0]] = r[3]; });
      return Object.assign({}, R, { pal: c ? LegoRecog.palette(c) : null, total: k => total[k], T: T || null, refs: [], have: new Set(), there: ix ? new Set(ix) : null,
        // the shadowed views (tools/lego-refs.js lit/): only the chosen set's parts, once the set is known
        litFor: inv => { const there = new Set(lx || []); return Promise.all([...new Set(inv.p.map(r => r[0]))].filter(q => there.has(q)).map(q => lits[q] || (lits[q] = get_('data/rebrickable/ref/lit/' + encodeURIComponent(q) + '.json').then(L => (L || []).map(LegoRecog.unpack)))))
          .then(Ls => [].concat(...Ls)); },
        bin: b => bins[b] || (bins[b] = get_('data/rebrickable/ref/' + b + '.json').then(L => (L || []).map(LegoRecog.unpack))) }); }); })());
  // NO BOX OR SHEET IN THE PHOTO: every reference bin is read once (about 15,000 references), and the scale is the one that makes the
  // pieces look most like LEGO parts (the typed set's parts when there is one: js/lego-recog.js scaleFromPieces)
  const allRefs = E => E.all || (E.all = Promise.all([...(E.there || [])].map(b => E.bin(b).then(L => { if (!E.have.has(b)) { E.have.add(b); E.refs.push(...L); } }))));
  const piecesScale = (E, img, f) => allRefs(E).then(() => { const set = ((f.querySelector('.lego-set') || {}).value || '').trim();
    return (set ? E.loadSet(set) : Promise.resolve(null)).then(inv => { const mine = inv && new Set(inv.p.map(r => r[0])), refs = mine ? E.refs.filter(r => mine.has(r.part)) : E.refs;
      const seen = {}; return { sc: LegoRecog.scaleFromPieces(img, refs.length ? refs : E.refs, { seen }), seen, typed: !!inv }; }); }).catch(() => ({ sc: null }));
  const stOf = f => { const k = keyOf(f); return ST.get(k) || (ST.set(k, { batches: [{ photos: [], weight: null }], n: 0, said: [] }), ST.get(k)); };
  const pixels = file => Promise.resolve().then(() => createImageBitmap(file)).then(bm => { const s = Math.min(1, LC.K.maxSide / Math.max(bm.width, bm.height)), c = document.createElement('canvas');
    c.width = Math.round(bm.width * s); c.height = Math.round(bm.height * s); const g = c.getContext('2d'); g.drawImage(bm, 0, 0, c.width, c.height);
    return { w: c.width, h: c.height, data: g.getImageData(0, 0, c.width, c.height).data, ch: 4 }; });
  function show(f, res) { f = now(f); const at = f.querySelector('.task-result'); if (!at) return; const st = stOf(f), P = res && res.progress; st.last = res; at.setAttribute('data-lego-shown', '1');
    const said = st.said.map(t => pill_('said', { text: t })).join('');
    // (not sure: the best guess all the same, its confidence first; owner, 30 Dec)
    const guess = res && !res.sure && P ? pill_('said', { text: { w: 'lego-more-photos', vars: { c: String(Math.round(100 * (res.confidence || 0))) } } }) + pill_('said', { text: String(res.set) }) : '';
    at.innerHTML = said + guess + (res && P ? [pill_('said', { text: P.complete && !P.missing.length ? { w: 'lego-complete' } : { w: 'lego-pc', vars: { p: String(+P.percent.toFixed(LC.K.pc)) } } })]
      .concat((res.perPhoto || []).map(q => pill_('said', { text: { w: 'photo-n-of', vars: { n: String(q.n), m: String(res.perPhoto.length) } } }) + pill_('said', { text: { w: 'lego-pc', vars: { p: String(Math.round(q.percent)) } } })))
      .concat(P.missing.map(m => pill_('said', { text: String(m.name || m.part) }))).join('') : pill_('said', { text: { w: 'lego-more-photos', vars: { c: '0' } } })); }
  // (A PHOTO WITH A LUMP IS READ, live walk of the owner's 42218 photos, 31 Dec: every photo had some lump and each was said to be "left
  // out: the pieces' size could not be told", which was untrue; its own share shows with the others and the result is never sure)
  // (the set the person typed put back in a card drawn again with its box empty, CI walk, 1 Jan: the check then guessed; one they cleared stays clear)
  function work(f) { f = now(f); const st = stOf(f), box = f.querySelector('.lego-set'), k = keyOf(f), typed = typeof LEGO_TYPED_ === 'object' && typeof k === 'string' ? LEGO_TYPED_.get(k) : '';
    if (box && !String(box.value || '').trim() && typed) box.value = typed;
    const set = ((box || {}).value || '').trim();
    // (THE LATEST READING WINS, 1 Jan: a reading begun earlier, for a set not yet typed, could finish last and be drawn over the newer one)
    const w = st.w = (st.w || 0) + 1;
    return env().then(E => LC.evaluate(st.batches, E, { set, T: E.T, prev: st.best })).then(res => { if (w !== st.w) return res; if (res.set) st.best = { set: res.set, confidence: res.confidence }; show(f, res); return res; }); }
  // (a flash photo by its EXIF, js/lego-check.js exifFlash; a file without EXIF is taken as no flash: shadows are never read as a flash)
  const flashOf = file => Promise.resolve().then(() => file.slice(0, LC.K.exifBytes).arrayBuffer()).then(b => LC.exifFlash(new Uint8Array(b))).catch(() => null);
  // (THE READ OFF THE PAGE'S THREAD, owner photos of 42218, 1 Jan: 10-27 s a photo with the page frozen): a beam's holes and the pieces'
  // measures asked of js/lego-worker.js, the same code; where a worker cannot start or answer, read here as before
  let W_ = null, wid = 0; const waits = new Map();
  const off = (op, img, args) => { const here = () => op === 'holes' ? LegoRecog.scaleFromHoles(img) : LC.measures(img, ...(args || []));
    if (W_ === false || typeof Worker !== 'function') return Promise.resolve().then(here);
    try { if (!W_) { W_ = new Worker('js/lego-worker.js');
        W_.onmessage = e => { const w = waits.get(e.data.id); if (w) { waits.delete(e.data.id); e.data.ok ? w.ok(e.data.a) : w.no(); } };
        W_.onerror = () => { W_ = false; waits.forEach(w => w.no()); waits.clear(); }; } } catch (e) { W_ = false; return Promise.resolve().then(here); }
    const id = ++wid; return new Promise((ok, no) => { waits.set(id, { ok, no }); W_.postMessage({ id, op, img, args }); }).catch(here); };
  window.legoPhoto_ = (f, file) => { const st = stOf(f), n = ++st.n; let flash = null;
    return Promise.all([env(), pixels(file), flashOf(file).then(v => { flash = v; })]).then(([E, img0]) => { let img = img0; const why = { gate: E.T && E.T.edges ? E.T.edges.outside : null, box: { boxShare: E.T && E.T.box ? E.T.box.share : null } }; return Promise.resolve(LC.scaleOf(img, why)).then(r => {
      // THE SHEET PHOTOGRAPHED AT AN ANGLE, MADE FLAT FROM ITS FOUR CORNERS (owner, 27 Dec): the pieces then read at their true size anywhere on it
      // A DIM "SHEET" THE PIECES BEAR OUT (29 Dec, tools/lego-pile.js --kind clear: a grey table floor inside the clear box's walls was taken
      // for the sheet, 24% out): paper under K.edgeLight is used only when the pieces' own scale (on the photo as taken) agrees, as a box's is
      const dim = LC.dimSheet(r) ? piecesScale(E, img, f) : null;
      return Promise.resolve(dim).then(p => { if (dim && !LC.boxAgrees(r, p.sc)) return p;
      const flat = r && r.corners ? LegoRecog.flatten(img, r) : null; if (flat) { img = flat.img; r = { mmPerPx: flat.mmPerPx }; }
      // A BOX SCALE THE PIECES BEAR OUT (29 Dec, tools/lego-pile.js: a cardboard box was read as the clear box, 39% out): the box's scale is
      // used only when the pieces' own best scale (js/lego-recog.js scaleFromPieces, however sharp) is within K.boxAgree of it; else no ruler
      if (r && r.rect && !r.corners) return piecesScale(E, img, f).then(p => LC.boxAgrees(r, p.sc) ? { sc: r } : p);
      // NO RULER: A BEAM'S HOLES OR A BRICK'S STUDS IN A ROW (owner, 29 Dec: the scale from the pieces themselves; js/lego-recog.js scaleFromHoles,
      // tools/lego-pile.js --kind technic), before the pieces' sizes against the library
      if (!r) return off('holes', img).then(hz => hz ? { sc: hz } : piecesScale(E, img, f));
      return r ? { sc: r } : piecesScale(E, img, f); }); }).then(got_ => {
      // the scale this photo may use (LC.scaleUse): the ruler's; the pieces' only as sharp as measured right; a leftover photo's from the batch's last
      let u = LC.photoScale(st, got_, E.T);
      if (!u.sc && st.sheetLens && E.pal) { const g = got_.sc && got_.sc.mmPerPx || st.sheetMmPerPx, px = LC.measures(img, g).map(m => m.len / g), b = LC.scaleFromSheetPieces(st.sheetLens, px); if (b) u = { sc: b }; }
      // BEST EFFORT (owner, 30 Dec: work with what it has; never leave a photo out for want of a ruler): the pieces' own best scale however
      // unsharp, else the card's last scale, else a phone photo's usual scale (K.guessMm); never sure, and the reading's confidence says so
      // (a measured scale from an earlier photo of the card, a ruler's or a beam's holes, comes before the pieces' unsharp one: on the owner's
      // photos, 30 Dec, the pieces' own read 0.7-1.7 mm a pixel where the holes on the same pile read 0.2)
      if (!u.sc) u = { sc: st.lastGood ? { mmPerPx: st.lastGood, from: 'borrowed', sure: false } : got_.sc ? Object.assign({}, got_.sc, { sure: false }) : st.lastSc ? { mmPerPx: st.lastSc, from: 'borrowed', sure: false } : { mmPerPx: LC.K.guessMm, from: 'guess', sure: false } };
      const sc = u.sc; st.lastSc = sc.mmPerPx; if (!sc.from || sc.from === 'holes' || sc.from === 'sheet-pieces') st.lastGood = sc.mmPerPx; if (sc && !sc.from) st.sheetMmPerPx = sc.mmPerPx; if (!E.pal) { st.said.push({ w: u.said || 'lego-no-box', vars: { n } }); return work(f); }
      return off('measures', img, [sc.mmPerPx, sc.rect, sc.within]).then(ms => { if (!sc.from) st.sheetLens = ms.map(m => m.len); const bins = [...new Set(ms.flatMap(m => LegoRecog.binsNear(m)))].filter(b => !E.have.has(b) && (!E.there || E.there.has(b)));
      return Promise.all(bins.map(b => E.bin(b).then(L => { E.have.add(b); E.refs.push(...L); }))).then(() => {
        const found = LC.piecesOf(ms, E.refs, E.pal), cands = [...new Set(found.flatMap(g => g.parts.map(p => p[0])))], cols = {};
        return Promise.all(cands.map(p => E.coloursOf(p).then(c => { cols[p] = c; }))).then(() => {
          const got = LC.piecesOf(ms, E.refs, E.pal, p => cols[p]); got.n = n; got.flash = flash === true; got.noRuler = !!sc.from && sc.from !== 'sheet-pieces'; got.scaleSure = !!sc.sure; // a lump: the photo is left out unless it is one of the set's figures (evaluate)
          st.batches[st.batches.length - 1].photos.push(got); return work(f); }); }); }); }); })
      .catch(() => { st.said.push({ w: 'lego-no-box', vars: { n } }); return work(f); }); };
  window.legoWeighed_ = (f, typed) => { const st = stOf(f), b = st.batches[st.batches.length - 1]; if (!b.photos.length) return Promise.resolve(null);
    b.weight = typed; st.batches.push({ photos: [], weight: null }); st.prev = null; return work(f); };
  // (THE REFERENCES FETCHED AS THE CARD IS DRAWN, live page, owner photos of 42218, 1 Jan: the first photo waited 6.2 s of its 31 s for
  // them; this file loads when a LEGO card is first drawn, so they are on their way before any photo)
  // (only once a person reaches into a LEGO card, its set box or its photo button: a screen with no LEGO card fetches nothing, CI sweep 1 Jan)
  let pre_ = false; const preload = e => { if (pre_ || typeof Worker !== 'function' || !e.target || !e.target.closest || !e.target.closest('form') || !e.target.closest('form').querySelector('.lego-set')) return;
    pre_ = true; Promise.resolve(typeof lazyJs_ === 'function' ? lazyJs_() : null).then(() => env()).then(allRefs).catch(() => null); };
  ['focusin', 'pointerdown'].forEach(t => document.addEventListener(t, preload, true));
  window.legoShow_ = show;
  // (A CARD DRAWN AFRESH KEEPS ITS RESULT, CI walk, 1 Jan: a repaint after the reading drew the card from its schema, "0% sure", over the
  // 75% just shown; the card's last result is drawn again into its new form)
  if (typeof MutationObserver === 'function' && typeof document === 'object') new MutationObserver(() => { document.querySelectorAll('form .lego-set').forEach(b => {
    const f = b.closest('form'), at = f && f.querySelector('.task-result'), k = keyOf(f), st = typeof k === 'string' ? ST.get(k) : null;
    if (at && st && st.last && !at.hasAttribute('data-lego-shown')) show(f, st.last); }); }).observe(document.documentElement, { childList: true, subtree: true });
})();
