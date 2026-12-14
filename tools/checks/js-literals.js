/* @family. — tools/checks/js-literals.js NO COLOUR OR SIZE TYPED IN THE PAGE'S CODE (owner, 14 Dec: "one colour set, one tag height, padding,
   radius and font, all from root tokens; no card or tag type gets its own colours or dimensions"): a colour (#hex, rgb(), hsl()) or a CSS size
   (px, rem, em, vh, vw, cqw) written in a string of js/*.js is counted; every one is read from css/010-tokens.css instead (getComputedStyle,
   var()). Comments are not code. The email and print renderers (js/cards-render.js, js/shared-print.js) are out of scope: an email holds no
   stylesheet, so they draw from the schema's own letter sizes (schema.json card.letter). With tools/checks/css-literals.js (max 0) and
   tools/checks/derived.js, the whole site. A ratchet at 0. Planted: a hand-picked colour, a typed size. because: owner */
'use strict';
const MAX = 0, OUT_OF_SCOPE = /^js\/(?:cards-render|shared-print|kinds|settings|words-lang|words)\.js$/;
const LIT = /(['"`])(?:(?!\1)[^\\\n]|\\.)*?(?:(?<=['"`\s:(,])#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(\s*\d|(?<![\w.])\d*\.?\d+(?:px|rem|em|vh|vw|cqw)\b)(?:(?!\1)[^\\\n]|\\.)*\1/g;
function count(read, files, plant) {
  const out = [];
  files.filter(f => /^js\/[\w-]+\.js$/.test(f) && !OUT_OF_SCOPE.test(f)).forEach(f => {
    let s = read(f); if (plant === 'colour' && f === 'js/games.js') s += "\nconst z_ = '#9cf';"; if (plant === 'size' && f === 'js/view.js') s += "\nconst y_ = { style: 'width: 12px' };";
    s.replace(require('../lib/gen.js').COMMENT_RE, m => m.replace(/[^\n]/g, ' ')).split('\n').forEach((l, i) => (l.match(LIT) || []).forEach(m => out.push(f + ':' + (i + 1) + ' ' + m.slice(0, 80)))); });
  return out;
}
module.exports = { fail: 'a colour or a size is typed in the page\'s code: read it from the root tokens', pass: 'every colour and size in js/ comes from the root tokens',
  run: (read, tracked, plant) => { const c = count(read, tracked || [], plant && plant.p); return c.length > MAX ? [c.length + ' typed (at most ' + MAX + ')'].concat(c.slice(0, 20)) : []; },
  breaks: [{ what: 'a hand-picked colour', p: 'colour' }, { what: 'a typed size', p: 'size' }] };
