/* @family. — tools/checks/black-white-card.js A CARD IS BLACK AND WHITE (owner, 21 Dec, owner.json Cards and look "Black and white": black
   background, white text, no other colours; live 25 Dec: cards drew a dark-grey fill with grey edges): css/010-tokens.css says a card's fill is
   the background itself and its edge the lightest ink, never a mix; a tag's edge is 1.5px (Dense tags, 13 Dec). Planted: the grey fill back;
   a grey edge; a 1px tag edge. because: owner */
'use strict';
function run(read, tracked, plant) {
  let t = read('css/010-tokens.css'); const p = plant && plant.p, out = [];
  if (p === 'fill') t = t.replace(/--card-fill: [^;]*;/, '--card-fill: color-mix(in srgb, var(--act) 9%, var(--bg));');
  if (p === 'line') t = t.replace(/--card-line: [^;]*;/, '--card-line: color-mix(in srgb, var(--act) 32%, var(--bg));');
  if (p === 'edge') t = t.replace(/--tag-edge: [^;]*;/, '--tag-edge: var(--hair);');
  if (p === 'nolight') t = t.replace(/@media \(prefers-color-scheme: light\)[^\n]*/, '');
  let b = read('css/020-base.css'); if (p === 'nosize') b = b.replace('font: -apple-system-body ', '');
  const v = n => ((new RegExp('--' + n + ':\\s*([^;]*);')).exec(t) || [])[1];
  const bg = v('bg'), dark = v('dark'), light = v('light');
  if (!/^#0{3}(0{3})?$/i.test(dark || '') || !/^#f{3}(f{3})?$/i.test(light || '')) out.push('css/010-tokens.css: --dark is not black or --light not white');
  if (bg !== 'var(--dark)') out.push('css/010-tokens.css: the background is not --dark (black)');
  if (!['var(--bg)', 'var(--dark)'].includes(v('card-fill'))) out.push('css/010-tokens.css: a card is filled ' + v('card-fill') + ', not black');
  if (v('card-line') !== 'var(--light)') out.push('css/010-tokens.css: a card\'s edge is ' + v('card-line') + ', not white');
  if (v('tag-edge') !== 'calc(var(--hair) * 1.5)' || v('hair') !== '1px') out.push('css/010-tokens.css: a tag\'s edge is not 1.5px');
  /* THE PHONE'S LOOK (owner, 25 Dec): light or dark as the phone says; in light mode black and white trade places; the phone's text size */
  const L = (/@media \(prefers-color-scheme: light\) \{ :root \{([^}]*)\}/.exec(t) || [])[1] || '', lv = n => ((new RegExp('--' + n + ':\\s*([^;]*);')).exec(L) || [])[1];
  if (!/:root \{ color-scheme: light dark; \}/.test(t)) out.push('css/010-tokens.css: the page does not offer both light and dark (color-scheme: light dark)');
  if (lv('bg') !== 'var(--light)' || lv('act') !== 'var(--dark)' || lv('card-line') !== 'var(--dark)') out.push('css/010-tokens.css: in light mode black and white do not trade places (page ' + lv('bg') + ', ink ' + lv('act') + ', edge ' + lv('card-line') + ')');
  if (!/@supports \(font: -apple-system-body\) \{ html \{ font: -apple-system-body /.test(b)) out.push('css/020-base.css: the page does not start at the phone\'s own text size (-apple-system-body)');
  return out;
}
module.exports = { run, fail: 'a card is not black and white', pass: 'a card is black with a white edge, tags 1.5px',
  breaks: [{ what: 'the grey fill back', p: 'fill' }, { what: 'a grey edge', p: 'line' }, { what: 'a 1px tag edge', p: 'edge' }, { what: 'no light mode', p: 'nolight' }, { what: 'not the phone\'s text size', p: 'nosize' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('black-white-card: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('black-white-card: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
