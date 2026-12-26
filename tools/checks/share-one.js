/* @family. — tools/checks/share-one.js SHARE IS THE ONE PLACE TO SEND ANYTHING (owner, 9 Dec, data/settings/owner.json decisions: Unification).
   (1) The card's Share tool (js/learn.js taskPills_) holds every way to send: the card as a PNG image (its prices taken out), the link, email a worksheet, print and post, the e-ink, by its one
   list SHARE_PARTS_. (2) No send button anywhere else: a `do: 'item-(image|link|print|sheet|eink)'` only in js/learn.js, and no kinds.json action
   or client action named for printing, emailing, sending or posting. (3) No per-kind special case in the Share parts (no `x.kind ===`).
   (4) Print and post with no Lulu keys says "not set up yet" (words.json print-off, backend/print-post.gs). (5) Children never see prices:
   no price, cost or pence in the Share parts. Each break is planted and must be caught. because: owner+should.once */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const FILES = ['js/learn.js', 'js/shell.js', 'js/view.js', 'data/settings/kinds.json', 'data/settings/words.json', 'backend/print-post.gs'];
function run(text, tracked, plant) {
  const src = {}; FILES.forEach(f => { src[f] = f === 'data/settings/kinds.json' ? require('../lib/kinds-text.js').text() : require('../lib/words-file.js').reader(g => fs.readFileSync(path.join(ROOT, g), 'utf8'))(f); });
  if (plant) src[plant.file] = src[plant.file].replace(plant.from, plant.to);
  const bad = [], L = src['js/learn.js'];
  const parts = (/const SHARE_PARTS_ = \[([^\]]*)\]/.exec(L) || [])[1] || '';
  ['imagePills_', 'linkPills_', 'sheetPills_'].forEach(f => { if (parts.indexOf(f) === -1) bad.push('Share (SHARE_PARTS_) is missing ' + f); });
  /* PRINT AND E-INK ARE ACTION TAGS OF THEIR OWN (owner, 25 Dec: as Shareable is; no tool cards): never inside Share; each an action of the card's one row (kinds.json actions, its `draw`), and no task's activity draws them. */
  ['printPills_', 'einkPills_'].forEach(f => { if (parts.indexOf(f + '(') !== -1) bad.push('Share (SHARE_PARTS_) still holds ' + f + ' (an action tag of its own now)'); });
  /* NO PRINT TAG (owner, 26 Dec: a bundle is ordered from a shop order task, js/learn.js orderTask_; no tag opens more tags) */
  if (/"tap": "print"/.test(src['data/settings/kinds.json']) || /function printPostPad_\(/.test(L)) bad.push('a Print tag is back on the card\'s row (a bundle is ordered from a shop order task)');
  [['eink', 'einkPad_']].forEach(([t, f]) => { if (src['data/settings/kinds.json'].indexOf('"tap": "' + t + '", "when": ') === -1 || src['data/settings/kinds.json'].indexOf('"draw": "' + f + '"}') === -1) bad.push(t + ' is not an action tag drawing ' + f + ' (kinds.json actions)');
    if (src['data/settings/kinds.json'].indexOf('"draw": "' + f + '",') !== -1) bad.push(f + ' is still a tool task\'s draw (kinds.json activities)'); });
  if (!/pr = \[\]\.concat\(\.\.\.SHARE_PARTS_\.map/.test(L)) bad.push('taskPills_ no longer draws Share from SHARE_PARTS_');
  if (!/on === 'share' \? taskPills_\(x\)/.test(src['js/view.js'])) bad.push('the card\'s Share tool no longer opens taskPills_');
  Object.keys(src).filter(f => /^js\//.test(f) && f !== 'js/learn.js').forEach(f => {
    if (/do: '(item-(link|print|sheet|eink)|[\w-]*(print|email|post)[\w-]*)'/.test(src[f])) bad.push(f + ' draws a send button outside Share'); });
  let K = {}; try { K = JSON.parse(src['data/settings/kinds.json']); } catch (e) { return bad.concat('kinds.json does not parse'); }
  const named = [].concat(((K.posts || {}).actions || []).filter(a => a && a.client).map(a => a.name),
    ...Object.values(K.kinds || {}).map(k => ((k && k.actions) || []).map(a => a && (a.tap || a.word || ''))), ((K.actions || {}).value || []).map(a => a && (a.tap || '')));
  named.filter(n => /(^|-)(print|email|post|mail)(-|$)/.test(String(n || ''))).forEach(n => bad.push('a send action outside Share: ' + n));
  const body = ['imagePills_', 'linkPills_', 'printPills_', 'sheetPills_', 'einkPills_', 'taskPills_'].map(f => { const i = L.indexOf(f + ' = ') !== -1 ? L.indexOf(f + ' = ') : L.indexOf('function ' + f + '('); return i === -1 ? '' : L.slice(i, L.indexOf(L.startsWith('function', i) ? '\n}' : '\n', i) + 2); /* a const is its one line */ }).join('\n');
  /* the image leaves out every price before it is drawn */
  const im = L.slice(L.indexOf('const imageOf_ = '), L.indexOf('\nfunction imageTap_'));
  if (!/\[data-f\*="price" i\]/.test(im) || !/\.remove\(\)/.test(im)) bad.push('the card image does not take out prices first (children never see prices)');
  if (!/'task-image': el => imageTap_\(el\)/.test(src['js/shell.js'])) bad.push('Share as image has no handler');
  if (/\.kind ===|kind === '/.test(body)) bad.push('a Share part has a per-kind special case');
  if (/price|cost|pence|£/i.test(body)) bad.push('a Share part names a price (children never see prices)');
  let W = {}; try { W = JSON.parse(src['data/settings/words.json']).words || {}; } catch (e) { W = {}; }
  if (!/not set up yet/.test(W['print-off'] || '')) bad.push('words.json print-off does not say print and post is not set up yet');
  if (!/\^print-off\/\.test\(m\) \? \{ error: text_\('print-off'\)/.test(src['backend/print-post.gs'])) bad.push('print-post.gs no longer answers print-off safely when the Lulu keys are unset');
  return bad;
}
module.exports = {
  run, fail: 'Share is not the one place to send things', pass: 'Share holds the card image, link and email; E-ink is an action tag of its own, no Print tag; no other send button',
  breaks: [
    { what: 'the image dropped from Share', file: 'js/learn.js', from: 'const SHARE_PARTS_ = [x => imagePills_(x), ', to: 'const SHARE_PARTS_ = [' },
    { what: 'prices left in the card image', file: 'js/learn.js', from: ', [data-f*="price" i], [data-f*="pence" i]', to: ', [data-f*="pence" i]' },
    { what: 'the link dropped from Share', file: 'js/learn.js', from: 'x => linkPills_(x), x => printOwnPills_(x)', to: 'x => printOwnPills_(x)' },
    { what: 'print and post back in Share', file: 'js/learn.js', from: 'x => sheetPills_(x),', to: 'x => sheetPills_(x), x => printPills_(x),' },
    { what: 'a print button on the bottom row', file: 'js/view.js', from: "pill_('choice', { do: 'card-tool'", to: "pill_('choice', { do: 'task-print'" },
    { what: 'a per-kind special case in Share', file: 'js/learn.js', from: "function sheetPills_(x) {", to: "function sheetPills_(x) { if (x && x.kind === 'docket') return [];" },
    { what: 'print-off says something else', file: 'data/settings/words.json', from: '"print-off": "Print and post is not set up', to: '"print-off": "Print and post is off' },
    { what: 'the Print tag back on the row', file: 'data/settings/kinds.json', from: '{"word": "eink",', to: '{"word": "print", "tap": "print", "when": "printable_", "draw": "printPostPad_"}, {"word": "eink",' },
    { what: 'a dead print action back in kinds.json', file: 'data/settings/kinds.json', from: '"name": "file-view",', to: '"name": "ins-print", "client": true }, { "name": "file-view",' }
  ]
};
