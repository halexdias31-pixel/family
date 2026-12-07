/* @family. — tools/checks/one-body.js ONE CARD, ONE BODY (owner, 6 Dec: tasks and Learn items are one kind of item): every card on the site is
   drawn by the one card function (js/view.js itemCard_: no other code makes a `card` pill), and the one body (textBlocks_) keeps a text's
   structure: the morning prayers (data/texts/prayers) read as their headings ("The Trisagion Hymn", "The Lord's Prayer") and paragraphs, a
   line carried on joined to its sentence, a numbered text verse by verse. Planted: the heading rule blind, and a second card function. because: should.once+persons */
'use strict';
const vm = require('vm');
function faults(read, plant) {
  const out = [], view = read('js/view.js') + (plant === 'second' ? "\nconst taskCard_ = o => pill_('card', { html: o.title });" : '');
  /* ONE CARD FUNCTION: `pill_('card'` appears once in all of js/, inside itemCard_. */
  const files = ['js/view.js', 'js/shell.js', 'js/learn.js', 'js/core.js', 'js/sign.js', 'js/store.js', 'js/access.js'];
  const n = files.reduce((k, f) => k + ((f === 'js/view.js' ? view : read(f)).match(/pill_\('card'/g) || []).length, 0);
  if (n !== 1) out.push('a card is drawn by ' + n + ' functions, not the one itemCard_');
  const at = view.indexOf("pill_('card'"), fn = view.lastIndexOf('\nconst ', at);
  if (!/^\nconst itemCard_ /.test(view.slice(fn, fn + 18))) out.push("the one `card` pill is not inside itemCard_");
  /* NO SEPARATE BOX (owner, 6 Dec): where you left off is a pill on its own card in the list, never a card of its own beside the list. */
  const sh = plant === 'box' ? read('js/shell.js').replace('(lo => shown.map(', '[itemCard_({ title: "x" })].concat((lo => shown.map(').replace('(leftOff_(shown))', '(leftOff_(shown)))') : read('js/shell.js');
  if (sh.indexOf('STUFF.make ? [] : (lo => shown.map((x, i) => headBefore_(shown, i) + card_(x, same, false, all, shown, lo && lo.x === x ? lo.tag : null)))(leftOff_(shown)));') === -1) out.push('the list is not only its cards: a box stands beside it (js/shell.js paint), or where you left off is not on its own card');
  /* ONE BODY: textBlocks_ over the prayers. */
  const src = (view.match(/^const TEXT_END_ = .*$/m) || [''])[0] + '\n' + (view.match(/^const textBlocks_ = [\s\S]*?\n  return out; };$/m) || [''])[0];
  const box = {}; try { vm.runInNewContext(src + (plant === 'blind' ? '\ntextBlocks_ = l => l.map(p => ({ p }));' : '') + '\nthis.f = textBlocks_;', box); } catch (e) { return out.concat('view.js textBlocks_ does not load: ' + e.message); }
  const P = JSON.parse(read('data/texts/prayers/prayers.json')), b = box.f([].concat(P.chapters[1], ['The Trisagion Hymn'], P.chapters[2], ['Prayer to the All-Holy Trinity'], P.chapters[3], ["The Lord's Prayer"], P.chapters[4]), false) /* the four prayers of the opening, each its own text (owner, 7 Dec), read with their headings */, heads = b.filter(x => x.h).map(x => x.h), paras = b.filter(x => x.p);
  ['The Trisagion Hymn', "The Lord's Prayer", 'Prayer to the All-Holy Trinity'].forEach(h => { if (heads.indexOf(h) === -1) out.push('the prayers lose the heading "' + h + '": ' + JSON.stringify(heads)); });
  if (paras.length < 5) out.push('the prayers are not in paragraphs (' + paras.length + ')');
  if (!paras.some(x => /Treasury of good gifts and Giver of life/.test(x.p))) out.push('a line carried on is not joined to its sentence');
  if (heads.some(h => /[.!?,;:]$/.test(h))) out.push('a sentence is drawn as a heading');
  const v = box.f(['In the beginning.', 'And the earth.'], true);
  if (JSON.stringify(v) !== '[{"p":"1 In the beginning."},{"p":"2 And the earth."}]') out.push('a numbered text is not verse by verse: ' + JSON.stringify(v));
  return out;
}
module.exports = {
  fail: 'not one card and one body', pass: 'every card is the one itemCard_, and the one body keeps the prayers\' headings and paragraphs',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the heading rule blind', p: 'blind' }, { what: 'a second card function', p: 'second' }, { what: 'a carry-on box beside the list', p: 'box' }],
};
if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('one-body: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0);
  console.log('one-body: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
