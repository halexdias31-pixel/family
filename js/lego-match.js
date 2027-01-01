// @lazy (loaded with js/lego-check.js when a LEGO check card is first drawn)
// THE SET FROM ITS PIECES, AND WHAT IS MISSING (LEGO check, owner 25 Dec). Pure, with the data passed in (js/lego-data.js in the page,
// files in node), so the same code runs in both.
//   count(batches, most): each batch photographed several times ("shaken"): a part/colour's count in the batch is its median over the photos
//                   (most: the photo that sees it most, or with most = 2 the second most, for a set the person named), and the batches add up. One method for every piece.
//   match(counts, D): candidate sets are those holding any seen part (part -> sets index); each is scored by the pieces it explains,
//                   sqrt-normalised by both totals (a set neither much bigger nor smaller than the pile wins); the best few are then
//                   re-scored with colours from their full inventories. A set number given by the person skips the guess.
//   progress(counts, inv): % complete over real pieces (spares left out), one entry per missing piece, and `complete` only when every
//                   shortfall is covered by the set's own spares of that part and colour.
const LEGO_MATCH_ = { byPart: 0.25, byPartSrc: 'a piece read in a colour its set lacks: a quarter of a match (colour reads, 15 of 23 right)', rel: 0.15, relSrc: 'tools/lego-data.js weights vs public weights: 3003 +15% (BrickLink 1.26 g opaque)', uniform: 12, uniformSrc: 'variance of a uniform rounding error = step^2 / 12', z: 2, zSrc: 'two standard deviations' };
(function (root) {
  'use strict';
  function key(p, c) { return p + '|' + c; }
  function count(batches, most) {
    var total = {};
    batches.forEach(function (photos) {
      var per = photos.map(function (list) { var m = {}; list.forEach(function (r) { if (r.part == null) return; var k = key(r.part, r.color); m[k] = (m[k] || 0) + 1; }); return m; });
      var keys = {}; per.forEach(function (m) { Object.keys(m).forEach(function (k) { keys[k] = 1; }); });
      // (A FLASH PHOTO, owner 30 Dec: its light comes from the camera, so dark pieces cast no shadow to merge with; where the batch has
      // one, a piece counts as often as the flash photos see it when they see it more often than the rest do)
      var fl = photos.map(function (list) { return !!list.flash; }), anyFlash = fl.some(Boolean) && !fl.every(Boolean);
      Object.keys(keys).forEach(function (k) { var v = per.map(function (m) { return m[k] || 0; }).sort(function (a, b) { return a - b; });
        var med = most ? v[Math.max(0, v.length - most)] : v[(v.length - 1) >> 1];
        if (anyFlash) { var f = per.filter(function (m, i) { return fl[i]; }).map(function (m) { return m[k] || 0; }).sort(function (a, b) { return a - b; }), fm = f[(f.length - 1) >> 1]; if (fm > med) med = fm; }
        if (med) total[k] = (total[k] || 0) + med; });
    });
    return total;
  }
  function byPart(counts) { var o = {}; Object.keys(counts).forEach(function (k) { var p = k.split('|')[0]; o[p] = (o[p] || 0) + counts[k]; }); return o; }
  function sum(o) { var t = 0; for (var k in o) t += o[k]; return t; }
  // D: {setsWithPart(part) -> Promise<[[set, qty]]>, loadSet(set) -> Promise<{p}>, total(set) -> real pieces}
  function match(counts, D, opt) {
    opt = opt || {};
    var parts = byPart(counts), seen = sum(parts), score = {};
    // (THE PART IN ITS COLOUR FIRST, owner photos of 42218, 31 Dec: by part alone the set was never among the few re-scored; where the
    // data has each part's sets by colour (k), a piece counts toward a set only in a colour the set has it in, and by part alone below K.byPart)
    var pc = D.setsWithPartColour && Object.keys(counts).length ? Object.keys(counts) : null;
    return Promise.all(Object.keys(parts).map(function (p) { return D.setsWithPart(p).then(function (l) { return [p, l]; }); })).then(function (rows) {
      return !pc ? rows : Promise.all(pc.map(function (k) { var i = k.indexOf('|'); return D.setsWithPartColour(k.slice(0, i), k.slice(i + 1)).then(function (l) { return [k, l]; }); })).then(function (cr) {
        if (cr.every(function (r) { return !r[1]; })) return rows;
        cr.forEach(function (r) { (r[1] || []).forEach(function (s) { score[s[0]] = (score[s[0]] || 0) + Math.min(counts[r[0]], s[1]); }); });
        rows.forEach(function (r) { r[1].forEach(function (s) { score[s[0]] = (score[s[0]] || 0) + LEGO_MATCH_.byPart * Math.min(parts[r[0]], s[1]); }); }); return null; });
    }).then(function (rows) {
      if (rows) rows.forEach(function (r) { r[1].forEach(function (s) { score[s[0]] = (score[s[0]] || 0) + Math.min(parts[r[0]], s[1]); }); });
      var cand = Object.keys(score).map(function (s) { return [s, score[s] / Math.sqrt(seen * (D.total(s) || 1))]; })
        .sort(function (a, b) { return b[1] - a[1]; }).slice(0, opt.top || 8);
      return Promise.all(cand.map(function (c) { return D.loadSet(c[0]).then(function (inv) {
        var need = {}; (inv ? inv.p : []).forEach(function (r) { if (!r[3]) need[key(r[0], r[1])] = (need[key(r[0], r[1])] || 0) + r[2]; });
        var got = 0; for (var k in counts) got += Math.min(counts[k], need[k] || 0);
        return { set: c[0], partScore: c[1], score: got / Math.sqrt(sum(counts) * (sum(need) || 1)) }; }); }));
    }).then(function (l) { return l.sort(function (a, b) { return b.score - a.score; }); });
  }
  // THE VERDICT (complete / incomplete / not sure yet): with tol (measured on the tune half by tools/lego-accuracy.js, in sure.json) the
  // net shortfall (pieces short less pieces counted beyond the set's need: a misread piece is one short and one over, a missing one only
  // short) is complete at or under tol.completeAt, incomplete over tol.incompleteAbove, and between them null: more photos. Without tol,
  // complete only when no shortfall goes beyond the spares.
  function progress(counts, inv, names, tol) {
    var need = {}, spare = {};
    inv.p.forEach(function (r) { var k = key(r[0], r[1]); if (r[3]) spare[k] = (spare[k] || 0) + r[2]; else need[k] = (need[k] || 0) + r[2]; });
    var total = sum(need), missing = [], short = 0, uncovered = false;
    Object.keys(need).forEach(function (k) { var m = need[k] - Math.min(need[k], counts[k] || 0); if (!m) return; short += m;
      if (m > (spare[k] || 0)) uncovered = true;
      var pc = k.split('|'); for (var i = 0; i < m; i++) missing.push({ part: pc[0], color: +pc[1], name: names ? names[pc[0]] : pc[0] }); });
    var extra = 0; Object.keys(counts).forEach(function (k) { extra += Math.max(0, counts[k] - (need[k] || 0)); });
    var net = short - extra, verdict = !tol ? (uncovered ? 'incomplete' : 'complete') : net <= tol.completeAt ? 'complete' : net > tol.incompleteAbove ? 'incomplete' : null;
    return { total: total, missing: tol && verdict === 'complete' ? [] : missing, percent: total ? 100 * (total - short) / total : 0, complete: verdict === 'complete', verdict: verdict, net: net };
  }
  // THE WEIGHT CHECK (owner: each batch weighed, box tared): the batch's counted pieces x their estimated grams against the typed grams.
  // The typed number's own resolution says how exact it is ("152" = to 1 g, "152.4" = to 0.1 g); each estimate is allowed LEGO_MATCH_.rel.
  // `fits` when the gap is within LEGO_MATCH_.z of that spread; a misfit means the count is off (missing or extra pieces): more photos.
  function weigh(counts, typed, weightOf) {
    var t = String(typed).trim().replace(',', '.'), g = parseFloat(t); if (!(g >= 0)) return null;
    var dp = (t.split('.')[1] || '').length, step = Math.pow(10, -dp), exp = 0, varEst = 0, unknown = 0;
    Object.keys(counts).forEach(function (k) { var w = weightOf(k.split('|')[0]); if (!w) { unknown += counts[k]; return; }
      exp += w * counts[k]; varEst += Math.pow(LEGO_MATCH_.rel * w, 2) * counts[k]; });
    var sd = Math.sqrt(varEst + step * step / LEGO_MATCH_.uniform), z = sd ? (g - exp) / sd : 0;
    return { typed: g, expected: exp, sd: sd, z: z, unknown: unknown, fits: Math.abs(z) <= LEGO_MATCH_.z };
  }
  var api = { weigh: weigh, count: count, match: match, progress: progress, key: key };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.LegoMatch = api;
})(this);
