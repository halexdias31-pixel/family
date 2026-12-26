/* @family. — tools/checks/game-width.js A GAME IS PLAYED, NEVER A PICTURE (live walk, iPhone 13, 26 Dec: Flappy Bird and the Hometown racer
   were drawn at about 60 x 75 px, because every canvas took the picture slot's height cap; and the racer drove only by arrow keys).
   The class: an interactive part (any <canvas> a card draws) sized as a picture. Rules: in css/020-base.css a canvas is in the column-width rule,
   and every canvas js/games.js draws lifts the picture rule's height cap on itself (max-height:none); each says touch-action:none (a finger plays, never scrolls); and
   js/games.js raceTouch_, run on a made-up canvas, drives the car from a finger (held: go; left or right third: turn; let go: stop).
   Planted: the cap back; the width gone; the racer scrolling; the finger ignored. because: site.form */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let css = read('css/020-base.css'), g = read('js/games.js');
  if (p === 'cap') g = g.replace('<canvas class="flappy" style="touch-action:none;max-height:none" ', '<canvas class="flappy" style="touch-action:none" ');
  if (p === 'narrow') css = css.replace('img, svg, iframe, canvas { width: 100%;', 'img, svg, iframe { width: 100%;');
  if (p === 'scroll') g = g.replace('<canvas class="race" style="touch-action:none;max-height:none" ', '<canvas class="race" style="max-height:none" ');
  if (p === 'finger') g = g.replace("const r = c.getBoundingClientRect(), f =", "return; const r = c.getBoundingClientRect(), f =");
  const sel = re => [...css.matchAll(re)].map(m => m[1].split(',').map(x => x.trim()));
  const capped = sel(/^([^{}\n]+)\{[^}]*max-height:\s*var\(--pic-h\)/gm), wide = sel(/^([^{}\n]+)\{[^}]*width:\s*100%[^}]*height:\s*auto/gm);
  const lifted = c => /style="[^"]*max-height:none/.test(c);
  if (!wide.some(l => l.includes('canvas'))) out.push('css/020-base.css: a canvas (a game) is not the column\'s width');
  const canv = g.match(/<canvas [^>]*/g) || [];
  if (!canv.length) out.push('js/games.js: no canvas found');
  canv.filter(c => !/style="[^"]*touch-action:none/.test(c)).forEach(c => out.push('js/games.js: a finger on ' + c.slice(0, 40) + ' scrolls the page instead of playing'));
  if (capped.some(l => l.includes('canvas'))) canv.filter(c => !lifted(c)).forEach(c => out.push('js/games.js: ' + c.slice(0, 40) + ' keeps the picture slot\'s height cap (css/020-base.css)'));
  const f = (/^const raceTouch_ = [\s\S]*?\n(?=document\.addEventListener\('pointerdown')/m.exec(g) || [''])[0];
  if (!f) return out.concat('js/games.js raceTouch_ not found');
  const canvas = { closest: s => (s === 'canvas.race' ? canvas : null), getBoundingClientRect: () => ({ left: 0, width: 300 }) };
  const C = { RACE_RUN_: { c: canvas }, RACE_HELD_: {}, document: { addEventListener: () => {} } };
  vm.runInNewContext(f + '\nthis.t = raceTouch_;', C);
  const ev = (type, x) => C.t({ type, clientX: x, buttons: 1, pointerType: 'touch', target: canvas, preventDefault: () => {} });
  ev('pointerdown', 150); if (!C.RACE_HELD_.up || C.RACE_HELD_.left || C.RACE_HELD_.right) out.push('a finger held in the racer\'s middle does not drive straight: ' + JSON.stringify(C.RACE_HELD_));
  ev('pointermove', 20); if (!C.RACE_HELD_.left) out.push('a finger on the racer\'s left third does not turn left');
  ev('pointermove', 290); if (!C.RACE_HELD_.right) out.push('a finger on the racer\'s right third does not turn right');
  ev('pointerup', 290); if (C.RACE_HELD_.up || C.RACE_HELD_.right) out.push('the racer keeps driving once the finger lets go');
  return out;
}
module.exports = { run, fail: 'a game is drawn as a picture, or cannot be played by a finger', pass: 'every canvas is the column\'s width with no picture cap, a finger plays it, and the racer drives by finger',
  breaks: [{ what: 'canvas back under the picture cap', p: 'cap' }, { what: 'canvas not the column width', p: 'narrow' }, { what: 'the racer scrolls under a finger', p: 'scroll' }, { what: 'the finger ignored', p: 'finger' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), read = x => fs.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('game-width: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('game-width: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
