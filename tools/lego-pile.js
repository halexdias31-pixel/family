#!/usr/bin/env node
// THE SCALE ON A PILE IN A BOX, MEASURED (owner photos, 29 Dec: a Technic set tipped into its cardboard box on a blanket, no sheet). Renders
// tools/lego-scene.js pile photos (the true scale known), runs every scale finder the page uses on them (js/lego-recog.js: the sheet's edges,
// the box, the pieces against the whole library and against the set typed) and says, per finder: found, its error, and whether the page
// would use it (js/lego-check.js scaleUse, with data/rebrickable/sure.json's gates when given). SURE-WRONG (used yet more than K.scaleRight
// out) must stay 0: a finder is let vote only when it never gives a wrong scale here.
// --kind clear / clear-sheet: the clear box (tools/lego-scene.js clearBox), with no sheet or the sheet inside: how often the box is read right.
// Usage: node tools/lego-pile.js --ldraw <ldraw dir> --data <data/rebrickable> [--kind pile|technic|clear|clear-sheet] [--real (a phone's light, softness and noise)] [--side (a low side light, long dark shadows, many black pieces)] [--seeds 1-6] [--png dir]
'use strict';
const fs = require('fs'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const S = require('./lego-scene.js'), R_ = require('./lego-render.js'), Rec = require('../js/lego-recog.js'), LC = require('../js/lego-check.js');
const DATA = arg('--data'), ctx = S.context(arg('--ldraw'), DATA), [s0, s1] = arg('--seeds', '1-6').split('-').map(Number), PNG = arg('--png', null), KIND = arg('--kind', 'pile'), REAL = process.argv.includes('--real'), SIDE = process.argv.includes('--side');
if (!['pile', 'technic', 'clear', 'clear-sheet'].includes(KIND)) throw new Error('--kind: pile, technic, clear or clear-sheet');
const T = (() => { try { return JSON.parse(fs.readFileSync(path.join(DATA, 'sure.json'))); } catch (e) { return null; } })();
const refsAll = (() => { const d = path.join(DATA, 'ref'); try { return [].concat(...JSON.parse(fs.readFileSync(path.join(d, 'index.json'))).map(b => JSON.parse(fs.readFileSync(path.join(d, b + '.json'))).map(Rec.unpack))); } catch (e) { return []; } })();
const seps = [], SEGHOLD = S.P.segHold, tally = {}, add = (k, v) => { (tally[k] = tally[k] || []).push(v); };
for (let seed = s0; seed <= s1; seed++) {
  const p = KIND === 'pile' || KIND === 'technic' ? S.pile(seed, ctx, { technic: KIND === 'technic', real: REAL, side: SIDE }) : S.clearBox(seed, ctx, { sheet: KIND === 'clear-sheet' }), img = { w: p.w, h: p.h, data: p.data, ch: 3 }, truth = p.mmPerPx, err = s => s ? Math.abs(Math.log(s / truth)) : null;
  if (PNG) fs.writeFileSync(path.join(PNG, KIND + seed + '.png'), R_.png(p.w, p.h, p.data));
  const line = [];
  // THE SEGMENTER AGAINST THE TRUTH (piles: the render's piece under each pixel): a piece is SEPARATE when one region holds most of it
  // (K.segHold) and most of that region is it; MERGED when its region is mostly other pieces or shared; SPLIT when no region holds most of it
  if (p.ids) { const seg = Rec.segment(img, { mmPerPx: Rec.K.mmPerPx, split: true, pieces: true }), n = {}, cross = {}, rn = {};
    for (let i = 0; i < p.w * p.h; i++) { const t = p.ids[i], l = seg.label[i]; if (t < 0) continue; n[t] = (n[t] || 0) + 1; if (l >= 0) { const k = t + ',' + l; cross[k] = (cross[k] || 0) + 1; } }
    for (let i = 0; i < p.w * p.h; i++) { const l = seg.label[i]; if (l >= 0) rn[l] = (rn[l] || 0) + 1; }
    const best = {}; Object.keys(cross).forEach(k => { const [t, l] = k.split(',').map(Number); if (!best[t] || cross[k] > best[t].c) best[t] = { l, c: cross[k] }; });
    const pieces = Object.keys(n).filter(t => n[t] >= Rec.K.minPx); let sep = 0, mer = 0, spl = 0;
    pieces.forEach(t => { const b = best[t]; if (!b || b.c < SEGHOLD * n[t]) spl++; else if (b.c >= SEGHOLD * rn[b.l]) sep++; else mer++; });
    line.push('segment: ' + pieces.length + ' pieces, separate ' + sep + ', merged ' + mer + ', split ' + spl + ' (' + seg.regions.length + ' regions)');
    seps.push([sep, mer, spl, pieces.length]); }
  const setRefs = refsAll.filter(r => p.parts.includes(r.part));
  const bw = {}, tries = { edges: Rec.scaleFromSheetEdges(img, Rec.RULERS.a4, {}), box: Rec.scaleFromBox(img, Rec.RULERS.rub9, bw), holes: Rec.scaleFromHoles(img) }; if (tries.holes) line.push('holes votes ' + tries.holes.votes + ', agree ' + tries.holes.agree); line.push('box walls clear ' + (bw.clear == null ? '-' : bw.clear.toFixed(1)));
  [['library', refsAll, false], ['set', setRefs, true]].forEach(([n, refs, typed]) => { const seen = {}; const sc = refs.length ? Rec.scaleFromPieces(img, refs, { seen }) : null; tries[n] = sc; tries[n + 'Used'] = LC.scaleUse(sc, seen, null, T, typed).sc; });
  // the box as the page uses it: only where the pieces' own scale bears it out (js/lego-check.js boxAgrees; the set's when typed, here the library's)
  tries.edgesUsed = tries.edges && (tries.edges.light >= LC.K.edgeLight || LC.boxAgrees(tries.edges, tries.library)) ? tries.edges : null; // (a dim sheet only where the pieces bear it out)
  tries.boxUsed = tries.box && LC.boxAgrees(tries.box, tries.library) ? tries.box : null;
  Object.keys(tries).forEach(k => { const sc = tries[k], e = err(sc && sc.mmPerPx), used = !k.endsWith('Used') || !!sc;
    add(k, { found: !!sc, e, wrong: !!sc && e > LC.K.scaleRight && (k.endsWith('Used') || k === 'holes') }); // (holes: the page uses them as found)
    line.push(k + ' ' + (sc ? sc.mmPerPx.toFixed(3) + ' (' + (100 * e).toFixed(0) + '% out' + (sc.sharp ? ', sharp ' + sc.sharp.toFixed(2) : '') + ')' : '-')); });
  console.log('pile ' + seed + ' (' + p.set + ', true ' + truth.toFixed(3) + ' mm/px): ' + line.join('; '));
}
console.log('\nMEASURED (' + (s1 - s0 + 1) + ' piles)');
if (seps.length) { const t = seps.reduce((a, q) => a.map((v, i) => v + q[i]), [0, 0, 0, 0]); console.log('segment: ' + t[3] + ' pieces, separate ' + (100 * t[0] / t[3]).toFixed(1) + '%, merged ' + (100 * t[1] / t[3]).toFixed(1) + '%, split ' + (100 * t[2] / t[3]).toFixed(1) + '%'); }
Object.keys(tally).forEach(k => { const t = tally[k], f = t.filter(x => x.found), es = f.map(x => x.e).sort((a, b) => a - b);
  console.log(k + ': found ' + f.length + '/' + t.length + (es.length ? ', error median ' + (100 * es[es.length >> 1]).toFixed(1) + '%, within 5% ' + es.filter(e => e <= LC.K.scaleRight).length : '') + ', sure-wrong ' + t.filter(x => x.wrong).length); });
