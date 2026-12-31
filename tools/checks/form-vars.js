/* @family. — tools/checks/form-vars.js A SCHEMA FORM'S WORD IS SAID WITH ITS VALUES (live walk, iPhone 13, 31 Dec: the LEGO check card at
   Task › Use said "Best guess, {c}% sure" as a guest: js/view.js formDraw_ said a { w, vars } word without its vars). The one form engine
   (formDraw_, taken from js/view.js) draws every activity's `form` in the schema with stub pills; no drawn text may keep a {name} its word
   leaves for a value. Planted: the engine saying a word without its vars. A rule of tools/ci.js. */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  let view = read('js/view.js');
  if (plant && plant.p === 'novars') view = view.replace(/sayRaw_\(t\) : t\), o = \{\};/, 'sayRaw_({ w: t.w }) : t), o = {};');
  const a = view.indexOf('function formDraw_('), b = view.indexOf('\n}\n', a);
  if (a < 0 || b < 0) return ['js/view.js has no formDraw_: the form engine moved, follow it here'];
  /* the words file's English words: the object holding every activity form's word keys (settings.json words) */
  const S = JSON.parse(read('data/settings/settings.json')), words = (function f(o) { if (o && typeof o === 'object') { if (typeof o['lego-more-photos'] === 'string' && typeof o['write'] === 'string') return o;
    for (const v of Object.values(o)) { const r = f(v); if (r) return r; } } return null; })(S) || {};
  const say = v => typeof v === 'string' ? v : v && v.w ? String(words[v.w] || v.w).replace(/\{(\w+)\}/g, (all, k) => (v.vars && v.vars[k] != null ? String(v.vars[k]) : all)) : String(v == null ? '' : v);
  const ctx = { sayRaw_: say, esc: s => String(s), lazyJs_: () => {}, photoRow_: () => '', pill_: (p, o) => '<' + p + '>' + [].concat(o.html || []).join('') + (o.text == null ? '' : String(o.text)) + '</' + p + '>' };
  vm.createContext(ctx); vm.runInContext(view.slice(a, b + 2), ctx);
  const A = JSON.parse(require('../lib/kinds-text.js').text(read)).activities || {}, out = [];
  Object.keys(A).filter(k => A[k] && A[k].form).forEach(k => { const h = ctx.formDraw_(A[k].form, {}); const m = /\{(\w+)\}/.exec(h);
    if (m) out.push('activity ' + k + '\'s form draws "{' + m[1] + '}" unfilled: formDraw_ must say a { w, vars } word with its vars'); });
  return out;
}
module.exports = { run, breaks: [{ what: 'the form engine saying a word without its vars', p: 'novars' }],
  fail: 'a schema form draws a word with a {value} left unfilled', pass: 'every schema form\'s words are said with their values' };
