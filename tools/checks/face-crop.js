/* @family. — tools/checks/face-crop.js A PERSON'S PHOTO KEEPS THEIR HEAD (owner, 25 Dec: "the images on the people cards are a bit off"): the
   picture tag (css .face-photo) is a square cut from a taller portrait; cut from the middle it took off foreheads and chins. It is cut a quarter
   down (50% 25%), so a face in a portrait sits in the square. And the Drive thumbnail asked (js/shell.js photoUrl_) is at least three times the
   tag's width, so it is sharp on an iPhone's 3x screen. Planted: each undone. because: site.form */
'use strict';
function faults(read, tracked, plant) {
  const out = [], P = plant || {};
  let css = read('css/030-card.css'), sh = read('js/shell.js');
  if (P.file === 'css/030-card.css') css = css.replace(P.from, P.to);
  if (P.file === 'js/shell.js') sh = sh.replace(P.from, P.to);
  const rule = (/^\.face-photo \{[^}]*\}/m.exec(css) || [''])[0];
  if (!/background:[^;]*var\(--pic-face\) \/ cover/.test(rule) || !/--pic-face: 50% 25%;/.test(read('css/010-tokens.css'))) out.push('css/030-card.css .face-photo is not cut a quarter down (50% 25% / cover): a portrait loses its head');
  const sz = +((/thumbnail\?id=' \+ m\[1\] \+ '&sz=w(\d+)'/.exec(sh) || [])[1] || 0);
  if (sz < 210) out.push('js/shell.js photoUrl_ asks a Drive thumbnail under 210 px (the 70 px tag at 3x): blurred on an iPhone');
  return out;
}
module.exports = { fail: 'a person\'s photo is cut from the middle, or asked too small to be sharp at 3x',
  pass: 'the photo tag is cut a quarter down and asked at least three times its width',
  run: (read, tracked, plant) => faults(read, tracked, plant),
  breaks: [{ what: 'the photo cut from the middle again', file: 'css/030-card.css', from: 'var(--card-line) var(--pic-face) / cover', to: 'var(--card-line) center / cover' },
    { what: 'the thumbnail asked at 100 px', file: 'js/shell.js', from: "'&sz=w400'", to: "'&sz=w100'" }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const f = module.exports.run(R, [], null); f.forEach(x => console.error('face-crop: ' + x)); console.log('face-crop: ' + (f.length ? 'FAIL' : module.exports.pass));
  module.exports.breaks.forEach(b => console.log('plant ' + b.what + ': ' + (module.exports.run(R, [], b).length ? 'caught' : 'MISSED'))); process.exit(f.length ? 1 : 0); }
