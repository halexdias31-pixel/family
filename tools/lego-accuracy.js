#!/usr/bin/env node
// HOW WELL THE LEGO RECOGNISER DOES, MEASURED (LEGO check, owner 25 Dec: refined against rendered images of known parts and sets; numbers
// only, never claimed beyond what is measured). Picks test sets and distractor sets at random (seeded) from every set whose pieces LDraw
// can all draw, renders references of every part they hold (the recogniser's library), then renders each test set in batches, shaken
// several times, with a few pieces taken out, and runs js/lego-recog.js and js/lego-match.js on the pictures alone.
// Reports: pieces found, part right, colour right, both right; the set worked out (top 1, out of every set); % complete worked out vs true.
// SURE, MEASURED (owner: a result only when sure): each batch's photo-to-photo agreement and each set's match margin (js/lego-check.js), with
// whether that batch's count and that set were right; their gates (LegoCheck.threshold) go to --sure <file> (data/rebrickable/sure.json).
// NO RULER: no box or sheet is read; each photo is drawn at its own zoom (0.7-1.4 of the usual, seeded) and the scale is worked out from the
// pieces alone (js/lego-recog.js scaleFromPieces) against the set's own parts (--scale pieces: the set number typed, as the page does) or the
// whole library (--scale library: no set typed); the scale's error is reported.
// Usage: node tools/lego-accuracy.js --ldraw <ldraw dir> [--scale ruler|pieces|library] [--data data/rebrickable] [--sets 6] [--distract 40] [--seed 1] [--shakes 3] [--png dir] [--sure file] [--scaledump file: each no-ruler photo's scale error and sharpness, for tools/lego-scale-gate.js] [--bias b: the true scale off by b, to measure what a scale error costs]
'use strict';
const fs = require('fs'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const R_ = require('./lego-render.js'), lib = require('./lego-ldraw.js').library(arg('--ldraw')), D = require('../js/lego-data.js');
const Rec = require('../js/lego-recog.js'), Mat = require('../js/lego-match.js'), LC = require('../js/lego-check.js');
const DATA = arg('--data', path.join(__dirname, '..', 'data', 'rebrickable')), SEED = +arg('--seed', 1), SHAKES = +arg('--shakes', 3), BATCH = +arg('--batch', 100);
const VERBOSE = process.argv.includes('-v'), WSET = arg('--weight', null), // --weight name=value: one of the recogniser's weights, for tuning on the tune half
  GATES = arg('--gates', null) ? JSON.parse(fs.readFileSync(arg('--gates'))) : null, DUMP = arg('--dump', null), DUMPED = [], TABLE = process.argv.includes('--table'), PNG = arg('--png', null), REMOVE = +arg('--remove', 3), STRAYS = +arg('--strays', 0), SURF = require('./lego-surfaces.js').SURFACES[arg('--surface', 'sheet')];
if (!['ruler', 'pieces', 'library'].includes(arg('--scale', 'ruler'))) throw new Error('--scale: ruler, pieces or library');
if (!SURF) throw new Error('--surface: one of ' + Object.keys(require('./lego-surfaces.js').SURFACES).join(' '));
const SCALE = arg('--scale', 'ruler'), NORULER = SCALE !== 'ruler', ZOOM = require('./lego-surfaces.json').zoom, scaleErr = [], scaleS = []; let scaleUsed = 0, scaleUsedRight = 0, scaleRefused = 0;
const read = f => JSON.parse(fs.readFileSync(path.join(DATA, f)));
const colours = read('colors.json'), sets = read('sets.json'), total = {}; sets.forEach(s => total[s[0]] = s[3]);
const shard = {}, getShard = (dir, k) => shard[dir + k] || (shard[dir + k] = read(dir + '/' + D.shardOf(k) + '.json'));
const inv = s => getShard('set', s)[s];
const R = R_.rng(SEED), shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const tris = {}, getTris = p => p in tris ? tris[p] : (tris[p] = lib.part(p));
const drawable = s => { const v = inv(s); return v && v.p.every(r => lib.find(r[0] + '.dat')); };

// THE SETS: small-to-middling (30-150 real pieces), every piece drawable.
const pool = shuffle(sets.filter(s => s[3] >= 30 && s[3] <= 150).map(s => s[0]));
// HELD OUT: every set belongs for good to one half, by a hash of its number, never by the seed: --split tune for working on the
// recogniser, --split test (the default) for reporting, so nothing is tuned and reported on the same sets. Distractors come from either.
const SPLIT = arg('--split', 'test'), half = s => [...s].reduce((h, c) => h + c.charCodeAt(0), 0) % 2 ? 'test' : 'tune';
// --skip n: leave out the first n test sets, so shards of one run measure different sets
const SKIP = +arg('--skip', 0); let skipped = 0;
const test = [], distract = [], NSETS = +arg('--sets', 6), NDIS = +arg('--distract', 40);
for (const s of pool) { if (test.length >= NSETS && distract.length >= NDIS) break; if (!drawable(s)) continue;
  if (half(s) === SPLIT && skipped < SKIP) { skipped++; continue; }
  if (test.length < NSETS && half(s) === SPLIT) test.push(s); else if (distract.length < NDIS) distract.push(s); }
const libParts = [...new Set([...test, ...distract].flatMap(s => inv(s).p.map(r => r[0])))];
console.log(`${SPLIT} half; test sets: ${test.join(' ')}; library: ${libParts.length} parts from ${test.length + distract.length} sets`);

// THE REFERENCES: made by tools/lego-refs.js, as the site gets them. With --refs <dir> (its built bins) the whole database is the
// library, packed and unpacked exactly as the page reads it; otherwise only the test and distractor sets' parts.
const REFS = arg('--refs', null), refs = [], lit = {}; // lit: the shadowed views by part, used only knowing the set, as the page does
if (REFS) { fs.readdirSync(REFS).filter(f => f.endsWith('.json') && f !== 'index.json' && f !== 'lit.json').forEach(f => JSON.parse(fs.readFileSync(path.join(REFS, f))).forEach(r => refs.push(Rec.unpack(r))));
  const LD = path.join(REFS, 'lit'); if (fs.existsSync(LD)) fs.readdirSync(LD).forEach(f => { lit[decodeURIComponent(f.replace(/\.json$/, ''))] = JSON.parse(fs.readFileSync(path.join(LD, f))).map(Rec.unpack); }); }
else { const { refsOf } = require('./lego-refs.js'); libParts.forEach(p => refsOf(p, getTris, colours).forEach(m => { const u = Rec.unpack(Rec.pack(p, m)); if (m.lit) (lit[p] = lit[p] || []).push(u); else refs.push(u); })); }
const KNOWN = new Map(), knownRefs = I => KNOWN.get(I) || (KNOWN.set(I, (() => { const L = [].concat(...[...new Set(I.p.map(r => r[0]))].map(p => lit[p] || [])); return L.length ? refs.concat(L) : refs; })()), KNOWN.get(I));
const mmPerPx = 0.4 / R_.DEFAULTS.scale, opt = R_.DEFAULTS;
// --camera <mm>: the phone that high over the sheet, in perspective (tools/lego-render.js camH, in LDU); --shadow: the key light casts shadows
const CAM = arg('--camera', null) ? +arg('--camera') / R_.LDU_MM : 0, SHADOW = process.argv.includes('--shadow');
// --ramp <low>: the light falls off across each photo to this share at its darkest, in a random direction (tools/lego-render.js opt.ramp)
const RAMP = arg('--ramp', null) == null ? null : +arg('--ramp');
const libSize = REFS ? new Set(refs.map(r => r.part)).size : libParts.length;
console.log(`references: ${refs.length}`);
const pal = Rec.palette(colours);
const KSET = arg('--recog', null); // --recog name=value: one of the recogniser's constants (js/lego-recog.js K), for tuning on the tune half
if (KSET && Rec.K) KSET.split(',').forEach(kv => { const [k, v] = kv.split('='); Rec.K[k] = +v; console.log('recog', k, '=', v); });
if (WSET && Rec.K) { const [k, v] = WSET.split('='); Rec.K.weights[k] = +v; console.log('weight', k, '=', v); }

(async () => {
  const S = { pieces: 0, found: 0, part: 0, colour: 0, both: 0, split: 0, sets: 0, setRight: 0, pctErr: [], completeRight: 0, whole: 0, wholeRight: 0, wrong: [], againRight: 0, againOf: 0, wBatches: 0, wAgree: 0, wWrong: 0, wCaught: 0, agreeS: [], marginS: [], netS: [], agreeMin: [], decided: 0, decidedRight: 0, sureN: 0, sureRight: 0 };
  const loaders = Object.assign(D.readers(f => { try { return JSON.parse(fs.readFileSync(f)); } catch (e) { return null; } }, DATA + '/'), { total: s => total[s] });
  for (const s of test) {
    console.log(`${s}: drawing ${test.indexOf(s) + 1}/${test.length}`); // so a set that stalls is named in the log
    const pieces = []; inv(s).p.forEach(([part, color, q, sp]) => { if (!sp) for (let k = 0; k < q; k++) pieces.push({ part, color }); });
    // every other test set has nothing missing, so the "complete" verdict is itself tested
    const whole = test.indexOf(s) % 2 === 1; shuffle(pieces); const kept = pieces.slice(whole ? 0 : REMOVE);
    // --strays N: N pieces that are not the set's (parts of other library sets, in the set's own colours) lie in the pile too, as a mixed pile
    // has them; they are never in the truth, so a check that counts one as a missing piece of the set is measured wrong (settle's risk)
    const truthCounts = {}, mineParts = new Set(inv(s).p.map(r => r[0])), others = libParts.filter(q => !mineParts.has(q)), setCols = [...new Set(inv(s).p.map(r => r[1]))];
    const strays = []; for (let k = 0; k < STRAYS && others.length; k++) { const g = R_.rng(SEED * (test.length + 1) * (STRAYS + 1) + test.indexOf(s) * (STRAYS + 1) + k); strays.push({ part: others[Math.floor(g() * others.length)], color: setCols[Math.floor(g() * setCols.length)] }); }
    kept.forEach(p => { const k = Mat.key(p.part, p.color); truthCounts[k] = (truthCounts[k] || 0) + 1; });
    // BATCHES as the owner makes them: up to BATCH pieces; what does not fit the box in the first photo goes to the next batch, and every
    // shake of a batch holds the same pieces (another seed is tried if a shake cannot fit them all).
    const batches = [], queue = kept.concat(strays), conf = {}, mineP = new Set(inv(s).p.map(r => r[0])), setRefs = refs.filter(r => mineP.has(r.part));
    for (let b = 0; queue.length; b++) {
      let mine = queue.splice(0, BATCH); const photos = [];
      for (let k = 0; k < SHAKES; k++) {
        let pl = null, seed = 0;
        for (let tr = 0; tr < 8; tr++) { seed = SEED * 7919 + test.indexOf(s) * 131 + b * 17 + k * 1000 + tr * 100003;
          pl = R_.layout(mine, getTris, opt, seed); if (pl.length === mine.length || k === 0) break; }
        if (k === 0 && pl.length < mine.length) { const inBox = new Set(pl.map(x => x.piece)); queue.unshift(...mine.filter(x => !inBox.has(x))); mine = mine.filter(x => inBox.has(x)); }
        const zoom = NORULER ? ZOOM[0] * Math.pow(ZOOM[1] / ZOOM[0], R_.rng(seed)()) : 1, r = R_.render(pl, colours, Object.assign({}, opt, { surface: SURF.at, light: SURF.light, scale: opt.scale * zoom, camH: CAM, shadow: SHADOW, ramp: RAMP == null ? null : { low: RAMP, az: R_.rng(seed + seed)() * 2 * Math.PI }, lightAz: SHADOW ? R_.rng(seed + 1)() * 2 * Math.PI : null }), seed);
        if (PNG) { fs.mkdirSync(PNG, { recursive: true }); fs.writeFileSync(path.join(PNG, `${s}-b${b + 1}-s${k + 1}.png`), R_.png(r.w, r.h, r.rgb)); }
        // --table: the sheet lies on a darker table (a border the square root of the photo's height wide, in LEGO's own Dark Tan), so the A4 mode is measured as a real photo has it
        let img = { w: r.w, h: r.h, data: r.rgb, ch: 3 }, sheet = null;
        if (TABLE) { const P = Math.round(Math.sqrt(r.h)), tan = Object.values(colours).find(c => c[0] === 'Dark Tan')[1], ldu = r.mmPerPx * opt.scale, W2 = r.w + 2 * P, H2 = r.h + 2 * P, dd = new Uint8Array(W2 * H2 * 3);
          for (let i = 0; i < W2 * H2; i++) dd.set([0, 2, 4].map(k => Number('0x' + tan.slice(k, k + 2))), i * 3);
          for (let y = 0; y < r.h; y++) dd.set(r.rgb.subarray(y * r.w * 3, (y + 1) * r.w * 3), ((y + P) * W2 + P) * 3);
          img = { w: W2, h: H2, data: dd, ch: 3 }; sheet = Rec.scaleFromSheet(img, [opt.boxW * ldu, opt.boxH * ldu]); r.truth.forEach(t => { t.x += P; t.y += P; }); }
        let mm = r.mmPerPx * (1 + +arg('--bias', 0)); if (NORULER) { const sc = Rec.scaleFromPieces(img, SCALE === 'pieces' ? setRefs : refs); scaleErr.push(sc ? Math.abs(sc.mmPerPx / r.mmPerPx - 1) : Infinity); if (sc) scaleS.push({ err: Math.abs(sc.mmPerPx / r.mmPerPx - 1), sharp: sc.sharp, share: sc.share, n: sc.matched, of: sc.of, textured: sc.textured }); mm = sc ? sc.mmPerPx : null;
          // the page's rule (js/lego-check.js scaleUse): a scale from the pieces is used only as sharp as its measured gate, else refused
          const u = LC.scaleUse(sc, {}, null, null, SCALE === 'pieces'); if (sc && !u.sc) { mm = null; scaleRefused++; } else if (sc) { scaleUsed++; if (Math.abs(sc.mmPerPx / r.mmPerPx - 1) <= LC.K.scaleRight) scaleUsedRight++; } }
        const got = mm ? Rec.recognise(img, mm, refs, pal, { sheet, coloursOf: p => (getShard('part', p)[p] || {}).c }) : Object.assign([], { textured: false, refused: true }); got.noRuler = NORULER;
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
    batches.forEach((ph, b) => { const ag = ph.map(got => Rec.again(got, knownRefs(inv(s)), pal, inv(s))), c = Mat.count([ag]), tc = {};
      ph[0].truthKeys.forEach(k => tc[k] = (tc[k] || 0) + 1);
      const wOf = p => (getShard('part', p)[p] || {}).w, trueG = Object.keys(tc).reduce((t, k) => t + (wOf(k.split('|')[0]) || 0) * tc[k], 0);
      const chk = Mat.weigh(c, trueG.toFixed(0), wOf), right = Object.keys(tc).every(k => c[k] === tc[k]) && Object.keys(c).every(k => c[k] === tc[k]);
      S.agreeS.push({ v: LC.agreement(ag), right }); S.wBatches++; if (chk && chk.fits === right) S.wAgree++; if (!right) { S.wWrong++; if (chk && !chk.fits) S.wCaught++; } });
    const agMin = Math.min(...batches.map(ph => LC.agreement(ph.map(got => Rec.again(got, knownRefs(inv(s)), pal, inv(s)))))); S.agreeMin.push(agMin);
    const counts = Mat.count(batches), ranked = await Mat.match(counts, loaders);
    // the pieces looked at again knowing the set: worked out (what the card shows with no set number) and given (with one)
    const redo = set => Mat.count(batches.map(ph => ph.map(got => Rec.again(got, knownRefs(inv(set)), pal, inv(set)))));
    const worked = ranked[0] ? ranked[0].set : null, truth = Mat.progress(truthCounts, inv(s));
    const TOL = GATES && GATES.tol, est = worked ? Mat.progress(redo(worked), inv(worked), null, TOL) : { percent: 0, verdict: null }, estKnown = Mat.progress(redo(s), inv(s), null, TOL);
    S.netS.push({ net: estKnown.net, whole }); const truthV = whole ? 'complete' : 'incomplete';
    if (TOL && estKnown.verdict != null) { S.decided++; if (estKnown.verdict === truthV) S.decidedRight++; }
    // SURE as the card says it (no set typed): the gates measured on the tune half (--gates), the verdict decided on the set worked out
    const rough = batches.some(ph => ph.some(g => g.textured)); if (rough) S.rough = (S.rough || 0) + 1;
    if (GATES && !(rough && !GATES.textured) && !(NORULER && batches.some(ph => ph.some(g => g.refused))) && GATES.margin != null && GATES.agree != null && est.verdict != null && LC.margin(ranked) >= GATES.margin && agMin >= GATES.agree) { S.sureN++; if (worked === s && est.verdict === truthV) S.sureRight++; }
    S.sets++; if (worked === s) S.setRight++; S.marginS.push({ v: LC.margin(ranked), right: worked === s });
    const again = redo(s);
    if (DUMP) DUMPED.push({ set: s, whole, truth: truthCounts, again, photos: batches.map(ph => ph.map(got => Mat.count([[Rec.again(got, knownRefs(inv(s)), pal, inv(s))]]))), ranked: ranked.slice(0, 5).map(r => [r.set, r.score]) }); let tp = 0; for (const k in again) tp += Math.min(again[k], truthCounts[k] || 0); S.againRight += tp; S.againOf += kept.length; S.pctErr.push(Math.abs(estKnown.percent - truth.percent)); if (estKnown.complete === whole) S.completeRight++; if (whole) { S.whole++; if (estKnown.complete) S.wholeRight++; }
    console.log(`${s}: worked out ${ranked.slice(0, 3).map(r => r.set + ' ' + r.score.toFixed(2)).join(', ')}; true ${truth.percent.toFixed(1)}% (${truth.missing.length} missing), measured ${estKnown.percent.toFixed(1)}% with the set known, ${est.percent.toFixed(1)}% with the set worked out`);
  }
  // THE TOLERANCE, from this run's sets: complete at or under one less than the smallest net shortfall any set with pieces missing had (and
  // never above the largest a complete set had), incomplete over the largest a complete set had; between, more photos.
  const W_ = S.netS.filter(x => x.whole).map(x => x.net), M_ = S.netS.filter(x => !x.whole).map(x => x.net);
  const tol = W_.length && M_.length ? { completeAt: Math.min(Math.min(...M_) - 1, Math.max(...W_)), incompleteAbove: Math.max(...W_) } : null;
  // agreement as a gate: when no right batch stands above every wrong one (photos agree on a misread too) it cannot tell them apart, so it
  // is the batches' lowest agreement on the sets whose verdict was right, and the verdict and margin carry the gate
  const agT = LC.threshold(S.agreeS);
  const T = { agree: agT != null ? agT : S.agreeMin.length ? Math.min(...S.agreeMin) : null, agreeSeparates: agT != null, margin: LC.threshold(S.marginS), tol }, fmt = v => v == null ? 'none (never sure)' : v.toFixed(3);
  const above = (L, t) => t == null ? '0/' + L.filter(x => x.right).length : L.filter(x => x.right && x.v >= t).length + '/' + L.filter(x => x.right).length;
  if (arg('--sure', null)) fs.writeFileSync(arg('--sure'), JSON.stringify(Object.assign({ _about: 'tools/lego-accuracy.js: the LEGO check\'s sure gates, measured (js/lego-check.js)', sets: S.sets, batches: S.wBatches, seed: SEED, shakes: SHAKES }, NORULER ? { pieces: true } : {}, T)));
  const pc = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : 'n/a';
  const lines = [
    `pieces drawn: ${S.pieces} in ${S.sets} sets x ${SHAKES} shaken photos; library ${libSize} parts (${refs.length} references)`,
    `found as a separate piece: ${pc(S.found, S.pieces)} (merged with a neighbour: ${pc(S.split, S.pieces)})`,
    `part right: ${pc(S.part, S.pieces)}; colour right: ${pc(S.colour, S.pieces)}; both right: ${pc(S.both, S.pieces)}`,
    `pieces counted right (part and colour, per batch), set known: ${pc(S.againRight, S.againOf)}`,
    `weight check (typed to 1 g): agrees with the count being right/wrong in ${S.wAgree}/${S.wBatches} batches; wrong counts caught ${S.wCaught}/${S.wWrong}`,
    `set worked out (top 1 of ${sets.length}): ${S.setRight}/${S.sets}`,
    `sure gates (lowest value above every wrong answer): agreement ${fmt(T.agree)} (right batches at or above it: ${above(S.agreeS, T.agree)}), set margin ${fmt(T.margin)} (right sets at or above it: ${above(S.marginS, T.margin)})`,
    `tolerance from this run: ${JSON.stringify(tol)}; ${GATES ? 'gates read from ' + arg('--gates') + ': ' + JSON.stringify({ agree: GATES.agree, margin: GATES.margin, tol: GATES.tol }) : 'no gates read'}`,
    `verdict with the read tolerance (set known): decided ${S.decided}/${S.sets}, right ${S.decidedRight}/${S.decided}`,
    `sure as the card says it (read gates, set worked out): ${S.sureN}/${S.sets} sure, right ${S.sureRight}/${S.sureN}; on a textured surface (never sure until gates are measured there): ${S.rough || 0}/${S.sets} sets${NORULER ? '; no ruler: sure only where every photo\'s scale passed its gate' : ''}`,
    ...(NORULER ? [`scale from the pieces (no ruler): ${scaleErr.length} photos, none found ${scaleErr.filter(e => e === Infinity).length}; error median ${(100 * (scaleErr.slice().sort((a, b) => a - b)[scaleErr.length >> 1] || 0)).toFixed(1)}%, within 5% ${scaleErr.filter(e => e <= 0.05).length}/${scaleErr.length}, worst ${(100 * Math.max(...scaleErr.filter(isFinite), 0)).toFixed(1)}%`, `scale used as the page would (as sharp as its gate, js/lego-check.js K.pieces): ${scaleUsed} photos, within 5% ${scaleUsedRight}/${scaleUsed}; refused (asks for the set number or a plainer surface) ${scaleRefused}`] : []),
    `% complete with the set known: mean error ${(S.pctErr.reduce((a, b) => a + b, 0) / (S.pctErr.length || 1)).toFixed(1)} points; complete/incomplete right ${S.completeRight}/${S.sets} (nothing missing, said complete: ${S.wholeRight}/${S.whole}; pieces missing, said incomplete: ${S.completeRight - S.wholeRight}/${S.sets - S.whole})`];
  if (DUMP) fs.writeFileSync(DUMP, JSON.stringify(DUMPED));
  if (arg('--scaledump', null)) fs.writeFileSync(arg('--scaledump'), JSON.stringify(scaleS));
  if (VERBOSE) console.log('part mistakes', S.wrong.join(' '));
  console.log('\nMEASURED\n' + lines.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '## LEGO recogniser, measured (' + SPLIT + ' half, ' + S.sets + ' sets)\n\n' + lines.map(l => '- ' + l).join('\n') + '\n');
})();
