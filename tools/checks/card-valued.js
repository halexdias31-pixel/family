/* @family. — tools/checks/card-valued.js A CARD SHOWS ONLY DETAILS THAT HAVE A VALUE (owner, 10 Dec): js/view.js changePills_, run over a
   made-up record with some fields empty, draws a row for each field with a value and none for an empty one; no "Not set" word is left in
   data/settings/words.json or js/; and the card ends in the one add-a-detail control (addDetail_), its pills exactly the empty fields, one
   tapped showing its choices. Planted: a "Not set" row drawn for an empty field; the add control gone; a valued field offered again to add. because: should.once+site.form */
'use strict';
const vm = require('vm');
function faults(read, plant) {
  const v = read('js/view.js'), set = (/^const settingOf_ = .*$/m.exec(v) || [''])[0], m = /^const cardValued_ = .*\nconst changePills_ = [\s\S]*?\.join\(''\) \+ addDetail_\(x, k, F\); \};$/m.exec(v), a = /^const addDetail_ = [\s\S]*?: ''\] \}\); \};$/m.exec(v);
  if (!m || !a) return ['js/view.js cardValued_ / changePills_ not found'];
  if (!set) return ['js/view.js settingOf_ not found (a setting is never a detail one adds)'];
  let code = set + '\n' + m[0] + '\n' + a[0];
  if (plant === 'setting') code = code.replace(' && !settingOf_(G.f)', '');
  if (plant === 'notset') code = code.replace(".filter(G => cardValued_(x, G.f))", '').replace('text: detailWords_(k, G.f, x[G.f])', "text: cardValued_(x, G.f) ? detailWords_(k, G.f, x[G.f]) : 'Not set'");
  if (plant === 'noadd') code = code.replace("if (!empty.length) return '';", "return '';");
  if (plant === 'alladd') code = code.replace('const empty = detailsOf_(k).filter(G => !cardValued_(x, G.f) && !settingOf_(G.f));', 'const empty = detailsOf_(k);');
  const ctx = { MAKE_: { change: '' }, TASK_KINDS: { settings: ['channel'] }, detailsOf_: () => ['name', 'phone', 'email', 'travel', 'channel'].map(f => ({ f })), label_: (k, f) => f, detailWords_: (k, f, v) => String(v),
    pill_: (is, o) => (o.html ? o.html.join('') : '[' + (o.do ? o.do + ':' : '') + (typeof o.text === 'object' ? JSON.stringify(o.text) : o.text) + ']'), pickPart_: (k, F) => '<pick ' + F.f + '>', taskCardOf_: o => '<card>' + o.tags.join(' ') + (o.html || []).join('') + '</card>' };
  let out; try { vm.runInNewContext(code + '\nR = { kind: "person", name: "A", phone: "", email: null, travel: "bus", channel: "" }; this.got = changePills_(R); MAKE_.change = "email"; this.picked = changePills_(R);', ctx); out = ctx.got; } catch (e) { return ['changePills_ does not run: ' + e.message]; }
  const bad = [], rows = out.split('<card>').length - 1;
  const cards = out.split('<card>').slice(1), add = cards.filter(c => /add-detail/.test(c));
  if (rows !== 3 || cards.slice(0, 2).some(c => /add-detail/.test(c))) bad.push('a card drew ' + rows + ' rows for 2 fields with a value and one add control');
  if (add.length !== 1) bad.push('the card does not end in the one add-a-detail control');
  else { const offered = (add[0].match(/\[change:(\w+)\]/g) || []).map(t => t.slice(8, -1)).join(',');
    if (offered !== 'phone,email') bad.push('the add-a-detail control offers ' + offered + ', not exactly the empty details that are no setting (phone,email)'); }
  if (!/add-detail[\s\S]*<pick email>/.test(ctx.picked || '')) bad.push('an empty field tapped in the add control shows no choices');
  if (/not.?set/i.test(out)) bad.push('a card drew a "Not set" row');
  if (/"not-set"|Not set/.test(read('data/settings/words.json') + v)) bad.push('a "Not set" word is still said (words.json or js/view.js)');
  return bad;
}
module.exports = {
  fail: 'a card shows a detail with no value', pass: 'a card draws a row only for a field with a value, then one add-a-detail control for the empty ones; no "Not set"',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a "Not set" row drawn for an empty field', p: 'notset' }, { what: 'the add-a-detail control gone', p: 'noadd' }, { what: 'a field with a value offered again to add', p: 'alladd' }, { what: 'a setting (channel) offered under Add a detail', p: 'setting' }],
};
