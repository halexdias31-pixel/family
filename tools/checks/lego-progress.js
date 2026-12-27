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
const _run = module.exports.run;
module.exports.run = (text, tracked, plant) => { const bad = plant && plant.text ? _run(text, tracked, plant) : _run(text, tracked, null);
  let LC; try { LC = plant && plant.lc ? plant.lc : require('../../js/lego-check.js'); } catch (e) { return bad.concat('js/lego-check.js: ' + e.message); }
  const seen = { surface: [95, 0, 0], of: 3, w: 4000, h: 3000 }, prev = { sc: { mmPerPx: 0.1, sure: true }, seen };
  const u = LC.scaleUse({ from: 'pieces', sharp: 0, mmPerPx: 0.2 }, seen, prev, { pieces: { set: 3, library: 1.4 } }, false);
  if (!u.sc || u.sc.from !== 'borrowed') bad.push('js/lego-check.js scaleUse: a photo whose pieces\' scale is not sharp is dropped though the batch\'s last scale could be borrowed');
  return bad; };
module.exports.breaks.push({ what: 'unsharp pieces scale dropped', lc: { scaleUse: () => ({ said: 'lego-no-box' }) } });
/* AND A SET TYPED AS ON THE BOX ("42218") IS FOUND: js/lego-data.js loads it as "42218-1", and the card names it from the whole database */
const _run2 = module.exports.run;
module.exports.run = (text, tracked, plant) => { const bad = _run2(text, tracked, plant);
  let D; try { D = plant && plant.ld ? plant.ld : require('../../js/lego-data.js'); } catch (e) { return bad.concat('js/lego-data.js: ' + e.message); }
  if (!D.setKey || D.setKey('42218') !== '42218-1' || D.setKey('42218-2') !== '42218-2') bad.push('js/lego-data.js: a set typed as on the box (42218) is not read as 42218-1');
  const v = plant && plant.text ? plant.text : text('js/view.js');
  if (!/get_\('data\/rebrickable\/sets\.json'\)/.test(v)) bad.push('js/view.js: the LEGO card names a typed set from a short list, not the whole database');
  return bad; };
module.exports.breaks.push({ what: 'box number not normalised', ld: { setKey: t => t } });
