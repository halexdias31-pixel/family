/* @family. — tools/checks/share-image.js SHARE AS IMAGE MAKES A PICTURE (live walk, 26 Dec: the page's font list, `"SF Mono"` in double quotes,
   went into the SVG's style attribute unescaped, so the XML broke, the image never loaded and Share as image did nothing on every card). Run,
   not read: js/learn.js imageOf_ with a card and that font list; the SVG it loads must parse as XML. because: owner */
'use strict';
const vm = require('vm');
function faults(read, plant) {
  let ln = read('js/learn.js');
  if (plant === 'raw') ln = ln.replace("imageAttr_('background:' + cs.backgroundColor + ';color:' + cs.color + ';font-family:' + cs.fontFamily)", "'background:' + cs.backgroundColor + ';color:' + cs.color + ';font-family:' + cs.fontFamily");
  const a = ln.indexOf('const imageAttr_ = '), b = ln.indexOf('function imageTap_(');
  if (a < 0 || b < 0) return ['js/learn.js has no imageAttr_ … imageTap_ (Share as image)'];
  const { JSDOM } = require('jsdom'), W = new JSDOM('<article class="card"><p>A &amp; B</p></article>').window;
  let src = '';
  const C = { document: { styleSheets: [] }, LEARN_: { shotW: 300, shotH: 200 }, XMLSerializer: W.XMLSerializer, encodeURIComponent,
    getComputedStyle: () => ({ backgroundColor: 'rgb(255, 255, 255)', color: 'rgb(0, 0, 0)', fontFamily: 'ui-monospace, Menlo, "SF Mono", monospace' }),
    Image: function () { Object.defineProperty(this, 'src', { set: v => { src = v; } }); } };
  try { vm.runInNewContext(ln.slice(a, b) + ';imageOf_(card);', Object.assign(C, { card: W.document.querySelector('article') })); } catch (e) { return ['imageOf_ throws: ' + e.message]; }
  const svg = decodeURIComponent(src.replace(/^data:image\/svg\+xml;charset=utf-8,/, ''));
  if (!svg) return ['imageOf_ loads no SVG'];
  const d = new W.DOMParser().parseFromString(svg, 'image/svg+xml');
  return d.getElementsByTagName('parsererror').length ? ['the Share as image SVG is not valid XML (an unescaped quote in an attribute?): ' + svg.slice(0, 160)] : [];
}
module.exports = {
  fail: 'Share as image builds an SVG that does not parse, so no picture is made',
  pass: 'Share as image builds a valid SVG with the page\u2019s quoted font list',
  run: (read, tr, b) => faults(read, b && b.p),
  breaks: [{ what: 'the font list put into the style attribute unescaped', p: 'raw' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('share-image: ' + x)); console.log('share-image: ' + (f.length ? 'FAIL' : module.exports.pass));
  module.exports.breaks.forEach(b => { if (!faults(R, b.p).length) { console.error('share-image: plant not caught: ' + b.what); process.exitCode = 1; } });
  process.exit(f.length ? 1 : process.exitCode || 0); }
