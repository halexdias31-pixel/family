/* @family. — tools/checks/one-pill.js ONE MAKER OF PILLS (site.form, owner 4 Dec: "every part the site shows is made by one maker of pills, in
   one layout, with one set of looks"): in the front end (js/store, sign, shell, access, view, core, learn), outside view.js's PILL block, no
   code writes markup in a string, makes an element, sets a class or a style, or writes HTML into the page but the one screen assignment
   (shell.js paint: s.innerHTML = html), and no pill carries help text (a title or tooltip: no help text anywhere). Run in-process by tools/check.js, which proves each break is caught. because: site.form */
'use strict';
const FRONT = /^js\/(store|sign|shell|access|view|core|learn)\.js$/;
const block = (t, name) => { const a = t.indexOf('/* ' + name + ': begin */'), z = t.indexOf('/* ' + name + ': end */'); return a < 0 || z < 0 ? t : t.slice(0, a) + t.slice(a, z).replace(/[^\n]/g, '') + t.slice(z); };
const code = l => l.replace(/\/\*.*?\*\/|\/\/.*$/g, '');
const BAD = [/['"`]<\/?[a-z][\w-]*[\s>/]/i, /\bcreateElement(NS)?\(/, /\.className\s*=/, /\bclassList\.(add|remove|toggle|replace)\(/, /\.style\.\w+\s*=|setAttribute\(\s*['"](class|style)['"]/, /\.(inner|outer)HTML\s*=(?!=)|insertAdjacentHTML\(/, /\btitle:\s|\btitle=|\bdata-tip|\btooltip/i];
module.exports = {
  files: f => FRONT.test(f),
  scan: (f, text) => block(text, 'PILL').split('\n').map((l, i) => { const c = code(l);
    return BAD.some(re => re.test(c)) && !/\bs\.innerHTML = html\b/.test(c) ? f + ':' + (i + 1) : null; }).filter(Boolean),
  breaks: [['js/shell.js', "const x = '<button type=\"button\">' + a + '</button>';"], ['js/learn.js', "const d = document.createElement('div');"], ['js/view.js', "out.className = 'pill';"],
    ['js/sign.js', "t.style.height = 'auto';"], ['js/view.js', "row.outerHTML = h;"], ['js/learn.js', "b.classList.add('on');"], ['js/learn.js', "pill_('choice', { attrs: { title: sayRaw_({ w: 'forget-it' }) } })"]],
  clean: [['js/shell.js', "if (s.innerHTML !== html) s.innerHTML = html;"], ['js/learn.js', "const n = (/>([^<]*)<\\/button>$/.exec(h) || [])[1];"], ['js/view.js', "const t = pill_('choice', { text: a });"], ['js/sign.js', "if (t.classList.contains('sign-box')) go();"]],
  fail: 'make every visible part with pill_ (js/view.js), never markup, an element, a class or a style of its own',
  pass: 'one maker of pills'
};
