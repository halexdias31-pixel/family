/* @family. — tools/checks/face-crop.js A PERSON'S PHOTO KEEPS THEIR HEAD (owner, 25 Dec: "the images on the people cards are a bit off"): the
   picture tag (css .face-photo) is a square cut from a taller portrait; cut from the middle it took off foreheads and chins. It is cut a quarter
   down (50% 25%), so a face in a portrait sits in the square. And the Drive thumbnail asked (js/shell.js photoUrl_) is at least three times the
   tag's width, so it is sharp on an iPhone's 3x screen. Planted: each undone. because: site.form */
'use strict';
function faults(read, tracked, plant) {
  const out = [], P = plant || {}; /* rounded square, Drive only, nothing for no photo: owner 25 Dec */
  let css = read('css/030-card.css'), sh = read('js/shell.js');
  if (P.file === 'css/030-card.css') css = css.replace(P.from, P.to);
  if (P.file === 'js/shell.js') sh = sh.replace(P.from, P.to);
  const rule = (/^\.face-photo \{[^}]*\}/m.exec(css) || [''])[0];
  if (!/background:[^;]*var\(--pic-face\) \/ cover/.test(rule) || !/--pic-face: 50% 25%;/.test(read('css/010-tokens.css'))) out.push('css/030-card.css .face-photo is not cut a quarter down (50% 25% / cover): a portrait loses its head');
  const sz = +((/thumbnail\?id=' \+ m\[1\] \+ '&sz=w(\d+)'/.exec(sh) || [])[1] || 0);
  if (sz < 210) out.push('js/shell.js photoUrl_ asks a Drive thumbnail under 210 px (the 70 px tag at 3x): blurred on an iPhone');
  /* owner 25 Dec: a rounded square (the comment says so too), Drive photos only, no photo draws nothing */
  if (/picture tag first, round \(/.test(css)) out.push('css/030-card.css still calls the picture tag round: it is a rounded square');
  /* run on made-up links: a Drive file becomes its thumbnail, any other link nothing */
  const vm = require('vm'), grab = re => (re.exec(sh) || [''])[0], code = grab(/^const photoUrl_ = [^\n]*$/m) + '\n' + grab(/^const drivePic_ = [^\n]*$/m) + '\nconst photoKept_ = t => t;';
  let f = null; try { f = vm.runInNewContext(code + '\n;(u => drivePic_(photoUrl_(u)))'); } catch (e) { out.push('js/shell.js photoUrl_ / drivePic_ would not run: ' + e.message); }
  if (f) { if (f('https://example.com/face.jpg') !== '') out.push('a non-Drive photo link shows on a person card');
    if (!/thumbnail\?id=abc/.test(f('https://drive.google.com/file/d/abc/view'))) out.push('a Drive photo does not show on a person card'); }
  if (/const u = cardPhoto_\(/.test(sh)) out.push('js/shell.js card_ shows a person photo that is not a Drive photo');
  if (/cardPicTag_\(u\) : (?!null)/.test(sh)) out.push('js/shell.js card_ draws something (an initial, a placeholder) where a person has no photo');
  return out;
}
module.exports = { fail: 'a person\'s photo is cut from the middle, or asked too small to be sharp at 3x',
  pass: 'the photo tag is cut a quarter down and asked at least three times its width',
  run: (read, tracked, plant) => faults(read, tracked, plant),
  breaks: [{ what: 'the photo cut from the middle again', file: 'css/030-card.css', from: 'var(--card-line) var(--pic-face) / cover', to: 'var(--card-line) center / cover' },
    { what: 'any photo link shown on a person', file: 'js/shell.js', from: 'const u = (face ? drivePic_(cardPhoto_(x, C.photo)) : taskPic_(cardPhoto_(x, C.photo)))', to: 'const u = cardPhoto_(x, C.photo)' },
    { what: 'drivePic_ letting any link through', file: 'js/shell.js', from: "? photoKept_(t) : '');", to: "? photoKept_(t) : t);" },
    { what: 'an initial drawn where there is no photo', file: 'js/shell.js', from: 'u ? cardPicTag_(u) : null', to: "u ? cardPicTag_(u) : pill_('photo', { text: 'A' })" },
    { what: 'the round comment back', file: 'css/030-card.css', from: 'picture tag first, a rounded square (', to: 'picture tag first, round (' },
    { what: 'the thumbnail asked at 100 px', file: 'js/shell.js', from: "'&sz=w400'", to: "'&sz=w100'" }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const f = module.exports.run(R, [], null); f.forEach(x => console.error('face-crop: ' + x)); console.log('face-crop: ' + (f.length ? 'FAIL' : module.exports.pass));
  module.exports.breaks.forEach(b => console.log('plant ' + b.what + ': ' + (module.exports.run(R, [], b).length ? 'caught' : 'MISSED'))); process.exit(f.length ? 1 : 0); }
