#!/usr/bin/env node
// HOW WELL THE LEGO RECOGNISER DOES, MEASURED (LEGO check, owner 25 Dec: refined against rendered images of known parts and sets; numbers
// only, never claimed beyond what is measured). Picks test sets and distractor sets at random (seeded) from every set whose pieces LDraw
// can all draw, renders references of every part they hold (the recogniser's library), then renders each test set in batches, shaken
// several times, with a few pieces taken out, and runs js/lego-recog.js and js/lego-match.js on the pictures alone.
// Reports: pieces found, part right, colour right, both right; the set worked out (top 1, out of every set); % complete worked out vs true.
// Usage: node tools/lego-accuracy.js --ldraw <ldraw dir> [--data data/rebrickable] [--sets 6] [--distract 40] [--seed 1] [--shakes 3] [--png dir]
'use strict';
const fs = require('fs'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const R_ = require('./lego-render.js'), lib = require('./lego-ldraw.js').library(arg('--ldraw')), D = require('../js/lego-data.js');
const Rec = require('../js/lego-recog.js'), Mat = require('../js/lego-match.js');
const DATA = arg('--data', path.join(__dirname, '..', 'data', 'rebrickable')), SEED = +arg('--seed', 1), SHAKES = +arg('--shakes', 3), BATCH = +arg('--batch', 100);
const VERBOSE = process.argv.includes('-v'), PNG = arg('--png', null), REMOVE = +arg('--remove', 3);
const read = f => JSON.parse(fs.readFileSync(path.join(DATA, f)));
const colours = read('colors.json'), sets = read('sets.json'), total = {}; sets.forEach(s => total[s[0]] = s[3]);
const shard = {}, getShard = (dir, k) => shard[dir + k] || (shard[dir + k] = read(dir + '/' + D.shardOf(k) + '.json'));
const inv = s => getShard('set', s)[s];
const R = R_.rng(SEED), shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const tris = {}, getTris = p => p in tris ? tris[p] : (tris[p] = lib.part(p));
const drawable = s => { const v = inv(s); return v && v.p.every(r => lib.find(r[0] + '.dat')); };

// THE SETS: small-to-middling (30-150 real pieces), every piece drawable.
const pool = shuffle(sets.filter(s => s[3] >= 30 && s[3] <= 150).map(s => s[0]));
const test = [], distract = [];
for (const s of pool) { if (test.length >= +arg('--sets', 6) && distract.length >= +arg('--distract', 40)) break; if (!drawable(s)) continue; (test.length < +arg('--sets', 6) ? test : distract).push(s); }
const libParts = [...new Set([...test, ...distract].flatMap(s => inv(s).p.map(r => r[0])))];
console.log(`test sets: ${test.join(' ')}; library: ${libParts.length} parts from ${test.length + distract.length} sets`);

// THE REFERENCES: each part alone, in each rest, at three turns, in one grey; measured exactly as a photo's pieces are.
const opt = R_.DEFAULTS, mmPerPx = 0.4 / opt.scale, refs = [];
for (const p of libParts) {
  const t = getTris(p); if (!t || !t.length) continue;
  for (const m of R_.rests(t)) for (const a of [0, 0.5, 1.2]) {
    const tt = R_.turnY(R_.apply(t, m), a), b = R_.bounds(tt), g = 12;
    const o = Object.assign({}, opt, { boxW: b.mx[0] - b.mn[0] + 2 * g, boxH: b.mx[2] - b.mn[2] + 2 * g });
    const r = R_.render([{ piece: { part: p, color: 71 }, tris: tt, dx: g - b.mn[0], dy: -b.mx[1], dz: g - b.mn[2] }], colours, o, 7);
    const seg = Rec.segment({ w: r.w, h: r.h, data: r.rgb, ch: 3 }), big = seg.regions.sort((x, y) => y.pix.length - x.pix.length)[0];
    if (big) refs.push(Object.assign({ part: p }, Rec.measure(seg, big, mmPerPx)));
  }
}
console.log(`references: ${refs.length}`);
const pal = Rec.palette(colours);

(async () => {
  const S = { pieces: 0, found: 0, part: 0, colour: 0, both: 0, split: 0, sets: 0, setRight: 0, pctErr: [], completeRight: 0, wrong: [], againRight: 0, againOf: 0, wBatches: 0, wAgree: 0, wWrong: 0, wCaught: 0 };
  const loaders = Object.assign(D.readers(f => { try { return JSON.parse(fs.readFileSync(f)); } catch (e) { return null; } }, DATA + '/'), { total: s => total[s] });
  for (const s of test) {
    const pieces = []; inv(s).p.forEach(([part, color, q, sp]) => { if (!sp) for (let k = 0; k < q; k++) pieces.push({ part, color }); });
    shuffle(pieces); const kept = pieces.slice(REMOVE);
    const truthCounts = {}; kept.forEach(p => { const k = Mat.key(p.part, p.color); truthCounts[k] = (truthCounts[k] || 0) + 1; });
    // BATCHES as the owner makes them: up to BATCH pieces; what does not fit the box in the first photo goes to the next batch, and every
    // shake of a batch holds the same pieces (another seed is tried if a shake cannot fit them all).
    const batches = [], queue = kept.slice(), conf = {};
    for (let b = 0; queue.length; b++) {
      let mine = queue.splice(0, BATCH); const photos = [];
      for (let k = 0; k < SHAKES; k++) {
        let pl = null, seed = 0;
        for (let tr = 0; tr < 8; tr++) { seed = SEED * 7919 + test.indexOf(s) * 131 + b * 17 + k * 1000 + tr * 100003;
          pl = R_.layout(mine, getTris, opt, seed); if (pl.length === mine.length || k === 0) break; }
        if (k === 0 && pl.length < mine.length) { const inBox = new Set(pl.map(x => x.piece)); queue.unshift(...mine.filter(x => !inBox.has(x))); mine = mine.filter(x => inBox.has(x)); }
        const r = R_.render(pl, colours, opt, seed);
        if (PNG) { fs.mkdirSync(PNG, { recursive: true }); fs.writeFileSync(path.join(PNG, `${s}-b${b + 1}-s${k + 1}.png`), R_.png(r.w, r.h, r.rgb)); }
        const got = Rec.recognise({ w: r.w, h: r.h, data: r.rgb, ch: 3 }, r.mmPerPx, refs, pal, { coloursOf: p => (getShard('part', p)[p] || {}).c });
        // each drawn piece is matched to the found piece nearest its centre (within 6 mm); a found piece claimed twice is two pieces merged
        const claim = new Map();
        r.truth.forEach(t => { S.pieces++; let best = null, bd = 6 / r.mmPerPx;
          got.forEach(g => { const d = Math.hypot(g.x - t.x, g.y - t.y); if (d < bd) { bd = d; best = g; } });
          if (!best) return; if (claim.has(best)) { S.split++; return; } claim.set(best, t); S.found++;
          if (best.part === t.part) S.part++; if (best.color === t.color) S.colour++; else if (VERBOSE) conf[colours[t.color][0] + ' -> ' + (colours[best.color] || ['?'])[0]] = (conf[colours[t.color][0] + ' -> ' + (colours[best.color] || ['?'])[0]] || 0) + 1;
          if (best.part === t.part && best.color === t.color) S.both++; else if (VERBOSE && best.part !== t.part) S.wrong.push(t.part + '->' + best.part); });
        got.truthKeys = r.truth.map(t => Mat.key(t.part, t.color)); photos.push(got);
      }
      batches.push(photos);
    }
    if (VERBOSE) console.log('  colour mistakes', JSON.stringify(conf));
    // THE WEIGHT CHECK, per batch: typed grams are the true pieces' estimated grams to 1 g; does `fits` agree with the count being right?
    batches.forEach((ph, b) => { const c = Mat.count([ph.map(got => Rec.again(got, refs, pal, inv(s)))]), tc = {};
      ph[0].truthKeys.forEach(k => tc[k] = (tc[k] || 0) + 1);
      const wOf = p => (getShard('part', p)[p] || {}).w, trueG = Object.keys(tc).reduce((t, k) => t + (wOf(k.split('|')[0]) || 0) * tc[k], 0);
      const chk = Mat.weigh(c, trueG.toFixed(0), wOf), right = Object.keys(tc).every(k => c[k] === tc[k]) && Object.keys(c).every(k => c[k] === tc[k]);
      S.wBatches++; if (chk && chk.fits === right) S.wAgree++; if (!right) { S.wWrong++; if (chk && !chk.fits) S.wCaught++; } });
    const counts = Mat.count(batches), ranked = await Mat.match(counts, loaders);
    // the pieces looked at again knowing the set: worked out (what the card shows with no set number) and given (with one)
    const redo = set => Mat.count(batches.map(ph => ph.map(got => Rec.again(got, refs, pal, inv(set)))));
    const worked = ranked[0] ? ranked[0].set : null, truth = Mat.progress(truthCounts, inv(s));
    const est = worked ? Mat.progress(redo(worked), inv(worked)) : { percent: 0 }, estKnown = Mat.progress(redo(s), inv(s));
    S.sets++; if (worked === s) S.setRight++;
    const again = redo(s); let tp = 0; for (const k in again) tp += Math.min(again[k], truthCounts[k] || 0); S.againRight += tp; S.againOf += kept.length; S.pctErr.push(Math.abs(estKnown.percent - truth.percent)); if (estKnown.complete === truth.complete) S.completeRight++;
    console.log(`${s}: worked out ${ranked.slice(0, 3).map(r => r.set + ' ' + r.score.toFixed(2)).join(', ')}; true ${truth.percent.toFixed(1)}% (${truth.missing.length} missing), measured ${estKnown.percent.toFixed(1)}% with the set known, ${est.percent.toFixed(1)}% with the set worked out`);
  }
  const pc = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : 'n/a';
  const lines = [
    `pieces drawn: ${S.pieces} in ${S.sets} sets x ${SHAKES} shaken photos; library ${libParts.length} parts (${refs.length} references)`,
    `found as a separate piece: ${pc(S.found, S.pieces)} (merged with a neighbour: ${pc(S.split, S.pieces)})`,
    `part right: ${pc(S.part, S.pieces)}; colour right: ${pc(S.colour, S.pieces)}; both right: ${pc(S.both, S.pieces)}`,
    `pieces counted right (part and colour, per batch), set known: ${pc(S.againRight, S.againOf)}`,
    `weight check (typed to 1 g): agrees with the count being right/wrong in ${S.wAgree}/${S.wBatches} batches; wrong counts caught ${S.wCaught}/${S.wWrong}`,
    `set worked out (top 1 of ${sets.length}): ${S.setRight}/${S.sets}`,
    `% complete with the set known: mean error ${(S.pctErr.reduce((a, b) => a + b, 0) / (S.pctErr.length || 1)).toFixed(1)} points; complete/incomplete right ${S.completeRight}/${S.sets}`];
  if (VERBOSE) console.log('part mistakes', S.wrong.join(' '));
  console.log('\nMEASURED\n' + lines.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '## LEGO recogniser, measured\n\n' + lines.map(l => '- ' + l).join('\n') + '\n');
})();
