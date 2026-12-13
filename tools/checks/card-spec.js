/* @family. — tools/checks/card-spec.js ONE RULE SET FOR EVERY CARD (owner approved, 13 Dec; owner.json decisions "Cards"): js/view.js itemCard_,
   run on made-up cards, draws one row of tags: the picture tag first (a photo given, else the name's initial, or the icon given), then the
   name tag, then the card's tags, and no title line of its own; js/sign.js draws Sign in as an ordinary card (a key picture tag, its name
   tag, a text tag saying how). Planted: the name back as a line of its own; no picture tag; the sign card without its key. because: should.once+site.form */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p; let v = read('js/view.js'), sg = read('js/sign.js');
  if (p === 'line') v = v.replace("[pic, name, head].filter(Boolean)", "[head].filter(Boolean)").replace("pill_('title', { html: [", "o.title ? pill_('line', { html: o.title }) : '', pill_('title', { html: [");
  if (p === 'nopic') v = v.replace("[pic, name, head]", "[name, head]");
  if (p === 'nokey') sg = sg.replace("pic: '\\u{1F511}', ", '');
  const m = /^const itemCard_ = [\s\S]*?\n  return pill_\('card'[^\n]*\n[^\n]*$/m.exec(v); if (!m) return ['js/view.js itemCard_ not found'];
  const ctx = { pill_: (is, o) => '<' + is + '>' + (o.html != null ? [].concat(o.html).filter(Boolean).join('') : o.text != null ? String(o.text) : '') + '</' + is + '>' };
  try { vm.runInNewContext(m[0] + '\nthis.a = itemCard_({ title: "Pay rent", tags: ["<said>Thu</said>", "<said>0 of 1</said>"] }); this.b = itemCard_({ title: "Sign in", pic: "K" });', ctx); } catch (e) { return ['itemCard_ does not run: ' + e.message]; }
  const out = [];
  if (!/^<card><body><title><photo>P<\/photo><name-tag>Payrent<\/name-tag><said>Thu<\/said><said>0of1<\/said><\/title><\/body><\/card>$/.test(ctx.a.replace(/\s+/g, ''))) out.push('a card is not one row of tags (picture, name, then its tags): ' + ctx.a);
  if (!/<title><photo>K<\/photo><name-tag>Signin<\/name-tag>/.test(ctx.b.replace(/\s+/g, ''))) out.push('a card given an icon does not wear it as its picture tag: ' + ctx.b);
  const sc = (/^const signCard_ = [^\n]*\n[^\n]*/m.exec(sg) || [''])[0];
  if (!/pic: '\\u\{1F511\}'/.test(sc) || !/'sign-in-how'/.test(sc)) out.push('js/sign.js signCard_ is not an ordinary card (a key picture tag, a text tag saying how)');
  return out;
}
module.exports = { run, fail: 'a card breaks the one card rule set (picture tag, name tag, then its tags)', pass: 'every card one row of tags: picture, name, then its tags; Sign in an ordinary card',
  breaks: [{ what: 'the name a line of its own', p: 'line' }, { what: 'no picture tag', p: 'nopic' }, { what: 'the sign card without its key', p: 'nokey' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('card-spec: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('card-spec: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
