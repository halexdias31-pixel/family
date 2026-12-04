/* @family. — tools/checks/one-make.js ONE WAY TO MAKE, ONE WAY TO CHANGE (owner, 4 Dec): every kind is made by one path (js/view.js newPart_:
   pick the kind, then each typed field by picking, the thing made once the last is filled) and changed by one (changePills_: tap a field
   pill, pick the new value), both written by the one action `item` (mode write). Fails when any front-end file builds a form of a kind's own
   (`data-new`, a kind's `new.ask` inputs), a kind declares per-kind form inputs (`new.ask`), or view.js loses the one picker. Run in-process by
   tools/check.js, which first plants each break and fails unless caught. because: should.oneway+site.form */
'use strict';
const VIEW = 'js/view.js', OWN = [[/data-new=/, 'a per-kind form (data-new)'], [/\.new\.ask\b|\bnew\.ask\b/, "a kind's own form inputs (new.ask)"], [/\bdata-edit-kind=|\beditForm_\(/, 'a per-kind change form']];
function view(text) {
  const out = [];
  ['function newPart_(', 'const changePills_ =', 'const pickPart_ =', "mode: 'write'"].forEach(s => { if (text.indexOf(s) === -1) out.push(VIEW + ': no ' + s + ' (the one make and change path)'); });
  return out;
}
module.exports = {
  files: f => /^js\/(?!core\.js$|kinds\.js$)[\w-]+\.js$/.test(f) || /^data\/settings\/kinds\/[\w-]+\.json$/.test(f),
  scan: (f, text) => {
    if (/\.json$/.test(f)) { let K = {}; try { K = JSON.parse(text); } catch (e) { return []; } return K.new && K.new.ask ? [f + ': `new.ask` is a per-kind form (fields come from `list.fields`)'] : []; }
    const own = [].concat(...text.split('\n').map((l, i) => OWN.filter(([re]) => re.test(l)).map(([, why]) => f + ':' + (i + 1) + ' ' + why)));
    return f === VIEW ? own.concat(view(text)) : own;
  },
  breaks: [['js/x.js', "return '<form class=\"act\" data-new=\"' + esc(k) + '\">';"], ['js/x.js', "(K.new.ask || []).forEach(q => {});"],
    ['data/settings/kinds/x.json', '{"new":{"label":"New hire","ask":[{"f":"worker"}]}}'],
    [VIEW, "function newPart_(k) { return ''; }\nconst pickPart_ = () => '';\n"]],
  clean: [['js/x.js', "const fs = fieldsOf_(k);"], ['data/settings/kinds/x.json', '{"new":{"who":"signedIn","idPrefix":"H-"}}'],
    [VIEW, "function newPart_(k) {}\nconst changePills_ = () => '';\nconst pickPart_ = () => '';\napi({ action: 'item', mode: 'write' });"]],
  fail: 'make and change every kind by the one path (view.js newPart_, changePills_, pickPart_), never a form of its own',
  pass: 'one way to make and one way to change, for every kind'
};
